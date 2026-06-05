require('dotenv').config();
const pool = require('../db');
const crypto = require('crypto');

const PEPPER = process.env.PEPPER || 'mon_pepper_secret';

(async () => {
  try {
    console.log('👤 Création admin...');
    
    const password = 'admin1234' + PEPPER;
    const hash = crypto.createHash('sha256').update(password).digest('hex');
    
    await pool.query(
      `INSERT INTO users (username, email, password_hash, role) 
       VALUES ($1, $2, $3, $4) 
       ON CONFLICT (email) DO NOTHING`,
      ['admin', 'admin@cinelog.com', hash, 'admin']
    );
    
    console.log('✅ Admin créé: admin@cinelog.com / admin1234\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur:', err.message);
    process.exit(1);
  }
})();
