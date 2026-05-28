const { Pool } = require('pg')

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: 5432,
    database: process.env.DB_NAME || 'cinelog',
    user: process.env.DB_USER || 'user',
    password: process.env.DB_PASSWORD || 'pass',
    ssl: false
})

module.exports = pool