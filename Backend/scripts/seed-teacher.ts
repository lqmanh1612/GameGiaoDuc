import '../src/config.js';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
const file = '.runtime/config.json',
  local = JSON.parse(fs.readFileSync(file, 'utf8'));
const db = new PrismaClient();
try {
  const username = local.TEACHER_USERNAME || 'teacher';
  let user = await db.user.findUnique({ where: { username } });
  if (user && (!['TEACHER', 'ADMIN'].includes(user.role) || !local.TEACHER_PASSWORD))
    throw new Error(
      'Existing account cannot be overwritten/promoted; provide an authorized Teacher account instead.',
    );
  if (!user) {
    const password = randomBytes(18).toString('base64url');
    user = await db.user.create({
      data: {
        username,
        displayName: 'Giáo viên demo',
        role: 'TEACHER',
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    local.TEACHER_USERNAME = username;
    local.TEACHER_PASSWORD = password;
    fs.writeFileSync(file, JSON.stringify(local, null, 2));
  }
  console.log(
    'Teacher dev account ready; credentials stored only in Backend/.runtime/config.json.',
  );
} finally {
  await db.$disconnect();
}
