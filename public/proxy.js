const http = require('http');
const fs = require('fs');
const path = require('path');

// Configuración de puertos y rutas
const PORT = Number(process.env.PORT) || 8080;
const API_HOST = process.env.API_HOST || 'localhost';
const API_PORT = Number(process.env.API_PORT) || 3000;
const PUBLIC_DIR = __dirname;

// Límites defensivos para el proxy API
const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000;
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX) || 120;
const MAX_BODY_BYTES = Number(process.env.MAX_BODY_BYTES) || 1024 * 1024; // 1 MB
const API_TIMEOUT_MS = Number(process.env.API_TIMEOUT_MS) || 10_000;
const rateLimitStore = new Map();

function verificarRateLimit(ip) {
  const ahora = Date.now();
  const registro = rateLimitStore.get(ip);

  if (!registro || ahora >= registro.resetAt) {
    if (rateLimitStore.size > 1000) {
      for (const [k, v] of rateLimitStore.entries()) {
        if (ahora >= v.resetAt) rateLimitStore.delete(k);
      }
    }
    const nuevo = { count: 1, resetAt: ahora + RATE_LIMIT_WINDOW_MS };
    rateLimitStore.set(ip, nuevo);
    return { permitido: true, restante: RATE_LIMIT_MAX - 1, resetAt: nuevo.resetAt };
  }

  registro.count += 1;
  return {
    permitido: registro.count <= RATE_LIMIT_MAX,
    restante: Math.max(0, RATE_LIMIT_MAX - registro.count),
    resetAt: registro.resetAt,
  };
}

// Tipos MIME para servir los archivos estáticos de la carpeta public
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};


function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}


function proxyToApi(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const clientIp = req.socket?.remoteAddress || 'unknown';
  const limite = verificarRateLimit(clientIp);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX));
  res.setHeader('X-RateLimit-Remaining', String(limite.restante));

  if (!limite.permitido) {
    const retryAfterSec = Math.max(1, Math.ceil((limite.resetAt - Date.now()) / 1000));
    res.writeHead(429, {
      'Content-Type': 'application/json; charset=utf-8',
      'Retry-After': String(retryAfterSec),
    });
    res.end(
      JSON.stringify({
        error: 'Demasiadas solicitudes (429 Too Many Requests). Intenta nuevamente en unos segundos.',
      })
    );
    return;
  }

  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > MAX_BODY_BYTES) {
    res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'El cuerpo de la solicitud excede el límite permitido (1 MB).' }));
    return;
  }

  const targetPath = req.url.replace(/^\/api/, '') || '/';

  const options = {
    hostname: API_HOST,
    port: API_PORT,
    path: targetPath,
    method: req.method,
    headers: {
      ...req.headers,
      host: `${API_HOST}:${API_PORT}`,
    },
  };

  const proxyReq = http.request(options, (proxyRes) => {
    const responseHeaders = {
      ...proxyRes.headers,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    res.writeHead(proxyRes.statusCode || 500, responseHeaders);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.setTimeout(API_TIMEOUT_MS, () => {
    proxyReq.destroy(new Error('Tiempo de espera agotado al conectar con el servidor API.'));
    if (!res.headersSent) {
      res.writeHead(504, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Tiempo de espera agotado (504 Gateway Timeout).' }));
    }
  });

  proxyReq.on('error', (err) => {
    console.error(`[Proxy Error] No se pudo conectar con http://${API_HOST}:${API_PORT}${targetPath}:`, err.message);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          error: 'No se pudo conectar con el servidor API (carpeta servidor).',
          detalle: `Verifica que json-server esté corriendo en http://${API_HOST}:${API_PORT} (npm start).`,
        })
      );
    }
  });

  let bytesRecibidos = 0;
  let excedido = false;
  req.on('data', (chunk) => {
    bytesRecibidos += chunk.length;
    if (bytesRecibidos > MAX_BODY_BYTES && !excedido) {
      excedido = true;
      proxyReq.destroy();
      if (!res.headersSent) {
        res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'El cuerpo de la solicitud excede el límite permitido (1 MB).' }));
      }
      req.destroy();
    }
  });

  req.pipe(proxyReq, { end: true });
}


function serveStaticFile(req, res) {
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Solicitud inválida');
    return;
  }

  const relativePath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const safePath = path.normalize(path.join(PUBLIC_DIR, relativePath));

 
  if (!(safePath === PUBLIC_DIR || safePath.startsWith(PUBLIC_DIR + path.sep)) || path.basename(safePath) === 'proxy.js') {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acceso denegado');
    return;
  }

  fs.stat(safePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Archivo no encontrado');
      return;
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    const stream = fs.createReadStream(safePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Error interno al leer el archivo');
    });
    stream.pipe(res);
  });
}

const server = http.createServer((req, res) => {
  if (req.url === '/api' || req.url.startsWith('/api/')) {
    proxyToApi(req, res);
  } else {
    serveStaticFile(req, res);
  }
});

server.listen(PORT, () => {
  console.log(`Frontend (public) disponible en: http://localhost:${PORT}`);
  console.log(`Proxy API activo: http://localhost:${PORT}/api -> http://${API_HOST}:${API_PORT}`);
});