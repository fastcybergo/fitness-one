/* Простой статический сервер без зависимостей.
   Запуск:  node server.js [порт]
   Открой на телефоне (та же Wi-Fi сеть):  http://<IP-компа>:8080 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = __dirname;
const port = Number(process.argv[2]) || 8080;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png':  'image/png',
  '.svg':  'image/svg+xml',
  '.webp': 'image/webp',
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = url === '/' ? '/index.html' : url;
  const p = path.normalize(path.join(root, file));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end('403'); }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

server.listen(port, () => {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets))
    for (const ni of nets[name] || [])
      if (ni.family === 'IPv4' && !ni.internal) ips.push(ni.address);
  console.log('Fitness One запущен. На телефоне (та же Wi-Fi сеть) открой в Chrome:');
  ips.forEach(ip => console.log('  http://' + ip + ':' + port));
  console.log('Сервер работает — для остановки Ctrl+C');
});
