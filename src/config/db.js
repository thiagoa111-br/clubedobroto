const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL
  ? process.env.DATABASE_URL.split('?')[0]
  : '';

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
});

module.exports = {
  query: (text, params) => pool.query(text, params),
};