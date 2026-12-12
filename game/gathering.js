import {fieldTools,toolFor,beatWindow,checkStroke} from '../shared/gathering.js';
import {specimens} from '../shared/field-samples.js';
import './gathering.css';

// Time presses locally so the instrument reacts immediately. Each accepted
// stroke also goes to the room, which checks its own clock and the player's kit.
export function mountGathering(hud,{dispatch,finish,sound,notify}){
  const el=document.createElement('section');
  el.className='gather-rhythm';
  el.hidden=true;
  el.setAttribute('aria-label','Gathering');
  el.innerHTML=`<button type="button" data-stroke="0"></button>
    <div class="gather-score"><strong></strong><div class="gather-count" role="progressbar" aria-label="Completed strokes" aria-valuemin="0"></div>
    <span role="status"></span></div>
    <button type="button" data-stroke="1"></button><button type="button" data-abort aria-label="Stop gathering" title="Stop gathering (Esc)">×</button>`;
  hud.append(el);
  const buttons=[...el.querySelectorAll('[data-stroke]')],count=el.querySelector('.gather-count'),hint=el.querySelector('span');
  let run=null,animation=null;
  function cancel(){
    run=null;animation=null;el.hidden=true;
    delete hud.dataset.gathering;
  }
  function score(){
    const step=run.work?.count||0;
    count.setAttribute('aria-valuenow',step);
    [...count.children].forEach((dot,i)=>dot.toggleAttribute('data-filled',i<step));
    buttons.forEach((btn,i)=>btn.toggleAttribute('data-next',!run.done&&i===step%2));
  }
  function start(source){
    const id=toolFor[source],tool=fieldTools[id];
    run={source,id,tool,work:null,done:false,feedbackUntil:0};
    hud.dataset.gathering=id;el.hidden=false;
    el.querySelector('strong').textContent=specimens[source].name;
    count.innerHTML='<i></i>'.repeat(tool.strokes);
    count.setAttribute('aria-valuemax',tool.strokes);
    buttons.forEach((btn,i)=>{btn.textContent=tool.keys[i];btn.setAttribute('aria-keyshortcuts',tool.keys[i]);});
    score();tick();
  }
  function feedback(text){
    hint.textContent=text;
    run.feedbackUntil=performance.now()+280;
  }
  function tick(){
    if(!run)return;
    const now=performance.now(),{work,tool,done}=run;
    if(done){hint.textContent='Collecting…';return;}
    const elapsed=work?now-work.at:0;
    const timing=work?beatWindow(now,work,tool.period):'hit';
    if(timing==='expired'){
      run.work=null;score();feedback('Start again with '+tool.keys[0]);return;
    }
    const next=tool.keys[(work?.count||0)%2];
    const pulse=Math.max(1,Math.round(elapsed/tool.period));
    const progress=work?Math.max(0,Math.min(1,elapsed/tool.period-pulse+1)):1;
    el.style.setProperty('--beat',Math.round(progress*100)+'%');
    el.toggleAttribute('data-ready',timing==='hit');
    const text=work?(timing==='hit'?next+' now':'Next · '+next):'Start with '+next;
    if(now>=run.feedbackUntil&&hint.textContent!==text)hint.textContent=text;
  }
  async function press(key){
    if(!run||run.done)return;
    tick();
    const current=run,{id,work,tool,source}=current;
    const step=work?.count||0,expected=tool.keys[step%2];
    if(key!==expected){feedback('Alternate · '+expected+' next');return;}
    const action={type:'gather',source,key,step},now=performance.now();
    const hit=checkStroke(id,work,action,now);
    if(!hit.ok){feedback('Wait for '+expected);return;}
    current.work=hit.work;current.done=hit.complete;current.feedbackUntil=0;
    animation={at:now,duration:tool.period*.9};
    score();tick();
    sound.effect(id==='pick'?'stone':'grass');
    const result=await dispatch(action).catch(()=>({ok:false,reason:'Could not record the stroke. Try again.'}));
    if(run!==current)return;
    if(!result.ok){cancel();notify(result.reason||'Try gathering again.');return;}
    if(hit.complete){
      // Let the last visible stroke land before putting the sample away.
      const delay=Math.max(0,now+tool.period*.68-performance.now());
      setTimeout(()=>{if(run===current){cancel();finish(source);}},delay);
    }
  }
  for(const [index,button] of buttons.entries()){
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||!run)return;
      e.preventDefault();press(run.tool.keys[index]);
    });
    button.addEventListener('click',e=>{if(e.detail===0&&run)press(run.tool.keys[index]);});
  }
  el.querySelector('[data-abort]').onclick=cancel;
  return {start,cancel,tick,
    get active(){return !!run;},
    get progress(){
      if(!animation)return null;
      const t=(performance.now()-animation.at)/animation.duration;
      return t<1?t:null;
    },
    keydown(e){
      if(!run)return false;
      if(e.code==='Escape'){cancel();return true;}
      if(['KeyX','KeyC','KeyN','KeyH'].includes(e.code)){
        if(!e.repeat)press(e.code.slice(-1));
        return true;
      }
      if(e.code==='KeyE')return true;
      return false;
    },
    dispose(){cancel();el.remove();}
  };
}
