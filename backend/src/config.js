const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// Secrets: taken from the environment, or generated once and kept in data/ (git-ignored).
function secret(name, dataDir) {
  if (process.env[name]) return process.env[name];
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, `${name.toLowerCase()}.txt`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(file, 'utf8').trim();
}

function loadConfig(overrides = {}) {
  loadEnvFile(path.join(__dirname, '..', '.env'));
  const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  const config = {
    port: parseInt(process.env.PORT || '4000', 10),
    databaseUrl: process.env.DATABASE_URL || 'postgres://rp:rp@localhost:5432/rental_passport',
    production: process.env.NODE_ENV === 'production',
    dataDir,
    uploadDir: path.join(dataDir, 'uploads'),
    sessionSecret: secret('SESSION_SECRET', dataDir),
    dataKey: Buffer.from(secret('DATA_KEY', dataDir), 'hex'),
    ...overrides,
  };
  if (config.dataKey.length !== 32) throw new Error('DATA_KEY must be 64 hex characters (32 bytes)');
  fs.mkdirSync(config.uploadDir, { recursive: true });
  return config;
}

module.exports = { loadConfig };
