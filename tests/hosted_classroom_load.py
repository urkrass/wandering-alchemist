"""Measure bounded classroom sessions on the deployed free Render service.

Run from the repository with a teacher-issued temporary class key. The probe sends
ordinary player movements and pings for roughly a minute at each of 10, 20 and 30 seats.
"""
import asyncio
import base64
import datetime
import getpass
import json
import os
from pathlib import Path
import time
from urllib.parse import urlparse

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://urkrass.github.io/__alchemist-check-local__/"
ENDPOINT = "https://wandering-alchemist-classroom-33wa.onrender.com"
SDK = (ROOT / "sdk/v1/classroom.js").read_text()


def utc():
    return datetime.datetime.now(datetime.UTC).isoformat()


def browser_proxy():
    url = urlparse(os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy", ""))
    if not url.hostname:
        return None
    server = f"{url.scheme}://{url.hostname}" + (f":{url.port}" if url.port else "")
    options = {"server": server}
    if url.username:
        options.update(username=url.username, password=url.password)
    return options


async def client(browser):
    context = await browser.new_context()

    async def local_probe(route):
        if route.request.url == SITE:
            await route.fulfill(content_type="text/html", body="<title>Classroom measurement</title>")
        elif route.request.url == SITE + "sdk.js":
            await route.fulfill(content_type="application/javascript", body=SDK)
        else:
            await route.continue_()

    # The two tiny QA frontends are fulfilled from the checkout. All HTTP admissions
    # and WebSocket connections to the classroom service leave the local browser.
    await context.route(SITE + "**", local_probe)
    page = await context.new_page()
    await page.goto(SITE, timeout=25000)
    await page.evaluate("""async endpoint => {
      const {Classroom} = await import('./sdk.js');
      window.enter = (key, invite, game='alchemist-passage', template='puzzle') => {
        const classroom = new Classroom({endpoint,game,template});
        const seat = invite ? classroom.join(invite) : classroom.create(key);
        const deadline = new Promise((_,reject) =>
          setTimeout(() => reject(Error('Room admission timed out')),22000));
        return Promise.race([seat,deadline]);
      };
    }""", ENDPOINT)
    return page


async def main():
 async with async_playwright() as p:
  key = getpass.getpass("Temporary classroom key: ").strip()
  b = await p.chromium.launch(
    executable_path=os.environ.get("CHROMIUM_PATH"), proxy=browser_proxy(),
    args=["--no-sandbox", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
  )
  host,guest=await asyncio.gather(client(b),client(b))
  code=await host.evaluate("async k=>{window.s=await enter(k);return s.code;}",key)
  await guest.evaluate("async code=>{window.s=await enter('',code);}",code)
  await host.wait_for_function("s.state&&Object.keys(s.state.players).length===2",timeout=15000)
  await host.evaluate("s.toggle('ferry')");await guest.wait_for_function("s.state?.values.ferry===true",timeout=10000)
  await guest.evaluate("s.set('gear',3)");await host.wait_for_function("s.state?.values.gear===3",timeout=10000)
  await asyncio.gather(host.evaluate("s.leave()"),guest.evaluate("s.leave()"));await guest.context.close()
  print('Two independent browser contexts exchanged authoritative changes.',flush=True)
  load=host;cdp=await host.context.new_cdp_session(load);await cdp.send('Network.enable')
  wire={'rx':0,'tx':0}
  def tally(label,event):
   frame=event['response'];payload=frame.get('payloadData','');wire[label]+=len(base64.b64decode(payload)) if frame['opcode']==2 else len(payload.encode())
  cdp.on('Network.webSocketFrameReceived',lambda e:tally('rx',e));cdp.on('Network.webSocketFrameSent',lambda e:tally('tx',e))
  await load.evaluate("""window.clients=[];window.lastCode='';window.sequence=0;window.active=false;window.rtt=[];window.states=0;window.corrections=0;""")
  measurements=[]
  for n in [10,20,30]:
   await load.evaluate('''async ([key,n])=>{
    for(let i=clients.length;i<n;i++){
      const r=await enter(key,i%4?lastCode:'','wandering-alchemist','rpg');lastCode=r.code;
      const pending=new Map();clients.push({r,pending});
      r.on('state',()=>{if(active)states++});
      r.on('correction',()=>{if(active)corrections++});
      r.on('pong',data=>{if(pending.has(data.nonce)){if(active)rtt.push(performance.now()-pending.get(data.nonce));pending.delete(data.nonce);}});
    }
   }''',[key,n])
   await load.wait_for_function("clients.every(c=>c.r.state&&c.r.status==='connected')",timeout=10000)
   now=utc();start=time.monotonic();before=dict(wire)
   result=await load.evaluate('''async ()=>{
     active=true;rtt=[];states=0;corrections=0;let ticks=0;const start=performance.now();
     const interval=setInterval(()=>{ticks++;
       clients.forEach(({r,pending},i)=>{
         let a=ticks*.1+i*.12;r.move({x:Math.sin(a)*.38,z:9+Math.cos(a)*.38,facing:a,animation:'walk'});
         if(ticks%10===0){const nonce=++sequence;pending.set(nonce,performance.now());r.send('ping',{nonce});}
       });
     },100);
     await new Promise(r=>setTimeout(r,61500));clearInterval(interval);active=false;
     const list=rtt.sort((a,b)=>a-b),end=performance.now(),sec=(end-start)/1000;
     return {clients:clients.length,rooms:new Set(clients.map(c=>c.r.code)).size,seconds:+sec.toFixed(2),
       connectionCountAtEnd:clients.filter(c=>c.r.status==='connected').length,roundTrips:list.length,
       medianRoundTripMs:Math.round(list[Math.floor(list.length*.5)]),p95RoundTripMs:Math.round(list[Math.floor(list.length*.95)]),
       snapshotsPerSecondPerClient:+(states/sec/clients.length).toFixed(2),movementCorrections:corrections};
   }''')
   elapsed=time.monotonic()-start;result.update(utcStart=now,utcEnd=utc(),
     serverToClientsWsPayloadKiBps=round((wire['rx']-before['rx'])/1024/elapsed,2),clientsToServerWsPayloadKiBps=round((wire['tx']-before['tx'])/1024/elapsed,2))
   measurements.append(result)
   report=Path(os.environ.get('CLASSROOM_QA_OUTPUT','hosted-classroom-measurements.json'))
   report.write_text(json.dumps(measurements,indent=2)+'\n')
   print(result,flush=True)
  await load.evaluate("Promise.all(clients.map(c=>c.r.leave()))");await b.close()
asyncio.run(main())
