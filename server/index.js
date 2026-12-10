import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ClassroomRoom } from './room.js';
import { maxArchiveBytes } from './lab-checkpoints.js';
import { Budget, equalSecret, gameTemplateValid, isRecord, limits, randomCode, roomIndex } from './policy.js';

const teacherPage = readFileSync(new URL('./teacher.html', import.meta.url), 'utf8');
const teacherScript = readFileSync(new URL('./teacher.js', import.meta.url), 'utf8');
const teacherStyle = readFileSync(new URL('./teacher.css', import.meta.url), 'utf8');
const classroomStyle = readFileSync(new URL('../examples/classroom.css', import.meta.url), 'utf8');
const classroomFont = readFileSync(new URL('../examples/type/roboto-latin.woff2', import.meta.url));
const publicPages = new Map([
  ['/classroom.css', ['text/css', classroomStyle]], ['/type/roboto-latin.woff2', ['font/woff2', classroomFont]],
  ['/teacher', ['text/html', teacherPage]], ['/teacher.js', ['text/javascript', teacherScript]],
  ['/teacher.css', ['text/css', teacherStyle]],
]);
class RequestError extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}
class PrivateServer extends Server {
  // The application exposes only its private invite routes and token-checked reconnect.
  attachMatchMakingRoutes() {}
}
function reply(res, status, body, mime = 'application/json') {
  res.writeHead(status, {'Content-Type':Buffer.isBuffer(body) ? mime : mime + '; charset=utf-8'});
  res.end(mime === 'application/json' ? JSON.stringify(body) : body);
}
async function bodyOf(req, limit = 2048) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new RequestError(415,'Use JSON.');
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new RequestError(413, 'Request too large.');
    chunks.push(chunk);
  }
  try {
    const val = JSON.parse(Buffer.concat(chunks));
    if (isRecord(val)) return val;
  } catch {}
  throw new RequestError(400, 'Expected a small JSON object.');
}
export async function startService({port = Number(process.env.PORT || 2567), host = '0.0.0.0', secret = process.env.TEACHER_SECRET || '',
  origins = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)} = {}) {
  if (!secret || secret.length < 32) throw new Error('Set TEACHER_SECRET to a private random value of at least 32 characters.');
  const reservations = new Set();
  const requests = new Budget(150,60_000);
  const loginFailures = new Budget(12,60_000);
  const upgrades = new Budget(150,60_000);
  const liveSockets = new Set();
  let bytesIn = 0, bytesOut = 0;
  let gate = {open:false, expires:0, accessCode:''};
  const currentGate = () => {
    if (gate.open && gate.expires <= Date.now()) gate = {open:false, expires:0, accessCode:''};
    return gate;
  };
  const summary = () => ({
    gate:currentGate(),
    rooms:[...roomIndex.values()].map(({data, code}) => ({
      code, game:data.game, template:data.template, players:Object.values(data.players).filter(p=>p.connected).length,
      reserved:Object.keys(data.players).length, startedAt:data.startedAt,
    })),
    health:{uptime:Math.floor(process.uptime()), rss:process.memoryUsage().rss, cpu:process.cpuUsage(), sockets:liveSockets.size,
      bytesIn:bytesIn + [...liveSockets].reduce((n,s)=>n+s.bytesRead,0),
      bytesOut:bytesOut + [...liveSockets].reduce((n,s)=>n+s.bytesWritten,0)},
  });
  const originOK = origin => !origin || !origins.length || origins.includes(origin);
  // The socket peer is trusted. Proxies may share a budget, sized for classroom NAT.
  const peer = req => req.socket.remoteAddress || 'local';
  const httpServer = http.createServer({requestTimeout:10_000,headersTimeout:8_000,maxHeaderSize:8192}, async (req,res) => {
    const path = (req.url || '').split('?')[0];
    const admin = path.startsWith('/api/teacher');
    const origin = req.headers.origin;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    try {
      if (!admin && (path.startsWith('/api/') || path.startsWith('/matchmake/') || path === '/health')) {
        if (!originOK(origin)) throw new RequestError(403,'This site is outside the classroom origin list.');
        const reconnect = path.startsWith('/matchmake/reconnect/');
        res.setHeader('Access-Control-Allow-Origin',(origins.length || reconnect) && origin ? origin : '*');
        // Colyseus 0.16 marks its reconnect XHR withCredentials even for token-only rooms.
        if (reconnect && origin) res.setHeader('Access-Control-Allow-Credentials','true');
        res.setHeader('Vary','Origin');
        res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers','Content-Type');
      }
      if (req.method === 'OPTIONS' && !admin) return reply(res,204,null);
      if (req.method === 'GET' && path === '/health') return reply(res,200,{ok:true,service:'wandering-alchemist',version:1});
      if (req.method === 'GET' && publicPages.has(path)) {
        const [mime,body] = publicPages.get(path);
        return reply(res,200,body,mime);
      }
      if (admin) {
        if (origin && new URL(origin).host !== req.headers.host) throw new RequestError(403,'Use the teacher console on this service.');
        const auth = req.headers.authorization || '';
        if (!auth.startsWith('Bearer ') || !equalSecret(auth.slice(7),secret)) {
          if (!loginFailures.take(peer(req))) throw new RequestError(429,'Please wait one minute before trying again.');
          throw new RequestError(401,'The teacher sign-in was unsuccessful.');
        }
        if (path === '/api/teacher' && req.method === 'GET') return reply(res,200,summary());
        if (req.method === 'POST' && path === '/api/teacher/access') {
          const data = await bodyOf(req);
          if (typeof data.open !== 'boolean') throw new RequestError(400,'Choose open or paused access.');
          gate = data.open ? {open:true,expires:Date.now()+2*60*60_000,accessCode:randomCode(8)} : {open:false,expires:0,accessCode:''};
          return reply(res,200,summary());
        }
        if (req.method === 'POST' && path === '/api/teacher/close') {
          const data = await bodyOf(req);
          const room = roomIndex.get(data.code);
          if (!room) throw new RequestError(404,'Room already closed.');
          room.closeRoom('Your teacher closed the room.');
          return reply(res,200,{ok:true});
        }
        throw new RequestError(404,'Unknown room control.');
      }
      if (path === '/api/laboratory/checkpoint' && req.method === 'POST') {
        if (!requests.take(peer(req))) throw new RequestError(429,'Try the journal again in one minute.');
        const data = await bodyOf(req, maxArchiveBytes);
        const room = roomIndex.get(data.code);
        const actor = room?.clients.find(client => client.sessionId === data.seat);
        if (!room?.checkpoints || room.closing || !actor || !room.data.players[data.seat]?.connected ||
            !equalSecret(data.token, room.roomId + ':' + actor.reconnectionToken)) {
          throw new RequestError(403,'Reconnect to your workshop to use this journal.');
        }
        try {
          if (data.operation === 'export') return reply(res,200,{book:room.checkpoints.export(room,actor.sessionId,secret)});
          if (data.operation === 'import') {
            room.checkpoints.import(room,actor.sessionId,data.book,secret);
            actor.send('state',room.snapshot(true));
            return reply(res,200,{ok:true});
          }
        } catch (error) { throw new RequestError(400,error.message); }
        throw new RequestError(400,'Choose whether to save or open the journal.');
      }
      if (req.method !== 'POST' || (!['/api/rooms','/api/join'].includes(path) && !/^\/matchmake\/reconnect\/[\w-]{1,40}$/.test(path))) {
        throw new RequestError(404,'Unknown classroom route.');
      }
      if (!requests.take(peer(req))) throw new RequestError(429,'Too many requests. Try again in one minute.');
      const data = await bodyOf(req);
      if (path.startsWith('/matchmake/reconnect/')) {
        if (typeof data.reconnectionToken !== 'string' || data.reconnectionToken.length > 64) throw new RequestError(403,'Reconnect window closed.');
        try { return reply(res,200,await matchMaker.reconnect(path.split('/')[3], {reconnectionToken:data.reconnectionToken})); }
        catch {throw new RequestError(403,'Reconnect window closed.');}
      }
      if (!currentGate().open) throw new RequestError(403,'Classroom access is paused. Your teacher can open it.');
      if (path === '/api/rooms') {
        if (!equalSecret(data.accessCode,gate.accessCode)) throw new RequestError(403,'Check the class key with your teacher.');
        if (!gameTemplateValid(data.game, data.template)) throw new RequestError(400,'Choose a valid game identifier and template.');
        if (roomIndex.size + reservations.size >= limits.rooms) throw new RequestError(503,'All classroom rooms are in use.');
        let code = randomCode();
        while (roomIndex.has(code) || reservations.has(code)) code = randomCode();
        reservations.add(code);
        try {
          const reservation = await matchMaker.create('classroom', {code,game:data.game,template:data.template});
          return reply(res,201,{code,reservation});
        } finally { reservations.delete(code); }
      }
      const code = typeof data.code === 'string' ? data.code.toUpperCase() : '';
      const room = roomIndex.get(code);
      if (!room || room.closing || room.data.game !== data.game) throw new RequestError(404,'Check the game and room code.');
      try {
        const reservation = await matchMaker.joinById(room.roomId,{});
        return reply(res,200,{code,reservation});
      } catch {throw new RequestError(409,'This room is full or has just closed.');}
    } catch (e) {
      if (!res.headersSent) reply(res,e.status || 500,{error:e.status ? e.message : 'Classroom service is busy.'});
    }
  });
  httpServer.maxConnections = 160;
  httpServer.keepAliveTimeout = 5000;
  const transport = new WebSocketTransport({
    server:httpServer,maxPayload:2048,perMessageDeflate:false,pingInterval:10_000,pingMaxRetries:2,
    verifyClient:({origin,req}) => originOK(origin) && liveSockets.size < limits.sockets && upgrades.take(peer(req)),
  });
  transport.wss.on('connection',(_ws, req) => {
    const s = req.socket;
    liveSockets.add(s);
    s.once('close',() => { liveSockets.delete(s); bytesIn += s.bytesRead; bytesOut += s.bytesWritten; });
  });
  const server = new PrivateServer({transport,greet:false,gracefullyShutdown:false});
  server.define('classroom',ClassroomRoom);
  await server.listen(port,host);
  return {port:httpServer.address().port,summary,stop:async () => {
    for (const room of roomIndex.values()) room.closeRoom('Classroom service restarting.');
    await server.gracefullyShutdown(false);
    httpServer.closeAllConnections();
  }};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const service = await startService();
  console.log('Classroom multiplayer listening on port ' + service.port);
  process.once('SIGTERM',async()=>{await service.stop();process.exit(0);});
  process.once('SIGINT',async()=>{await service.stop();process.exit(0);});
}
