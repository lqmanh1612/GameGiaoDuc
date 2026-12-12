import http from 'node:http';
import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const webRoot = fileURLToPath(new URL('../../Builds/MonsterBrawlWebGL/', import.meta.url));
if (!existsSync(new URL('../../Builds/MonsterBrawlWebGL/index.html', import.meta.url))) {
  throw new Error('Build MonsterBrawlBuild.BatchWebGL before starting the preview.');
}

const app = express();
app.disable('x-powered-by');
app.use(
  express.static(webRoot, {
    setHeaders: (response) => response.setHeader('Cache-Control', 'no-store'),
  }),
);

http.createServer(app).listen(3122, '127.0.0.1', () => {
  console.log('Monster Brawl: http://localhost:3122/');
});
