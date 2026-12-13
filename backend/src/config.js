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

// Vercel functions set VERCEL; Netlify Functions run on AWS Lambda.
const SERVERLESS = !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME || !!process.env.NETLIFY;
const HOSTED = SERVERLESS || process.env.NODE_ENV === 'production';

// Secrets: taken from the environment. In local development only, they are generated once into data/ (git-ignored).
function secret(name, dataDir) {
  if (process.env[name]) return process.env[name];
  if (HOSTED) throw new Error(`${name} must be set as an environment variable (64 hex characters). Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`);
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, `${name.toLowerCase()}.txt`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(file, 'utf8').trim();
}

// The database connection string, from whichever variable the host set:
// DATABASE_URL (set by hand, or by the Neon integration on Vercel), NETLIFY_DATABASE_URL
// (Netlify DB), or POSTGRES_URL (the Supabase integration on Vercel).
function databaseUrlFromEnv() {
  return process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL || process.env.POSTGRES_URL || null;
}

function loadConfig(overrides = {}) {
  loadEnvFile(path.join(__dirname, '..', '.env'));
  const fromIntegration = databaseUrlFromEnv();
  if (!process.env.DATABASE_URL && fromIntegration) process.env.DATABASE_URL = fromIntegration;
  const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  if (!process.env.DATABASE_URL && HOSTED) throw new Error('DATABASE_URL must be set (your Neon or Supabase connection string), or connect a Neon / Supabase database to the project.');
  const config = {
    port: parseInt(process.env.PORT || '4000', 10),
    databaseUrl: process.env.DATABASE_URL || 'postgres://rp:rp@localhost:5432/rental_passport',
    production: HOSTED,
    serverless: SERVERLESS,
    dataDir,
    sessionSecret: secret('SESSION_SECRET', dataDir),
    dataKey: Buffer.from(secret('DATA_KEY', dataDir), 'hex'),
    ...overrides,
  };
  if (config.dataKey.length !== 32) throw new Error('DATA_KEY must be 64 hex characters (32 bytes)');
  return config;
}

module.exports = { loadConfig, databaseUrlFromEnv };
