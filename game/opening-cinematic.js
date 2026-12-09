import './opening-cinematic.css';
import cues from './art/opening/cues.json';
import openingFilm from './art/opening/opening.webm?url';
import narrationSource from './art/opening/narration.ogg?url';
import introScore from './sound/atelier.ogg?url';
import landing from './art/opening/landing.webp';
import recipe from './art/opening/recipe.webp';
import mara from './art/opening/mara.webp';

const stills={landing,recipe,mara};
const limitVolume=value=>Math.min(1,Math.max(0,Number(value)||0));

export function playOpeningCinematic({mount=document.body,volume=.88,musicVolume=.48,signal}={}){
  if(signal?.aborted)return Promise.resolve();
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');
    dialog.className='opening-cinematic';
    dialog.setAttribute('aria-label','First Ferry opening cinematic');
    dialog.innerHTML=`
      <div class="opening-picture"><img alt=""><video muted playsinline aria-hidden="true"></video></div>
      <header class="opening-header"><span aria-hidden="true">First Ferry</span>
        <button type="button" class="opening-pause">Pause</button>
      </header>
      <footer class="opening-footer">
        <p class="opening-caption" aria-live="polite"></p>
        <button type="button" class="opening-skip">Skip opening</button>
      </footer>`;
    const image=dialog.querySelector('img');
    const film=dialog.querySelector('video');
    const caption=dialog.querySelector('.opening-caption');
    const pause=dialog.querySelector('.opening-pause');
    const skip=dialog.querySelector('.opening-skip');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const heard=[new Audio(narrationSource),new Audio(introScore)];
    heard[0].volume=limitVolume(volume)*.93;
    heard[1].volume=limitVolume(musicVolume)*.27;
    heard[0].dataset.track='narration';
    heard[1].dataset.track='score';
    dialog.append(...heard);
    const playingMedia=()=>reduced.matches?heard:[film,...heard];
    const originalFocus=document.activeElement;
    let closed=false, paused=false, time=0, previous=0, frame=0, currentShot=-1;

    function chooseShot(){
      const next=cues.shots.findLastIndex(shot=>shot.start<=time);
      if(next===currentShot)return;
      currentShot=next;
      const shot=cues.shots[currentShot];
      dialog.dataset.shot=shot.id;
      image.src=stills[shot.id];
      caption.textContent=shot.text;
    }

    function stop(){
      if(closed)return;
      closed=true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',onVisibility);
      signal?.removeEventListener('abort',stop);
      for(const media of [film,...heard]){
        media.pause();
        media.removeAttribute('src');
        media.load();
      }
      dialog.close();
      dialog.remove();
      if(originalFocus?.isConnected)originalFocus.focus({preventScroll:true});
      resolve();
    }

    function suspend(){
      cancelAnimationFrame(frame);
      previous=0;
      for(const media of [film,...heard])media.pause();
    }

    function resume(){
      if(closed||paused||document.hidden)return;
      for(const media of playingMedia()){
        if(media===film||media.volume>0){
          if(media.readyState&&Math.abs(media.currentTime-time)>.12)media.currentTime=time;
          media.play().catch(()=>{});
        }
      }
      frame=requestAnimationFrame(tick);
    }

    function tick(now){
      if(previous)time+=(now-previous)/1000;
      previous=now;
      if(time>=cues.duration){stop();return;}
      chooseShot();
      frame=requestAnimationFrame(tick);
    }

    function onVisibility(){
      if(document.hidden)suspend();
      else resume();
    }

    if(!reduced.matches){
      film.muted=true;
      film.addEventListener('playing',()=>{dialog.classList.add('opening-has-video');});
      film.addEventListener('waiting',()=>{dialog.classList.remove('opening-has-video');});
      for(const media of [film,...heard]){
        media.addEventListener('loadeddata',()=>{
          if(!closed&&Math.abs(media.currentTime-time)>.12)media.currentTime=time;
        },{once:true});
      }
      film.src=openingFilm;
    }
    for(const url of Object.values(stills))new Image().src=url;
    skip.addEventListener('click',stop);
    dialog.addEventListener('cancel',event=>{event.preventDefault();stop();});
    dialog.addEventListener('close',stop);
    pause.addEventListener('click',()=>{
      paused=!paused;
      pause.textContent=paused?'Resume':'Pause';
      if(paused)suspend();
      else resume();
    });
    chooseShot();
    mount.append(dialog);
    dialog.showModal();
    skip.focus({preventScroll:true});
    signal?.addEventListener('abort',stop,{once:true});
    document.addEventListener('visibilitychange',onVisibility);
    resume();
  });
}
