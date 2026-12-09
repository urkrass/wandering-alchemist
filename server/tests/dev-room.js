// Local QA only. Does not expose or persist the randomly generated staff credential.
import {randomBytes} from 'node:crypto';
import {startService} from '../index.js';
const secret = randomBytes(32).toString('base64url');
const port = Number(process.env.PORT || 2567);
const app = await startService({port,host:'127.0.0.1',secret});
const response = await fetch('http://127.0.0.1:'+app.port+'/api/teacher/access',{method:'POST',
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify({open:true})});
const info = await response.json();
console.log('Local QA server · http://127.0.0.1:'+app.port+' · disposable class key '+info.gate.accessCode);
process.once('SIGTERM',async()=>{await app.stop();process.exit(0);});
