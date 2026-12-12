// Local QA transport fault injection only. Never mounted in the shipping API.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const folder = path.resolve('../production/qa/evidence/final-builds-20261124');
const control = path.join(folder, 'network-control.json'),
  events = path.join(folder, 'network-events.jsonl');
const server = http.createServer((req, res) => {
  if (!req.url.startsWith('/api/v1/')) {
    res.writeHead(404);
    res.end();
    return;
  }
  const rule = fs.existsSync(control) ? JSON.parse(fs.readFileSync(control, 'utf8')) : {};
  const matched =
    rule.mode &&
    rule.mode !== 'used' &&
    req.method === rule.method &&
    new URL(req.url, 'http://localhost').pathname.endsWith(rule.suffix);
  if (matched) {
    fs.writeFileSync(control, JSON.stringify({ ...rule, mode: 'used' }));
    fs.appendFileSync(
      events,
      JSON.stringify({
        observedAt: new Date().toISOString(),
        fault: rule.mode,
        method: req.method,
        path: new URL(req.url, 'http://localhost').pathname,
      }) + '\n',
    );
  }
  if (matched && rule.mode === 'drop-before') {
    req.resume();
    res.destroy();
    return;
  }
  const upstream = http.request(
    { hostname: '127.0.0.1', port: 3101, path: req.url, method: req.method, headers: req.headers },
    (reply) => {
      if (matched && rule.mode === 'drop-after') {
        reply.resume();
        reply.once('end', () => res.destroy());
        return;
      }
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    },
  );
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(upstream);
});
server.listen(3102, '127.0.0.1', () => console.log('FINAL_QA_PROXY_READY 3102 -> 3101'));
process.stdin.resume();
process.stdin.on('data', (data) => {
  if (String(data).trim() === 'stop') server.close(() => process.exit(0));
});
