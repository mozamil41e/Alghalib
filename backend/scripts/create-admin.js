// ينشئ حساب مدير في قاعدة .env (محلياً). الاستعمال:
//   npm run create-admin -w backend -- --name "الاسم" --username admin
// كلمة المرور تُطلب من الطرفية (لا تُكتب في سطر الأوامر حتى لا تبقى في السجل)،
// أو تؤخذ من ADMIN_PASSWORD إن كانت معرّفة.
import { parseArgs } from 'node:util';
import readline from 'node:readline';
import bcrypt from 'bcryptjs';
import '../src/config/env.js';
import pool from '../src/config/database.js';
import { adminProblems, SALT_ROUNDS } from '../src/database/first-admin.js';
import { migrate } from '../src/database/migrate.js';

const { values } = parseArgs({
  options: { name: { type: 'string' }, username: { type: 'string' } },
});

function askHidden(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = text => {
      if (text.includes(question)) process.stdout.write(text);
    };
    rl.question(question, answer => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const name = values.name?.trim() || process.env.ADMIN_NAME?.trim();
const username = values.username?.trim() || process.env.ADMIN_USERNAME?.trim();
if (!name || !username) {
  console.error('Usage: npm run create-admin -w backend -- --name "Full name" --username admin');
  process.exit(1);
}

const password = process.env.ADMIN_PASSWORD || (await askHidden('Password (6-72 characters): '));
const problems = adminProblems({ name, username, password });
if (problems.length > 0) {
  console.error(`❌ ${problems.join('\n❌ ')}`);
  process.exit(1);
}

const conn = await pool.getConnection();
try {
  await migrate(conn);
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  await conn.execute("INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, 'admin')", [
    name,
    username,
    hash,
  ]);
  console.log(`✅ Admin "${username}" created in ${process.env.DB_NAME}`);
} catch (err) {
  console.error(err.code === 'ER_DUP_ENTRY' ? `❌ Username "${username}" is taken` : `❌ ${err.message}`);
  process.exitCode = 1;
} finally {
  conn.release();
  await pool.end();
}
