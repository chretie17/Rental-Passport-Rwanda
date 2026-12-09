const { sha256 } = require('./security');

// Hash-chained, append-only ledger. Every create, confirmation, verification
// and correction of a tenancy or payment adds a version here; nothing is edited silently.
function payloadOf(row) {
  return [row.entity_type, row.entity_id, row.version, row.data_json, row.reason,
    row.dispute_id ?? '', row.actor_id ?? '', row.created_iso, row.prev_hash].join('|');
}

async function appendVersion(t, { entityType, entityId, version, data, reason, disputeId = null, actorId = null }) {
  // Serialize writers so the chain never forks. Must be called inside a transaction.
  await t.query('SELECT pg_advisory_xact_lock(777001)');
  const prev = await t.one('SELECT hash FROM record_versions ORDER BY id DESC LIMIT 1');
  const row = {
    entity_type: entityType,
    entity_id: entityId,
    version,
    data_json: JSON.stringify(data),
    reason,
    dispute_id: disputeId,
    actor_id: actorId,
    created_iso: new Date().toISOString(),
    prev_hash: prev ? prev.hash : 'GENESIS',
  };
  row.hash = sha256(payloadOf(row));
  await t.query(
    `INSERT INTO record_versions (entity_type, entity_id, version, data_json, reason, dispute_id, actor_id, created_iso, prev_hash, hash)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [row.entity_type, row.entity_id, row.version, row.data_json, row.reason, row.dispute_id, row.actor_id, row.created_iso, row.prev_hash, row.hash]
  );
  return row;
}

async function verifyChain(db) {
  const rows = await db.many('SELECT * FROM record_versions ORDER BY id');
  let prev = 'GENESIS';
  for (const row of rows) {
    if (row.prev_hash !== prev || sha256(payloadOf(row)) !== row.hash) {
      return { ok: false, checked: rows.length, brokenAt: row.id };
    }
    prev = row.hash;
  }
  return { ok: true, checked: rows.length, brokenAt: null };
}

async function historyOf(db, entityType, entityId) {
  return db.many(
    `SELECT v.*, u.full_name AS actor_name FROM record_versions v LEFT JOIN users u ON u.id = v.actor_id
     WHERE entity_type=$1 AND entity_id=$2 ORDER BY v.id`, [entityType, entityId]);
}

module.exports = { appendVersion, verifyChain, historyOf, payloadOf };
