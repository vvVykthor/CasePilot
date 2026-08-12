/**
 * CasePilot Local Development & API Proxy Server
 * Pure Node.js - No npm install required!
 * Run using: node server.js
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const ENV_PATH = path.join(__dirname, '.env');

// Read Gemini API Key directly from .env
function getEnvApiKey() {
  try {
    if (fs.existsSync(ENV_PATH)) {
      const envContent = fs.readFileSync(ENV_PATH, 'utf8');
      const lines = envContent.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (
          trimmed.startsWith('GEMINI_API_KEY=') ||
          trimmed.startsWith('GOOGLE_API_KEY=') ||
          trimmed.startsWith('ANTHROPIC_API_KEY=')
        ) {
          const parts = trimmed.split('=');
          let val = parts.slice(1).join('=').trim();
          if (val.includes('#')) val = val.split('#')[0].trim();
          val = val.replace(/^["']|["']$/g, '');
          if (val && val !== 'your_api_key_here' && val !== 'your_gemini_api_key_here') {
            return val;
          }
        }
      }
    }
  } catch (e) {
    console.error('Eroare citire GEMINI în .env:', e);
  }
  return '';
}

// Read CVR API Key directly from .env
function getEnvCvrKey() {
  try {
    if (fs.existsSync(ENV_PATH)) {
      const envContent = fs.readFileSync(ENV_PATH, 'utf8');
      const lines = envContent.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('CVR_API_KEY=')) {
          let val = trimmed.split('=').slice(1).join('=').trim();
          if (val.includes('#')) val = val.split('#')[0].trim();
          val = val.replace(/^["']|["']$/g, '');
          if (val && val !== 'your_cvr_api_key_here') {
            return val;
          }
        }
      }
    }
  } catch (e) {
    console.error('Eroare citire CVR_API_KEY în .env:', e);
  }
  return '';
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.env': 'text/plain; charset=utf-8'
};

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check / Env Status
  if (req.url === '/api/status' && req.method === 'GET') {
    const key = getEnvApiKey();
    const cvrKey = getEnvCvrKey();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      hasEnvKey: !!key,
      keyPreview: key ? key.substring(0, 10) + '...' : null,
      hasCvrKey: !!cvrKey,
      cvrKeyPreview: cvrKey ? cvrKey.substring(0, 8) + '...' : null
    }));
    return;
  }

  // CVR Engine API Proxy Endpoint (https://api1.e-just.ro/v1)
  if (req.url.startsWith('/api/cvr')) {
    const targetPath = req.url.replace(/^\/api\/cvr/, '');
    const cvrKey = req.headers['x-api-key'] || getEnvCvrKey();

    if (!cvrKey) {
      console.error('⛔ Nicio cheie CVR_API_KEY detectată!');
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Nicio cheie CVR_API_KEY nu a fost găsită în fișierul .env.' }));
      return;
    }

    console.log(`📡 Proxy cerere CVR API: ${req.method} /v1${targetPath}`);

    const proxyHeaders = { ...req.headers };
    proxyHeaders['host'] = 'api1.e-just.ro';
    proxyHeaders['x-api-key'] = cvrKey;
    delete proxyHeaders['connection'];

    const options = {
      hostname: 'api1.e-just.ro',
      port: 443,
      path: '/v1' + targetPath,
      method: req.method,
      headers: proxyHeaders
    };

    const proxyReq = https.request(options, (proxyRes) => {
      console.log(`✅ Răspuns primit de la CVR API /v1${targetPath} (Status: ${proxyRes.statusCode})`);
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('❌ CVR API Proxy Error:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    });

    req.pipe(proxyReq);
    return;
  }

  // Gemini Proxy Endpoint
  if ((req.url === '/api/gemini' || req.url === '/api/claude') && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const apiKey = req.headers['x-api-key'] || getEnvApiKey();
        
        if (!apiKey) {
          console.error('⛔ Nicio cheie GEMINI_API_KEY detectată în .env!');
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Nicio cheie GEMINI_API_KEY nu a fost găsită în fișierul .env.' }));
          return;
        }

        console.log(`📡 Trimitere cerere către Google Gemini API (Cheie: ${apiKey.substring(0, 10)}...)...`);

        const targetModel = 'gemini-2.5-flash';
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey}`;

        const geminiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: body
        });

        const data = await geminiRes.text();
        console.log(`✅ Răspuns primit de la Gemini API (Status: ${geminiRes.status})`);
        
        res.writeHead(geminiRes.status, { 'Content-Type': 'application/json' });
        res.end(data);
      } catch (err) {
        console.error('❌ Proxy Error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Serve static files
  let reqPath = decodeURIComponent(req.url.split('?')[0]);
  if (reqPath === '/') reqPath = '/index.html';
  
  const filePath = path.join(__dirname, reqPath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

server.listen(PORT, () => {
  const envKey = getEnvApiKey();
  const cvrKey = getEnvCvrKey();
  console.log('\n==================================================');
  console.log(`🚀 CasePilot Server running at: http://localhost:${PORT}`);
  console.log(`🔑 Cheie Gemini API în .env: ${envKey ? 'DA (' + envKey.substring(0, 10) + '...)' : 'NU'}`);
  console.log(`⚡ Cheie CVR Engine API în .env: ${cvrKey ? 'DA (' + cvrKey.substring(0, 8) + '...)' : 'NU'}`);
  console.log('==================================================\n');
});
