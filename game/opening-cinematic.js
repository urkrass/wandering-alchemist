import './opening-cinematic.css';
import cues from './art/opening/cues.json';
import narrationSource from './art/opening/narration.ogg?url';
import introScore from './sound/atelier.ogg?url';

const limitVolume=value=>Math.min(1,Math.max(0,Number(value)||0));
const shotNames=['landing','recipe','mara'];

export function playOpeningCinematic({
  mount=document.body,volume=.88,musicVolume=.48,signal,onReady,onExit
}={}){
  if(signal?.aborted){
    onExit?.();
    return Promise.resolve();
  }
  return new Promise((resolve,reject)=>{
    const dialog=document.createElement('dialog');
    dialog.className='opening-cinematic';
    dialog.setAttribute('aria-label','First Ferry opening cinematic');
    dialog.innerHTML=`
      <div class="opening-picture"><canvas aria-hidden="true"></canvas></div>
      <div class="opening-loading" role="status">
        <span>Opening the story</span><progress aria-label="Preparing the opening scene"></progress>
      </div>
      <header class="opening-header"><span aria-hidden="true">First Ferry</span>
        <div class="opening-controls">
          <button type="button" class="opening-listen game-button game-button--secondary" hidden>Play narration</button>
          <button type="button" class="opening-pause game-button game-button--quiet" hidden>Pause</button>
        </div>
      </header>
      <footer class="opening-footer">
        <p class="opening-caption" aria-live="polite"></p>
        <button type="button" class="opening-skip game-button game-button--quiet">Skip opening</button>
      </footer>`;
    let canvas=dialog.querySelector('canvas');
    const caption=dialog.querySelector('.opening-caption');
    const pause=dialog.querySelector('.opening-pause');
    const listen=dialog.querySelector('.opening-listen');
    const skip=dialog.querySelector('.opening-skip');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const narration=new Audio(narrationSource),score=new Audio(introScore);
    const heard=[narration,score];
    narration.volume=limitVolume(volume)*.93;
    score.volume=limitVolume(musicVolume)*.27;
    narration.dataset.track='narration';
    score.dataset.track='score';
    for(const media of heard)media.preload='auto';
    dialog.append(...heard);

    const originalFocus=document.activeElement;
    const preparation=new AbortController();
    let scene,closed=false,paused=false,time=0,previous=null;
    let frame=0,currentShot=-1,lastPaint=-Infinity,reducedLast=reduced.matches;

    function showFrame(force=false){
      if(!scene)return;
      const shot=cues.shots.findLastIndex(cue=>cue.start<=time);
      if(shot!==currentShot){
        dialog.dataset.shot=cues.shots[shot].id;
        caption.textContent=cues.shots[shot].text;
        currentShot=shot;
        force=true;
      }
      const reducedNow=reduced.matches;
      const animate=!reducedNow&&time-lastPaint>=1/35;
      if(!force&&!animate&&reducedLast===reducedNow)return;
      const start=cues.shots[shot].start,end=cues.shots[shot+1]?.start??cues.duration;
      const progress=Math.min(1,Math.max(0,(time-start)/(end-start)));
      scene.render(shotNames.indexOf(cues.shots[shot].id),progress,time,reducedNow);
      lastPaint=time;
      reducedLast=reducedNow;
    }

    function pauseMedia(){
      cancelAnimationFrame(frame);
      previous=null;
      for(const media of heard)media.pause();
    }

    function close(){
      if(closed)return;
      closed=true;
      preparation.abort();
      pauseMedia();
      window.removeEventListener('resize',onResize);
      document.removeEventListener('visibilitychange',onVisibility);
      signal?.removeEventListener('abort',stop);
      for(const media of heard){
        media.removeAttribute('src');
        media.load();
      }
      scene?.dispose();
      onExit?.();
      dialog.close();
      dialog.remove();
      if(originalFocus?.isConnected)originalFocus.focus({preventScroll:true});
    }

    function stop(){
      close();
      resolve();
    }

    function startAudio(){
      for(const media of heard){
        if(media.volume<=0)continue;
        if(media.readyState&&Math.abs(media.currentTime-time)>.12)media.currentTime=time;
        media.play().then(()=>{
          if(media===narration)listen.hidden=true;
        },()=>{
          if(media===narration&&!closed&&!paused)listen.hidden=false;
        });
      }
    }

    function resume(){
      if(!scene||closed||paused||document.hidden)return;
      cancelAnimationFrame(frame);
      startAudio();
      frame=requestAnimationFrame(tick);
    }

    function tick(now){
      if(previous!==null)time+=(now-previous)/1000;
      previous=now;
      if(time>=cues.duration){stop();return;}
      showFrame();
      frame=requestAnimationFrame(tick);
    }

    function onVisibility(){
      if(document.hidden)pauseMedia();
      else resume();
    }

    function onResize(){
      showFrame(true);
    }

    async function prepare(){
      if(closed)return;
      try{
        let next;
        try{
          const {createOpeningScene}=await import('./opening-scene.js');
          if(closed)return;
          next=await createOpeningScene(canvas,preparation.signal);
          dialog.dataset.renderer='webgl';
        }catch(error){
          if(closed)return;
          const {createOpeningFallback}=await import('./opening-canvas-fallback.js');
          if(closed)return;
          const replacement=document.createElement('canvas');
          replacement.setAttribute('aria-hidden','true');
          canvas.replaceWith(replacement);
          canvas=replacement;
          next=createOpeningFallback(canvas);
          dialog.dataset.renderer='canvas';
        }
        if(closed){next.dispose();return;}
        scene=next;
        await scene.ready;
        if(closed)return;
        showFrame(true);
        dialog.classList.add('opening-ready');
        dialog.querySelector('.opening-loading').hidden=true;
        pause.hidden=false;
        onReady?.();
        resume();
      }catch(error){
        if(closed)return;
        close();
        reject(error);
      }
    }

    skip.addEventListener('click',stop);
    dialog.addEventListener('cancel',event=>{event.preventDefault();stop();});
    dialog.addEventListener('close',stop);
    pause.addEventListener('click',()=>{
      paused=!paused;
      pause.textContent=paused?'Resume':'Pause';
      if(paused)pauseMedia();
      else resume();
    });
    listen.addEventListener('click',startAudio);
    for(const media of heard){
      media.addEventListener('loadeddata',()=>{
        if(!closed&&Math.abs(media.currentTime-time)>.12)media.currentTime=time;
      },{once:true});
    }
    mount.append(dialog);
    dialog.showModal();
    skip.focus({preventScroll:true});
    signal?.addEventListener('abort',stop,{once:true});
    document.addEventListener('visibilitychange',onVisibility);
    window.addEventListener('resize',onResize);
    // Paint the dialog and its usable skip control before scene creation
    // allocates geometry and compiles shaders.
    requestAnimationFrame(()=>setTimeout(prepare,0));
  });
}
