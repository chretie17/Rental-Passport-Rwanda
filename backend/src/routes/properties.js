const express = require('express');
const { requireRole, requireConfirmed, bad } = require('../middleware');
const { canManageProperty } = require('../lib/access');
const { audit, notify } = require('../lib/audit');
const { str, int, money, email, HttpError } = require('../lib/validate');

const DISTRICTS = ['Gasabo', 'Kicukiro', 'Nyarugenge', 'Bugesera', 'Burera', 'Gakenke', 'Gatsibo', 'Gicumbi', 'Gisagara',
  'Huye', 'Kamonyi', 'Karongi', 'Kayonza', 'Kirehe', 'Muhanga', 'Musanze', 'Ngoma', 'Ngororero', 'Nyabihu', 'Nyagatare',
  'Nyamagabe', 'Nyamasheke', 'Nyanza', 'Nyaruguru', 'Rubavu', 'Ruhango', 'Rulindo', 'Rusizi', 'Rutsiro', 'Rwamagana'];

async function managedPropertyIds(db, user) {
  if (user.role === 'admin') return (await db.many('SELECT id FROM properties ORDER BY id')).map((r) => r.id);
  const rows = await db.many(
    `SELECT id FROM properties WHERE owner_id=$1
     UNION SELECT property_id FROM property_managers WHERE manager_id=$1 ORDER BY 1`, [user.id]);
  return rows.map((r) => r.id);
}

module.exports = ({ db }) => {
  const r = express.Router();
  const landlordRoles = requireRole('owner', 'manager', 'admin');

  async function loadManaged(req) {
    const id = int(req.params.id);
    if (!id || !(await canManageProperty(db, req.user, id))) throw new HttpError(404, 'Property not found.');
    return db.one('SELECT p.*, o.full_name AS owner_name FROM properties p JOIN users o ON o.id=p.owner_id WHERE p.id=$1', [id]);
  }

  r.get('/meta/districts', (req, res) => res.json({ districts: DISTRICTS }));

  r.get('/properties', landlordRoles, async (req, res) => {
    const ids = await managedPropertyIds(db, req.user);
    const properties = await db.many(
      `SELECT p.*, o.full_name AS owner_name,
         (SELECT count(*)::int FROM units u WHERE u.property_id=p.id) AS unit_count,
         (SELECT count(*)::int FROM tenancies t JOIN units u ON u.id=t.unit_id
            WHERE u.property_id=p.id AND t.start_date <= current_date AND (t.end_date IS NULL OR t.end_date >= current_date)) AS occupied
       FROM properties p JOIN users o ON o.id=p.owner_id WHERE p.id = ANY($1::int[]) ORDER BY p.name`, [ids]);
    res.json({ properties });
  });

  r.post('/properties', requireRole('owner'), requireConfirmed, async (req, res) => {
    const name = str(req.body.name, 120);
    const district = DISTRICTS.includes(req.body.district) ? req.body.district : null;
    if (!name || !district) bad('Property name and district are required.');
    const p = await db.one(
      'INSERT INTO properties (owner_id, name, district, sector, address) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [req.user.id, name, district, str(req.body.sector, 80) || null, str(req.body.address, 200) || null]);
    await audit(db, req, 'property_create', { entityType: 'property', entityId: p.id });
    res.status(201).json({ id: p.id });
  });

  r.get('/properties/:id', landlordRoles, async (req, res) => {
    const property = await loadManaged(req);
    const units = await db.many(
      `SELECT u.*, (SELECT tu.full_name FROM tenancies t JOIN users tu ON tu.id=t.tenant_id
          WHERE t.unit_id=u.id AND t.start_date <= current_date AND (t.end_date IS NULL OR t.end_date >= current_date)
          ORDER BY t.start_date DESC LIMIT 1) AS current_tenant
       FROM units u WHERE u.property_id=$1 ORDER BY u.label`, [property.id]);
    const managers = await db.many(
      'SELECT u.id, u.full_name, u.email FROM property_managers m JOIN users u ON u.id=m.manager_id WHERE m.property_id=$1', [property.id]);
    const tenancies = await db.many(
      `SELECT t.*, u.label AS unit_label, tu.full_name AS tenant_name,
         EXISTS (SELECT 1 FROM disputes d WHERE d.entity_type='tenancy' AND d.entity_id=t.id AND d.status='open') AS disputed
       FROM tenancies t JOIN units u ON u.id=t.unit_id JOIN users tu ON tu.id=t.tenant_id
       WHERE u.property_id=$1 ORDER BY t.start_date DESC`, [property.id]);
    const interests = await db.many(
      `SELECT li.id, li.message, li.created_at, li.consent_id, u.label AS unit_label, tu.id AS tenant_id, tu.full_name AS tenant_name,
         (c.revoked_at IS NULL AND c.expires_at > now()) AS passport_shared
       FROM listing_interests li JOIN units u ON u.id=li.unit_id JOIN users tu ON tu.id=li.tenant_id
       LEFT JOIN consents c ON c.id=li.consent_id
       WHERE u.property_id=$1 ORDER BY li.id DESC LIMIT 50`, [property.id]);
    res.json({ property, units, managers, tenancies, interests, isOwner: property.owner_id === req.user.id });
  });

  r.post('/properties/:id/units', landlordRoles, requireConfirmed, async (req, res) => {
    const property = await loadManaged(req);
    const label = str(req.body.label, 40);
    const rent = money(req.body.monthly_rent);
    const bedrooms = int(req.body.bedrooms ?? 1);
    if (!label || !rent || bedrooms === null || bedrooms < 0 || bedrooms > 20) bad('Unit label, bedrooms (0-20) and a positive monthly rent are required.');
    try {
      const u = await db.one('INSERT INTO units (property_id, label, bedrooms, monthly_rent) VALUES ($1,$2,$3,$4) RETURNING id',
        [property.id, label, bedrooms, rent]);
      await audit(db, req, 'unit_create', { entityType: 'unit', entityId: u.id });
      res.status(201).json({ id: u.id });
    } catch (e) {
      if (e.code === '23505') bad(`A unit labelled ${label} already exists in this property.`);
      throw e;
    }
  });

  r.post('/properties/:id/managers', requireRole('owner', 'admin'), requireConfirmed, async (req, res) => {
    const property = await loadManaged(req);
    if (req.user.role === 'owner' && property.owner_id !== req.user.id) throw new HttpError(403, 'Only the owner can assign managers.');
    const mail = email(req.body.email);
    const manager = mail ? await db.one(`SELECT id, full_name FROM users WHERE email=$1 AND role='manager' AND active`, [mail]) : null;
    if (!manager) bad('No active property manager account has that email.');
    await db.query('INSERT INTO property_managers (property_id, manager_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [property.id, manager.id]);
    await audit(db, req, 'manager_assign', { entityType: 'property', entityId: property.id, details: { manager: manager.id } });
    await notify(db, manager.id, `You were made a manager of ${property.name}.`, `/properties/${property.id}`);
    res.json({ ok: true, message: `${manager.full_name} now manages this property.` });
  });

  r.delete('/properties/:id/managers/:managerId', requireRole('owner', 'admin'), async (req, res) => {
    const property = await loadManaged(req);
    if (req.user.role === 'owner' && property.owner_id !== req.user.id) throw new HttpError(403, 'Only the owner can remove managers.');
    await db.query('DELETE FROM property_managers WHERE property_id=$1 AND manager_id=$2', [property.id, int(req.params.managerId)]);
    await audit(db, req, 'manager_remove', { entityType: 'property', entityId: property.id, details: { manager: req.params.managerId } });
    res.json({ ok: true });
  });

  return r;
};

module.exports.managedPropertyIds = managedPropertyIds;
module.exports.DISTRICTS = DISTRICTS;
