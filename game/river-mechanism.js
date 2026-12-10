import './river-mechanism.css';
import {holds} from '../shared/chapter.js';

const hub = {x:148,y:123};
const spokes = Array.from({length:6}, (_,i) =>
  `<path d="M145 116Q139 93 147 64l10 1q-10 21-5 50z"
       transform="rotate(${i*60} ${hub.x} ${hub.y})"/>`).join('');
const rivets = Array.from({length:12}, (_,i) =>
  `<circle cx="148" cy="61" r="2.3" transform="rotate(${i*30} ${hub.x} ${hub.y})"/>`).join('');

function landingPlate() {
  return `<svg class="wa-river-art" viewBox="0 0 640 258" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="wa-river-water" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#c3d5c6"/><stop offset="1" stop-color="#7da69f"/>
      </linearGradient>
      <linearGradient id="wa-river-brass" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#f0d29c"/><stop offset=".54" stop-color="#b7884e"/><stop offset="1" stop-color="#806347"/>
      </linearGradient>
      <linearGradient id="wa-river-case" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#91a58d"/><stop offset="1" stop-color="#567264"/>
      </linearGradient>
      <pattern id="wa-river-grain" width="92" height="21" patternUnits="userSpaceOnUse">
        <path d="M0 4q21-4 43 0t49 0M8 12q20 4 47-1t37 1M32 18q16-4 43 0" fill="none" stroke="#583c2e" stroke-opacity=".25" stroke-width=".65"/>
      </pattern>
      <clipPath id="wa-river-rail-clip"><path d="M0 172h640v86H0z"/></clipPath>
    </defs>

    <path fill="url(#wa-river-water)" d="M0 0h640v217H0z"/>
    <path d="M0 35Q105 7 185 23T343 23Q453-2 510 14T640 14V0H0Z" fill="#d4ddbb"/>
    <path d="M0 45q106-25 185-12t158-1q100-28 171-10t126 1" fill="none" stroke="#e7ebcc" stroke-width="2" opacity=".72"/>
    <g fill="none" stroke="#edf0d9" stroke-linecap="round" opacity=".6">
      <path d="M11 87q30-6 60-5m3-1 18 1m111-33q19-5 51-4m-20 16 62-4m78 49 46-4m-250 17q22-6 56-7m10 19q45-6 77-4m150-102 44 1m15 15q41 1 65-2m-205 65 52-4m-484 47 38-2m417 16 45 0"/>
      <path d="M33 96l23-2m274-6 21-2m46-31 37-3m149 17 39-2m-131 56 28-2" opacity=".54"/>
    </g>
    <path d="M0 173h640v85H0z" fill="#ae8963"/>
    <g clip-path="url(#wa-river-rail-clip)">
      <path d="M0 173h640v17H0zm0 39h640v21H0z" fill="#bd9a72"/>
      <path d="M0 173h640v85H0z" fill="url(#wa-river-grain)"/>
      <path d="M0 190h640M0 213h640M0 234h640M83 213l-12 21m167-44-5 23m190 21 4 24m141-85 9 17" stroke="#795840" stroke-width="1.6" opacity=".78"/>
      <path d="M0 192h640M0 215h640M0 236h640" stroke="#d9b587" opacity=".6"/>
    </g>
    <path d="M0 172h640" stroke="#6e6451" stroke-width="3"/>
    <path d="M26 83q125 7 245 0 128 9 252-6l117 6" fill="none" stroke="#6f6c54" stroke-opacity=".67" stroke-width="3"/>
    <path d="M26 82q125 7 245 0 128 9 252-6l117 6" fill="none" stroke="#dbc59c" stroke-opacity=".9"/>
    <g stroke="#5e5948" stroke-width="1.1">
      <path d="M18 69l12-2 2 147-13 3zm247 0 13-2 4 121-14 2zm255-9 12-3 4 127-14 2z" fill="#997f5c"/>
      <path d="M19 70l4 0 2 144-6 3zm246 0 5-1 4 118-6 3zm255-10 5-1 3 125-6 2z" fill="#b59a6f" stroke="none"/>
    </g>
    <path d="M18 81q8 3 14-1m-12 5q7 2 11-1m234-5q8 3 14-1m-12 5q6 2 12-1m241-9q8 2 13-2m-11 6q6 2 11-1" fill="none" stroke="#e6d0a2" stroke-width="1.8"/>

    <ellipse cx="156" cy="224" rx="91" ry="15" fill="#573e2e" opacity=".19"/>
    <ellipse cx="552" cy="229" rx="85" ry="12" fill="#573e2e" opacity=".21"/>
    <path d="M104 212l26-12h71l-13 13zm0 0 84 1v12h-84z" fill="#727768" stroke="#4d594e" stroke-width="1.8"/>
    <path d="M132 200l5-64h29l4 65z" fill="#85684e" stroke="#564c3e" stroke-width="2"/>
    <path d="M137 154l8-2-1 47-9 1z" fill="#b39367"/>
    <path d="M130 172l45-1 2 13h-49z" fill="#7b8371" stroke="#514e3e" stroke-width="1.4"/>
    <path d="M138 175h27m-25 16 22-1m-16-3v12" stroke="#baaa88" opacity=".74" fill="none"/>
    <path d="M163 216l30-15 21 2-26 15z" fill="#899080"/>
    <path d="M189 115l35 0 14 12-22 15h-34z" fill="#5c6c62" stroke="#43554d" stroke-width="2"/>
    <path d="M200 118q12 10 2 20m6-20q12 9 2 20m6-20q11 8 2 19m5-17q8 4 3 13" fill="none" stroke="#c9ab79" stroke-width="2.5"/>
    <g class="wa-river-rope wa-river-rope-loose">
      <path d="M222 126q144 38 283-43 10-5 16 5 5 10-3 19l-17 48q-5 10 4 19" fill="none" stroke="#604d3b" stroke-width="4"/>
      <path d="M222 125q144 38 283-43 10-5 16 5 5 10-3 19l-17 48q-5 10 4 19" fill="none" stroke="#e1c28d" stroke-width="2.2"/>
    </g>
    <g class="wa-river-rope wa-river-rope-taut">
      <path d="M222 126l284-44q12-1 16 7t-4 17l-12 68" fill="none" stroke="#604d3b" stroke-width="4.4"/>
      <path d="M222 125l284-44q12-1 16 7t-4 17l-12 68" fill="none" stroke="#f5d9a1" stroke-width="2.5"/>
    </g>
    <path d="M506 75l15-7 8 28-16 9z" fill="#637466" stroke="#455a4e" stroke-width="1.4"/>
    <circle cx="518" cy="86" r="9" fill="url(#wa-river-brass)" stroke="#6a5140" stroke-width="1.5"/>
    <circle cx="518" cy="86" r="3" fill="#565f50"/>
    <path class="wa-river-pawl" d="M221 115l16-25 8 4-14 25-10 6z" fill="url(#wa-river-brass)" stroke="#604939" stroke-width="1.6"/>
    <circle cx="241" cy="94" r="3.5" fill="#483f34"/>
    <circle cx="152" cy="125" r="64" fill="none" stroke="#48574e" stroke-width="13" opacity=".57"/>
    <g class="wa-river-handwheel">
      <circle cx="148" cy="123" r="62" fill="none" stroke="#344e46" stroke-width="14"/>
      <circle cx="148" cy="123" r="63" fill="none" stroke="#688477" stroke-width="10"/>
      <circle cx="148" cy="123" r="59.6" fill="none" stroke="#b29a71" stroke-width="2.9"/>
      <path d="M94 94a61 61 0 0 1 88-21m17 13a62 62 0 0 1 8 49" fill="none" stroke="#b5c5a7" stroke-opacity=".84" stroke-width="1.4" stroke-linecap="round"/>
      <g fill="#809989" stroke="#3d574c" stroke-width="1.1">${spokes}</g>
      <g fill="#d9be8c" stroke="#597065" stroke-width=".8">${rivets}</g>
      <circle cx="148" cy="123" r="16" fill="#435b50" stroke="#334338" stroke-width="2"/>
      <circle cx="148" cy="123" r="11" fill="url(#wa-river-brass)" stroke="#dbbe90" stroke-width="1.15"/>
      <path d="M143 121l4-4 6 2 2 5-4 4-6-2z" fill="#5f6e59"/>
      <path d="M187 78l16-5 13-12" fill="none" stroke="#5c493e" stroke-width="9" stroke-linecap="round"/>
      <path d="M202 73l17-15" fill="none" stroke="#b18564" stroke-width="12" stroke-linecap="round"/>
      <path d="M207 68l11-10" fill="none" stroke="#ddb889" stroke-width="3.7" stroke-linecap="round"/>
      <circle cx="189" cy="80" r="4.4" fill="#d5b584" stroke="#544b3c" stroke-width="1.2"/>
    </g>

    <path d="M480 213h19v16h-19zm90 5h19v14h-19zm25-11 16-9v12l-16 9z" fill="#4c5749" stroke="#414b40" stroke-width="1.4"/>
    <path d="M475 169l106 9 33-21-1 53-33 20-105-13z" fill="url(#wa-river-case)" stroke="#37534b" stroke-width="2.2"/>
    <path d="M581 178l33-21v53l-33 20z" fill="#566f61" stroke="#405c51" stroke-width="1.3"/>
    <path d="M484 172l13 2v44l-13-1zm27 2 15 2v45l-15-2zm30 4 13 1v45l-13-2zm24 2 12 1v45l-12-2z" fill="#b4b999" opacity=".23"/>
    <path d="M499 174v44m30-41v46m28-44v47m37-56v51m11-58v52" fill="none" stroke="#3f6156" opacity=".63"/>
    <path d="M478 207l101 14 32-19m-137-23 107 12 31-19" fill="none" stroke="#46554b" stroke-width="3.5"/>
    <path d="M484 188q13 7 12 1m16 8q8-5 13-3m14 13q12 7 14 3m40-23 5-3m3 11 8-5" fill="none" stroke="#bec09b" opacity=".55"/>
    <path d="M479 167l32-20 101 9-31 23z" fill="#344a43" stroke="#a58b66" stroke-width="2.2"/>
    <g class="wa-river-parcel">
      <path d="M526 154l15-4 19 7-8 17-22-3z" fill="#c3a677" stroke="#5c4b35"/>
      <path d="M541 152l1 20" stroke="#e7d3a3" stroke-width="2.6"/>
    </g>
    <g class="wa-river-lid">
      <path d="M475 169q4-24 32-33l98 10q9 3 10 11l-34 23z" fill="#b08b61" stroke="#4a5a4b" stroke-width="2"/>
      <path d="M484 165q6-19 26-26l91 9q7 3 9 8l-29 18z" fill="#bca17a"/>
      <path d="M506 138q-18 13-19 28m43-26q-18 14-18 29m41-27q-17 13-17 30m43-27q-20 12-19 30m39-25q-17 12-18 24" fill="none" stroke="#82694d" stroke-width="1.2" opacity=".75"/>
      <path d="M474 167l107 12 33-22v7l-33 22-107-12z" fill="#769083" stroke="#436154" stroke-width="1.7"/>
      <path d="M488 168q3-22 23-31l12 1q-20 8-23 31z" fill="#758c7d" stroke="#4d6154"/>
      <path d="M559 175q1-20 22-31l10 1q-22 12-22 31z" fill="#789184" stroke="#4d6154"/>
      <g fill="#debc84"><circle cx="495" cy="165" r="1.6"/><circle cx="507" cy="146" r="1.6"/><circle cx="565" cy="170" r="1.6"/><circle cx="578" cy="151" r="1.6"/></g>
    </g>
    <path d="M527 176l17 2v19l-8 6-10-7z" fill="#46594e" stroke="#344c44" stroke-width="1.2"/>
    <g class="wa-river-catch">
      <path d="M527 172l15 2v16l-7 6-8-7z" fill="url(#wa-river-brass)" stroke="#655039" stroke-width="1.4"/>
      <path d="M532 182l5 1v6l-5-1z" fill="#566456"/>
      <circle cx="535" cy="176" r="1.2" fill="#f3d5a0"/>
    </g>
    <path d="M618 215q4-13 7-17m-1 22q4-22 10-28m-14 28q-1-9-8-12m-441 27q16 2 24-1m272 4-25 0m-245 4q17-2 29 0" fill="none" stroke="#5e735c" stroke-linecap="round" opacity=".72"/>
  </svg>`;
}

export function riverMechanism({site, winding=false, opened=false, holdUntil=0, wedged=false, actionable=true}) {
  const state = opened?'open':winding?'winding':'slack';
  const fromWheel = site==='wheel';
  const wheel = actionable&&fromWheel
    ? '<button type="button" class="wa-river-hit wa-river-wheel-hit" data-kind="action" data-type="engage" data-target="wheel" aria-label="Turn the illustrated wheel"></button>'
    : '';
  const latch = actionable&&!fromWheel
    ? '<button type="button" class="wa-river-hit wa-river-latch-hit" data-kind="action" data-type="unlatch" data-target="sluice" aria-label="Lift the illustrated chest latch"></button>'
    : '';
  const safeDeadline = wedged&&winding&&Number.isFinite(holdUntil)&&holdUntil>0 ? Math.trunc(holdUntil) : 0;
  const timer = safeDeadline ? `<div class="wa-river-timer" data-river-until="${safeDeadline}">
    <span class="wa-river-meter" aria-hidden="true"><i></i></span>
    <span class="wa-river-seconds"></span>
  </div>` : '';
  return `<div class="wa-river-rig" data-river-state="${state}" data-river-site="${site}">
    <div class="wa-river-illustration">${landingPlate()}${wheel}${latch}</div>
    <div class="wa-river-stops">
      <div><b>Winch</b><span>${wheel?'Drag the handle, or press the wheel.':state==='winding'?'Rope under tension':'West end of the landing'}</span></div>
      <div class="wa-river-stop-state"><b>Flood chest</b><span>${opened?'Latch open':latch&&winding?'Drag the latch up, or press it.':'East end of the landing'}</span></div>
    </div>
    ${timer}
  </div>`;
}

function localAngle(point, event) {
  return Math.atan2(event.clientY-point.y,event.clientX-point.x);
}

export function bindRiverMechanism(frame) {
  let gesture, suppressed, meter, ticker;

  function syncHold() {
    const next = frame.hidden?null:frame.querySelector('[data-river-until]');
    if(next===meter)return;
    clearTimeout(ticker);
    meter=next;
    if(!meter)return;
    const until=Number(meter.dataset.riverUntil);
    const fill=meter.querySelector('i'), seconds=meter.querySelector('.wa-river-seconds');
    function paintHold() {
      const left=Math.max(0,until-Date.now());
      fill.style.transform=`scaleX(${Math.min(1,left/holds.wheel)})`;
      const label=`${Math.ceil(left/1000)} s on the pawl`;
      if(seconds.textContent!==label)seconds.textContent=label;
      if(left&&meter?.isConnected)ticker=setTimeout(paintHold,Math.min(250,left));
    }
    paintHold();
  }
  new MutationObserver(syncHold).observe(frame,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});

  frame.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    const button=event.target.closest('.wa-river-hit');
    if(!button)return;
    const art=button.previousElementSibling, isWheel=button.classList.contains('wa-river-wheel-hit');
    const transform=art.getScreenCTM();
    if(!transform)return;
    const center=new DOMPoint(hub.x,hub.y).matrixTransform(transform);
    gesture={id:event.pointerId,button,isWheel,center,x:event.clientX,y:event.clientY,angle:localAngle(center,event),turned:0,moved:false};
    suppressed=null;
    if(event.isTrusted)button.setPointerCapture(event.pointerId);
  });

  frame.addEventListener('pointermove',event=>{
    if(gesture?.id!==event.pointerId)return;
    const {button,isWheel,center,x,y}=gesture;
    const dx=event.clientX-x, dy=event.clientY-y;
    gesture.moved ||= Math.hypot(dx,dy)>8;
    if(!gesture.moved)return;
    if(isWheel){
      const angle=localAngle(center,event);
      const delta=angle-gesture.angle;
      gesture.turned+=Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI;
      gesture.angle=angle;
      button.parentElement?.style.setProperty('--wa-river-drag',`${gesture.turned}deg`);
    } else {
      button.parentElement?.style.setProperty('--wa-river-lift',`${Math.min(0,Math.max(-14,dy*.7))}px`);
    }
  });

  function endGesture(event) {
    if(gesture?.id!==event.pointerId)return;
    const {button,isWheel,turned,moved,y}=gesture;
    gesture=null;
    button.parentElement?.style.removeProperty('--wa-river-drag');
    button.parentElement?.style.removeProperty('--wa-river-lift');
    if(event.type!=='pointerup'||!moved)return;
    suppressed=button;
    if((isWheel&&Math.abs(turned)>=22)||(!isWheel&&y-event.clientY>=16)){
      button.focus({preventScroll:true});
      button.click();
    }
  }
  frame.addEventListener('pointerup',endGesture);
  frame.addEventListener('pointercancel',endGesture);
  frame.addEventListener('lostpointercapture',endGesture);
  frame.addEventListener('click',event=>{
    if(!suppressed||!event.isTrusted||event.detail===0||!suppressed.contains(event.target))return;
    suppressed=null;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
}
