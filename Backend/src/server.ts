import { PrismaClient } from '@prisma/client';
import { config, validateConfig } from './config.js';
import { createApp } from './app.js';

validateConfig();
const db = new PrismaClient();
const service = createApp(db);
const server = service.app.listen(config.port, '127.0.0.1', () =>
  console.log(`GameGiaoDuc: ${config.origin}/game/`),
);
const stop = () =>
  server.close(async () => {
    await service.close();
    await db.$disconnect();
  });
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
