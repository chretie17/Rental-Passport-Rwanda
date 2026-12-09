async function audit(db, req, action, { entityType = null, entityId = null, subjectId = null, details = null } = {}) {
  await db.query(
    `INSERT INTO audit_log (actor_id, action, entity_type, entity_id, subject_id, details, ip)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [req && req.user ? req.user.id : null, action, entityType, entityId, subjectId,
      details ? (typeof details === 'string' ? details : JSON.stringify(details)) : null,
      req ? req.ip : null]
  );
}

async function notify(db, userId, message, link = null) {
  await db.query('INSERT INTO notifications (user_id, message, link) VALUES ($1,$2,$3)', [userId, message, link]);
}

module.exports = { audit, notify };
