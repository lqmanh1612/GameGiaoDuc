// Explicit local-only bootstrap; never run automatically and never promote an
// existing account. Initial credentials remain only in the private runtime file.
import '../src/config.js';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.js';
if (config.production) throw Error('Local Admin bootstrap is disabled in production.');
const file = '.runtime/config.json',
  local = JSON.parse(fs.readFileSync(file, 'utf8')),
  db = new PrismaClient();
try {
  const username = local.ADMIN_USERNAME || 'admin';
  const existing = await db.user.findUnique({ where: { username } });
  if (existing) {
    if (
      existing.role !== 'ADMIN' ||
      !existing.isActive ||
      !local.ADMIN_PASSWORD ||
      !(await bcrypt.compare(local.ADMIN_PASSWORD, existing.passwordHash))
    )
      throw Error('Existing account will not be overwritten or promoted.');
  } else {
    const password = randomBytes(18).toString('base64url');
    await db.user.create({
      data: {
        username,
        displayName: 'Quản trị viên cục bộ',
        role: 'ADMIN',
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    local.ADMIN_USERNAME = username;
    local.ADMIN_PASSWORD = password;
    fs.writeFileSync(file, JSON.stringify(local, null, 2));
  }
  console.log('Local Admin ready; credentials only in Backend/.runtime/config.json.');
} finally {
  await db.$disconnect();
}
