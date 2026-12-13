const crypto = require('crypto');

// Settings come from environment variables. Only the database is needed;
// everything else has a sensible default for this prototype.
// Tolerates values pasted with extras, such as Neon's  psql 'postgresql://…'  snippet.
function clean(value) {
  if (!value) return null;
  const v = value.trim().replace(/^psql\s+/, '').trim().replace(/^["']+|["']+$/g, '').trim();
  return v || null;
}

function databaseUrl() {
  // DATABASE_URL: set by hand, or by Vercel's Neon integration.
  // POSTGRES_URL: set by Vercel's Supabase integration.
  return clean(process.env.DATABASE_URL) || clean(process.env.POSTGRES_URL) || 'postgres://rp:rp@localhost:5432/rental_passport';
}

function loadConfig(overrides = {}) {
  // Key used to encrypt national ID numbers stored in the database.
  // Optional: set DATA_KEY (64 hex characters) to use your own.
  const dataKey = process.env.DATA_KEY
    ? Buffer.from(process.env.DATA_KEY, 'hex')
    : crypto.createHash('sha256').update('rental-passport-rwanda prototype key').digest();
  return { databaseUrl: databaseUrl(), dataKey, ...overrides };
}

module.exports = { loadConfig, databaseUrl };
