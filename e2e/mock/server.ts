import { createServer } from 'node:http';
import { auth, isAuthenticated, resetAuth } from './auth';
import { catalog, resetCatalog } from './catalog';
import { passwords, resetPasswords } from './passwords';
import { temporary, resetTemporary } from './temporary';
import { appURL, mockURL } from '../urls';

createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', mockURL);
  const method = request.method ?? 'GET';
  response.setHeader('Access-Control-Allow-Origin', appURL);
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, Content-Type, Accept'
  );
  response.setHeader(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  );
  if (method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }
  if (method === 'GET' && url.pathname === '/health') {
    response.writeHead(200).end('ok');
    return;
  }
  if (method === 'POST' && url.pathname === '/reset') {
    resetAuth();
    resetCatalog();
    resetPasswords();
    resetTemporary();
    response.writeHead(204).end();
    return;
  }
  if (!url.pathname.startsWith('/api/v2/')) {
    response.writeHead(404).end();
    return;
  }
  try {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
    const path = url.pathname.slice('/api/v2'.length);
    const token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    const userAgent = request.headers['user-agent'] ?? '';
    const args = [method, path, body, url.searchParams] as const;
    const result =
      auth(...args, token, userAgent) ??
      (isAuthenticated(token)
        ? (catalog(...args) ?? passwords(...args) ?? temporary(...args))
        : { status: 401, data: { message: 'Unauthenticated.' } });
    response.writeHead(result?.status ?? 404, {
      'Content-Type': 'application/json',
    });
    response.end(JSON.stringify(result?.data ?? null));
  } catch (error) {
    console.error(method, url.pathname, error);
    response.writeHead(500).end();
  }
}).listen(Number(new URL(mockURL).port), '127.0.0.1');
