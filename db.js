const { Pool } = require('pg');
if (!process.env.DATABASE_URL) throw Error('Defina DATABASE_URL');
module.exports = new Pool({connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000});