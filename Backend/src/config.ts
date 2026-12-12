import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(backendRoot, '.runtime', 'config.json');
const local = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf8')) : {};
for (const key of ['DATABASE_URL', 'SESSION_SECRET', 'DEMO_PASSWORD']) {
  if (!process.env[key] && local[key]) process.env[key] = local[key];
}
export const config = {
  databaseUrl: process.env.DATABASE_URL ?? '',
  secret: process.env.SESSION_SECRET ?? '',
  port: Number(process.env.PORT ?? 3100),
  production: process.env.NODE_ENV === 'production',
  origin: process.env.APP_ORIGIN ?? 'http://localhost:3100',
  trustProxyLoopback: process.env.TRUST_PROXY_LOOPBACK === 'true',
  webRoot: path.resolve(backendRoot, process.env.GAME_WEB_ROOT ?? '../Builds/ReleaseWebGL'),
  cmsRoot: path.resolve(backendRoot, '../CMS/dist'),
  practiceRoot: path.resolve(backendRoot, 'public/practice'),
  defenseRoot: path.resolve(backendRoot, '../Builds/KnowledgeDefenseWebGL'),
  brawlRoot: path.resolve(backendRoot, '../Builds/MonsterBrawlWebGL'),
};

export function validateConfig() {
  if (!config.databaseUrl || config.secret.length < 32)
    throw new Error('Set DATABASE_URL and SESSION_SECRET (32+ characters), or run dev:setup.');
  if (config.production && !config.origin.startsWith('https://'))
    throw new Error('Production requires HTTPS APP_ORIGIN.');
  if (
    process.env.TRUST_PROXY_LOOPBACK &&
    !['true', 'false'].includes(process.env.TRUST_PROXY_LOOPBACK)
  )
    throw new Error('TRUST_PROXY_LOOPBACK must be true or false.');
  if (new URL(config.origin).origin !== config.origin)
    throw new Error('APP_ORIGIN must be an exact origin without a path or trailing slash.');
  if (config.production && !config.trustProxyLoopback)
    throw new Error('Production requires the reviewed loopback TLS proxy (ADR0016).');
}
