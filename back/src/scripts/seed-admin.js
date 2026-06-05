require('dotenv').config();
const pool = require('../db');
const bcrypt = require('bcrypt');

const PEPPER = process.env.PEPPER || 'mon_pepper_secret';
const SALT_ROUNDS = 12;

(async () => {
  try {
    console.log('👤 Création admin...');
    
    const hash = await bcrypt.hash('admin1234' + PEPPER, SALT_ROUNDS);
    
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
