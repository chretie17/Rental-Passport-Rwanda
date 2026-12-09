const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const { requireLogin, requireRole, requireConfirmed, bad } = require('../middleware');
const { getTenancy, tenancySide } = require('../lib/access');
const { appendVersion } = require('../lib/ledger');
const { audit, notify } = require('../lib/audit');
const { randomToken } = require('../lib/security');
const { str, int, oneOf, HttpError } = require('../lib/validate');

// Accept only PDF, PNG and JPEG, checked by content (magic bytes), not by the browser's claim.
function sniff(buf) {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', ext: '.pdf' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: '.png' };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: '.jpg' };
  return null;
}

module.exports = ({ db, config }) => {
  const r = express.Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10 } });

  // Resolve the tenancy behind a tenancy or payment record.
  async function tenancyOf(entityType, entityId) {
    if (entityType === 'tenancy') return getTenancy(db, entityId);
    const p = await db.one('SELECT tenancy_id FROM payments WHERE id=$1', [entityId]);
    return p ? getTenancy(db, p.tenancy_id) : null;
  }

  r.post('/uploads/:type/:id', requireLogin, requireConfirmed, upload.single('file'), async (req, res) => {
    const entityType = oneOf(req.params.type, ['tenancy', 'payment']);
    const entityId = int(req.params.id);
    const tenancy = entityType && entityId ? await tenancyOf(entityType, entityId) : null;
    const side = await tenancySide(db, req.user, tenancy);
    if (!tenancy || !['tenant', 'landlord'].includes(side)) throw new HttpError(404, 'Record not found.');
    const kind = req.file ? sniff(req.file.buffer) : null;
    if (!kind) bad('Attach a PDF, PNG or JPEG file (5 MB maximum).');
    const stored = randomToken(16) + kind.ext;
    fs.writeFileSync(path.join(config.uploadDir, stored), req.file.buffer, { mode: 0o600 });
    const ev = await db.one(
      `INSERT INTO evidence (entity_type, entity_id, stored_name, original_name, mime, size_bytes, description, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [entityType, entityId, stored, str(req.file.originalname, 120) || 'evidence', kind.mime, req.file.size,
        str(req.body.description, 300) || null, req.user.id]);
    await audit(db, req, 'evidence_upload', { entityType, entityId, subjectId: tenancy.tenant_id, details: { evidence: ev.id } });
    const reviewers = await db.many(`SELECT id FROM users WHERE role='reviewer' AND active`);
    for (const rv of reviewers) await notify(db, rv.id, `New evidence to review for ${entityType} #${entityId}.`, '/review');
    res.status(201).json({ id: ev.id, message: 'Evidence uploaded. A reviewer will check it.' });
  });

  r.get('/evidence/:id/file', requireLogin, async (req, res) => {
    const ev = await db.one('SELECT * FROM evidence WHERE id=$1', [int(req.params.id)]);
    const tenancy = ev ? await tenancyOf(ev.entity_type, ev.entity_id) : null;
    const side = await tenancySide(db, req.user, tenancy);
    if (!ev || !side) throw new HttpError(404, 'File not found.');
    await audit(db, req, 'evidence_view', { entityType: ev.entity_type, entityId: ev.entity_id, subjectId: tenancy.tenant_id, details: { evidence: ev.id } });
    res.set('Content-Type', ev.mime);
    res.set('Content-Disposition', `inline; filename="evidence-${ev.id}${path.extname(ev.stored_name)}"`);
    res.set('X-Content-Type-Options', 'nosniff');
    res.sendFile(path.join(config.uploadDir, ev.stored_name));
  });

  r.get('/review', requireRole('reviewer', 'admin'), async (req, res) => {
    const evidence = await db.many(
      `SELECT e.*, u.full_name AS uploader FROM evidence e JOIN users u ON u.id=e.uploaded_by WHERE e.status='pending' ORDER BY e.id`);
    for (const e of evidence) e.tenancy = await tenancyOf(e.entity_type, e.entity_id);
    const disputes = await db.many(
      `SELECT d.*, u.full_name AS raised_by_name FROM disputes d JOIN users u ON u.id=d.raised_by WHERE d.status='open' ORDER BY d.id`);
    res.json({ evidence, disputes });
  });

  r.post('/evidence/:id/review', requireRole('reviewer'), requireConfirmed, async (req, res) => {
    const ev = await db.one(`SELECT * FROM evidence WHERE id=$1 AND status='pending'`, [int(req.params.id)]);
    if (!ev) throw new HttpError(404, 'Evidence not found or already reviewed.');
    const decision = oneOf(req.body.decision, ['accepted', 'rejected']);
    if (!decision) throw new HttpError(400, 'Choose accept or reject.');
    const tenancy = await tenancyOf(ev.entity_type, ev.entity_id);
    const table = ev.entity_type === 'tenancy' ? 'tenancies' : 'payments';
    await db.tx(async (t) => {
      await t.query('UPDATE evidence SET status=$1, reviewed_by=$2, reviewed_at=now() WHERE id=$3', [decision, req.user.id, ev.id]);
      if (decision === 'accepted') {
        const row = await t.one(`UPDATE ${table} SET evidence_verified=TRUE, version=version+1 WHERE id=$1 RETURNING *`, [ev.entity_id]);
        await appendVersion(t, { entityType: ev.entity_type, entityId: ev.entity_id, version: row.version, data: row,
          reason: `evidence #${ev.id} accepted by reviewer`, actorId: req.user.id });
      }
    });
    await audit(db, req, `evidence_${decision}`, { entityType: ev.entity_type, entityId: ev.entity_id, subjectId: tenancy.tenant_id });
    await notify(db, ev.uploaded_by, `Your evidence "${ev.original_name}" was ${decision}.`, `/tenancies/${tenancy.id}`);
    res.json({ ok: true, message: `Evidence ${decision}.` });
  });

  return r;
};
