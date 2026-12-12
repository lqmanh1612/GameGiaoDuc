// Manual operation only. Credentials come from a private environment file, never argv/logs.
import '../src/config.js';
import { PrismaClient } from '@prisma/client';
import { bootstrapFirstAdmin } from '../src/bootstrap-admin.js';
if (!process.argv.includes('--first-admin'))
  throw new Error('Explicit --first-admin confirmation is required.');
const db = new PrismaClient();
try {
  await bootstrapFirstAdmin(db, {
    username: process.env.BOOTSTRAP_ADMIN_USERNAME,
    displayName: process.env.BOOTSTRAP_ADMIN_DISPLAY_NAME || 'Quản trị viên',
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  });
  console.log('First Admin created. Credentials were not printed or saved by this command.');
} catch {
  console.error(
    'First Admin not created. Check private input, DB connection and whether an Admin/username already exists; no account was overwritten.',
  );
  process.exitCode = 1;
} finally {
  delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
  await db.$disconnect();
}
