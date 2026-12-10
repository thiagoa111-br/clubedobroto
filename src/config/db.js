const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required');
}

const databaseUrl = new URL(connectionString);
const local = ['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname);

// SSL settings in the URL take precedence over the Pool SSL option.
// For URLs that only request encryption, retain the project's remote SSL settings.
const sslMode = databaseUrl.searchParams.get('sslmode');
const hasSslOptions = ['ssl', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']
  .some((option) => databaseUrl.searchParams.has(option));
if (!local && sslMode === 'require' && !hasSslOptions) {
  databaseUrl.searchParams.delete('sslmode');
}

const ssl = local ? false : { rejectUnauthorized: false };
const pool = new Pool({ connectionString: databaseUrl.toString(), ssl });

module.exports = {
  query: (text, params) => pool.query(text, params),
};