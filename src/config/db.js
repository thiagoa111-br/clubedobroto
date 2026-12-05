const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required');
}

const ssl = connectionString.includes('localhost')
  || connectionString.includes('127.0.0.1')
  ? false
  : { rejectUnauthorized: false };

const pool = new Pool({ connectionString, ssl });

module.exports = {
  query: (text, params) => pool.query(text, params),
};