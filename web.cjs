const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const directory = path.join(__dirname, 'app', 'src', 'main', 'assets');
const port = Number(process.env.BUSETAS_PORT || 4175);
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};
http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const filename = pathname === '/' ? 'index.html' : pathname.slice(1);
  const type = contentTypes[path.extname(filename)];
  if (!type || !/^[\w.-]+$/.test(filename)) {
    response.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(directory, filename), (error, data) => {
    if (error) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }).end(data);
  });
}).listen(port, '127.0.0.1', () => console.log('Busetas Cúcuta http://127.0.0.1:' + port));