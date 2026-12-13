// Object-level authorization: one user must never reach another user's data.

async function canManageProperty(db, user, propertyId) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const row = await db.one(
    `SELECT 1 FROM properties p
     WHERE p.id = $1 AND (p.owner_id = $2 OR EXISTS
       (SELECT 1 FROM property_managers m WHERE m.property_id = p.id AND m.manager_id = $2))`,
    [propertyId, user.id]);
  return !!row;
}

async function landlordSideIds(db, propertyId) {
  const rows = await db.many(
    `SELECT owner_id AS id FROM properties WHERE id=$1
     UNION SELECT manager_id FROM property_managers WHERE property_id=$1`, [propertyId]);
  return rows.map((r) => r.id);
}

async function getTenancy(db, id) {
  return db.one(
    `SELECT t.*, u.label AS unit_label, u.property_id, p.name AS property_name, p.district, p.sector, p.owner_id,
            tu.full_name AS tenant_name, tu.email AS tenant_email
     FROM tenancies t JOIN units u ON u.id = t.unit_id JOIN properties p ON p.id = u.property_id
     JOIN users tu ON tu.id = t.tenant_id WHERE t.id = $1`, [id]);
}

// 'tenant' | 'landlord' | 'staff' | null
async function tenancySide(db, user, tenancy) {
  if (!user || !tenancy) return null;
  if (tenancy.tenant_id === user.id) return 'tenant';
  if (['owner', 'manager'].includes(user.role) && (await canManageProperty(db, user, tenancy.property_id))) return 'landlord';
  if (['reviewer', 'admin'].includes(user.role)) return 'staff';
  return null;
}

// The party that did not create a record is the one who may confirm it.
function creatorSide(tenancy, record) {
  return record.created_by === tenancy.tenant_id ? 'tenant' : 'landlord';
}

async function activeConsent(db, subjectId, granteeId, scope) {
  return db.one(
    `SELECT * FROM consents WHERE subject_id=$1 AND grantee_id=$2 AND scope=$3
       AND revoked_at IS NULL AND expires_at > now() ORDER BY expires_at DESC LIMIT 1`,
    [subjectId, granteeId, scope]);
}

async function openDispute(db, entityType, entityId) {
  return db.one(`SELECT * FROM disputes WHERE entity_type=$1 AND entity_id=$2 AND status='open' LIMIT 1`, [entityType, entityId]);
}

module.exports = { canManageProperty, landlordSideIds, getTenancy, tenancySide, creatorSide, activeConsent, openDispute };
