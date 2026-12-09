const { createServer } = require('node:http');

const origins = (process.env.COOKMATE_MAP_ORIGINS ?? '').split(',').map((value) => value.trim()).filter(Boolean);
const securityCode = process.env.AMAP_JS_SECURITY_CODE;
const prefix = '/_AMapService';
const limits = new Map();

function upstream(path) {
  if (path === '/v4/map/styles') return 'https://webapi.amap.com';
  if (/^\/(?:v3|v4|v5)\/(?:config|place|geocode|log|assistant|map|traffic|direction)(?:\/[a-zA-Z0-9][a-zA-Z0-9_-]*){0,4}$/.test(path)) {
    return 'https://restapi.amap.com';
  }
  if (/^\/v3\/gridmap$/.test(path)) return 'https://wprd01.is.autonavi.com';
}

function allowedRate(address) {
  const minute = Math.floor(Date.now() / 60_000);
  const previous = limits.get(address);
  if (previous?.minute !== minute) {
    if (limits.size > 2000) {
      for (const [key, state] of limits) if (state.minute !== minute) limits.delete(key);
    }
    if (limits.size > 5000) return false;
    limits.set(address, { minute, count: 1 });
    return true;
  }
  return ++previous.count <= 160;
}

createServer(async (req, res) => {
  let incoming;
  let origin;
  try {
    incoming = new URL(req.url, 'http://localhost');
    origin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : '');
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (!origins.includes(origin) || !securityCode) {
    res.writeHead(403).end();
    return;
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' }).end();
    return;
  }
  const path = incoming.pathname.slice(prefix.length);
  const host = incoming.pathname.startsWith(prefix + '/') && upstream(path);
  if (req.method !== 'GET' || !host || incoming.search.length > 4000) {
    res.writeHead(404).end();
    return;
  }
  if (!allowedRate(req.socket.remoteAddress)) {
    res.writeHead(429).end();
    return;
  }
  try {
    const target = new URL(path, host);
    target.search = incoming.search;
    target.searchParams.set('jscode', securityCode);
    const response = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(7500) });
    res.writeHead(response.status, {
      'Content-Type': response.headers.get('content-type') ?? 'application/octet-stream',
      'Cache-Control': 'private, max-age=60',
    });
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(502).end();
  }
}).listen(Number(process.env.PORT) || 9000, '0.0.0.0');
