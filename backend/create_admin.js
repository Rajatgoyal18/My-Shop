require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./models/db');

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
    process.exit(1);
  }

  const hash = bcrypt.hashSync(password, 10);
  try {
    await db.ready;
    await db.run('INSERT OR IGNORE INTO admins (email, password_hash) VALUES (?, ?)', [email, hash]);
    console.log('Admin created (or already exists):', email);
  } catch (err) {
    console.error(err);
  }
  process.exit(0);
}

main();
