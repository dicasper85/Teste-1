const http = require('node:http');
const fs = require('node:fs');
const crypto = require('node:crypto');
const db = require('./db');
const password = process.env.APP_PASSWORD;
if (!password) throw Error('Defina APP_PASSWORD');
const hash = value => crypto.createHash('sha256').update(value).digest();
const auth = hash('Basic ' + Buffer.from('simulador:' + password).toString('base64'));
const html = fs.readFileSync('simulacao-fraldas.html','utf8');
const truck = fs.readFileSync('caminhao-id-logistics.png');
const workbook = JSON.parse(html.split('id="workbook">')[1].split('</script>')[0]);
function valid(edits) {
  return Array.isArray(edits) && [workbook.length, workbook.length + 1].includes(edits.length) &&
    edits.every((sheet,i) => sheet && typeof sheet === 'object' && !Array.isArray(sheet) &&
      Object.entries(sheet).every(([key,value]) => {
        if (!Number.isFinite(value)) return false;
        // The optional last object holds the independent PPR scenario.
        if (i === workbook.length && /^(D[3-9]|D1[0-5]|F5)$/.test(key)) return value > 0;
        const index = i === workbook.length ? 0 : i;
        if (!index && /^(share|G)(19|2[0-9]|3[89]|4[0-8])$/.test(key))
          return key.startsWith('share') ? value >= 0 && value <= 1 : value > 0;
        const cell = workbook[index].cells[key];
        return Array.isArray(cell) && !cell[1] && typeof cell[0] === 'number';
      }));
}
http.createServer(async (req,res) => {
  const send = (code,body='',type='text/plain') => {
    res.writeHead(code, {'Content-Type':type,'Cache-Control':'no-store','X-Frame-Options':'DENY'});
    res.end(body);
  };
  try {
    const path = req.url.split('?')[0];
    if (path === '/health') {
      const result = await db.query('SELECT version FROM public.simulacao_fraldas WHERE id=1');
      return send(result.rowCount ? 200 : 503);
    }
    if (!crypto.timingSafeEqual(hash(req.headers.authorization || ''), auth)) {
      res.setHeader('WWW-Authenticate','Basic realm="Simulador", charset="UTF-8"');
      return send(401);
    }
    if (req.method === 'GET') {
      if (path === '/' || path === '/simulacao-fraldas.html') {
        let scenario = null;
        try {
          const {rows} = await db.query('SELECT version, edits FROM public.simulacao_fraldas WHERE id=1');
          if (!valid(rows[0]?.edits)) throw Error('Invalid scenario');
          scenario = rows[0];
        } catch (error) {
          console.error('Scenario unavailable', error.code || error.message);
        }
        const page = html.replace('<!--scenario-->', () =>
          '<script type="application/json" id="scenario">' +
          JSON.stringify(scenario).replaceAll('<', '\\u003c') + '</script>');
        return send(200,page,'text/html; charset=utf-8');
      }
      if (path === '/caminhao-id-logistics.png') return send(200,truck,'image/png');
      if (path === '/api/simulacao') {
        const {rows} = await db.query('SELECT version, edits FROM public.simulacao_fraldas WHERE id=1');
        return send(200,JSON.stringify(rows[0]),'application/json');
      }
    }
    if (path !== '/api/simulacao' || req.method !== 'PUT') return send(404);
    if (req.headers['content-type'] !== 'application/json') return send(415);
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 1000000) return send(413);
    }
    const {version,edits} = JSON.parse(body) || {};
    if (!Number.isSafeInteger(version) || !valid(edits)) return send(400);
    const {rowCount} = await db.query(`UPDATE public.simulacao_fraldas
      SET edits=$1::jsonb, version=version+1, updated_at=now()
      WHERE id=1 AND version=$2`, [JSON.stringify(edits),version]);
    send(rowCount ? 204 : 409);
  } catch (error) {
    send(error instanceof SyntaxError ? 400 : 503);
  }
}).listen(process.env.PORT || 3000,'0.0.0.0');