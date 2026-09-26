/**
 * Owner-only password reset, for use until reset emails are wired up.
 *
 * Run it inside the Railway service (it edits the database on the volume):
 *   railway ssh
 *   npm run set-password -- someone@example.com 'new-password-here'
 *
 * Locally it edits ./plato.db instead.
 */
import path from 'path';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error('Usage: npm run set-password -- <email> <new password>');
  process.exit(1);
}
if (password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

const dbPath = process.env.NODE_ENV === 'production'
  ? '/app/data/plato.db'
  : path.join(process.cwd(), 'plato.db');

const db = new Database(dbPath);
const user = db
  .prepare('SELECT id FROM users WHERE lower(email) = lower(?)')
  .get(email) as { id: string } | undefined;

if (!user) {
  console.error(`No account found for ${email}`);
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id);
console.log(`Password updated for ${email}. They can sign in with it now.`);
