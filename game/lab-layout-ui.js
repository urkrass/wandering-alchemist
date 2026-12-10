import './lab-layout.css';
import {LAB_ENTRY,LAB_PIECES,labPieceAt,labPath,approachFixture,changeLabLayout,inspectLab} from '../shared/lab-layout.js';
import {createLabScene} from './lab-layout-scene.js';

const plans=['select','foundation','wall','door','window','path'];
const furnish=['select','vent','bench','sink','safety','waste','cabinet','balance','garden','glasshouse','shelf'];
const title=kind=> LAB_PIECES[kind]?.name || ({timber:'Timber floor',select:'Select',land:'Open ground'})[kind] || 'Parcel';
const price=n=>n+' '+(n===1?'coin':'coins');
const coord=(x,y)=>String.fromCharCode(65+x)+(y+1);

export function createLabLayoutView({host,getState,dispatch,onExperiment,appearance}){
  const root=document.createElement('div');root.className='lab-layout';
  root.innerHTML=`<div class="lab-layout-top"><div class="lab-mode-switch" role="group" aria-label="Workshop view">
    <button type="button" data-lab-mode="plan">Ground plan</button><button type="button" data-lab-mode="interior">Furnish</button><button type="button" data-lab-mode="walk">Visit</button>
    </div><div class="lab-camera-controls"><button type="button" data-lab-camera="rotate" aria-label="Rotate view" title="Rotate view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7a8 8 0 1 0 1 7m0-11v5h-5"/></svg></button><button type="button" data-lab-camera="out" aria-label="Zoom out">−</button><button type="button" data-lab-camera="in" aria-label="Zoom in">+</button><button type="button" data-lab-camera="center" aria-label="Center the plot" title="Center the plot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4"/><circle cx="12" cy="12" r="2.5"/></svg></button></div></div>
    <div class="lab-scene-mount"><div class="lab-cell-plane" role="group" aria-label="Workshop grid"></div><div class="lab-service-pins" aria-hidden="true"></div></div>
    <div class="lab-tools"></div>
    <div class="lab-action-strip"><div><strong class="lab-selected-name"></strong><p class="lab-placement-note" role="status"></p></div><div class="lab-action-buttons"></div></div>`;
  host.append(root);
  const mount=root.querySelector('.lab-scene-mount'),plane=root.querySelector('.lab-cell-plane'),tools=root.querySelector('.lab-tools');
  const strip=root.querySelector('.lab-action-buttons'),selectedName=root.querySelector('.lab-selected-name'),hint=root.querySelector('.lab-placement-note');
  const subscribers=new AbortController(),signal=subscribers.signal;
  let mode='plan',tool='foundation',rotation=0,selected=null,selectedLayer='',moving=null,lab=null,fingerprint='',lastRevision=-1;
  let board='',project=null,scene=null,readyStation=null,walkGoal=null,feedback='',pending=false,disposed=false,showRoof=false;
  const pins=mount.querySelector('.lab-service-pins');
  let serviceView=false,serviceStation='field-bench',serviceReport=null;
  let absoluteEdit=null,focusCell={...LAB_ENTRY},drag=null,suppressClick=false;
  const cells=new Map();
  const listen=(el,event,cb,opts={})=>el.addEventListener(event,cb,{...opts,signal});
  function button(parent,label,attr,value,action,disabled=false){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute(attr,value);b.disabled=disabled;if(action)b.addEventListener('click',action);parent.append(b);return b;
  }
  function projectCells(fn){
    project=fn;
    for(const p of pins.children){
      const at=fn(Number(p.dataset.x),Number(p.dataset.y),.35);
      p.style.left=at.x+'px';p.style.top=at.y+'px';
    }
    for(const b of cells.values()){
      const x=Number(b.dataset.x),y=Number(b.dataset.y),c=fn(x-.5,y-.5,.14),r=fn(x+.5,y-.5,.14),f=fn(x-.5,y+.5,.14);
      b.style.transform='matrix('+[r.x-c.x,r.y-c.y,f.x-c.x,f.y-c.y,c.x,c.y].map(n=>n.toFixed(3)).join(',')+')';
    }
  }
  function rebuildCells(){
    const keys=lab.width+','+lab.height;
    if(board===keys)return;
    board=keys;plane.replaceChildren();cells.clear();
    for(let y=0;y<lab.height;y++)for(let x=0;x<lab.width;x++){
      const b=document.createElement('button'),key=x+','+y;
      b.type='button';b.dataset.labCell=key;b.dataset.x=x;b.dataset.y=y;b.tabIndex=(x===focusCell.x&&y===focusCell.y)?0:-1;
      cells.set(key,b);plane.append(b);
    }
    if(project)projectCells(project);
  }
  function tile(x,y){
    const floor=lab.floors.find(t=>t.x===x&&t.y===y);
    const furniture=labPieceAt(lab,x,y),edge=lab.edges.find(t=>t.x===x&&t.y===y&&t.rotation===rotation);
    return {floor,furniture,edge};
  }
  function currentPiece(){
    if(!selected)return null;
    const v=tile(selected.x,selected.y);
    if(mode==='interior'||mode==='walk')return v.furniture||v.floor||null;
    return v[selectedLayer]||v.furniture||v.edge||v.floor||null;
  }
  function gridState(){
    serviceReport=serviceView?inspectLab(lab,serviceStation):null;
    const zone=serviceReport?.zones.find(z=>z.id===serviceReport.zoneId);
    const markers={bench:'B',vent:'V',waste:'W',safety:'E',cabinet:'S',sink:'D',balance:'M'};
    pins.replaceChildren();
    if(serviceView)for(const f of serviceReport.services.filter(v=>markers[v.kind])){
      const p=document.createElement('i');p.dataset.x=f.x;p.dataset.y=f.y;p.dataset.active=f.active;
      p.textContent=markers[f.kind];pins.append(p);
    }
    if(project&&serviceView)projectCells(project);
    const furnishing=!serviceView&&mode==='interior'&&tool==='vent';
    const suggest=!serviceView&&mode==='plan'&&tool==='foundation'&&!lab.floors.some(t=>t.kind==='foundation');
    for(const b of cells.values()){
      const x=Number(b.dataset.x),y=Number(b.dataset.y),v=tile(x,y);
      b.setAttribute('aria-label',coord(x,y)+' · '+title((v.furniture||v.floor)?.kind||'land'));
      b.dataset.floor=v.floor?.kind||'none';
      b.dataset.zone=String(Boolean(zone?.cells.some(c=>c.x===x&&c.y===y)));
      b.dataset.service=String(serviceView&&Boolean(serviceReport.services.find(f=>f.x===x&&f.y===y&&!f.active)));
      b.dataset.selected=String(selected?.x===x&&selected?.y===y);
      b.dataset.suggest=String((suggest&&x===5&&y===1)||(furnishing&&v.floor?.kind==='foundation'&&!v.furniture));
      b.tabIndex=x===focusCell.x&&y===focusCell.y?0:-1;
    }
    const chosen=selected&&cells.get(selected.x+','+selected.y);
    const edit=chosen&&proposal(),validity=edit?changeLabLayout(lab,edit):null;
    const piece=edit?.op==='move'?{...edit,kind:moving.kind}:edit?.op==='place'?edit:null;
    if(chosen)chosen.dataset.valid=String(validity?.ok!==false);
    scene?.setPreview(piece,validity?.ok!==false);
  }
  function proposal(){
    if(serviceView)return null;
    if(absoluteEdit)return absoluteEdit;
    if(!selected)return null;
    if(moving)return {op:'move',id:moving.id,...selected,rotation};
    if(tool==='select'||mode==='walk')return null;
    return {op:'place',kind:tool,...selected,rotation};
  }
  function chooseTool(next){
    serviceView=false;tool=next;moving=null;absoluteEdit=null;selected=null;selectedLayer='';rotation=0;feedback='';readyStation=null;drawControls();
  }
  function renderTools(){
    tools.replaceChildren();
    if(mode==='walk'){tools.hidden=true;return;}
    tools.hidden=false;
    const list=mode==='plan'?plans:furnish;
    const label=document.createElement('label');label.className='lab-catalog-label';label.textContent=mode==='plan'?'Structure':'Workshop fittings';tools.append(label);
    const select=document.createElement('select');select.className='lab-catalog-picker';select.setAttribute('aria-label',label.textContent);label.append(select);
    for(const kind of list){
      const item=document.createElement('option');item.value=kind;item.textContent=title(kind)+(LAB_PIECES[kind]?' · '+price(LAB_PIECES[kind].cost):'');select.append(item);
    }
    select.value=tool;select.addEventListener('change',()=>chooseTool(select.value));
    const row=document.createElement('div');row.className='lab-shortcuts';tools.append(row);
    for(const kind of mode==='plan'?['foundation','wall','door']:['vent','bench','cabinet']){
      const b=button(row,title(kind),'data-lab-tool',kind,()=>chooseTool(kind));
      b.setAttribute('aria-pressed',String(kind===tool));
    }
    const services=button(tools,'Services','data-lab-services','',()=>{
      serviceView=!serviceView;absoluteEdit=null;moving=null;selected=null;feedback='';drawControls();
    });
    services.className='lab-services-toggle';services.setAttribute('aria-pressed',String(serviceView));
    if(mode==='plan'){
      const more=document.createElement('details');more.className='lab-land-options';
      const toggle=document.createElement('summary');toggle.textContent='Property';more.append(toggle);
      const menu=document.createElement('div');more.append(menu);
      button(menu,'Buy adjoining land · 18','data-lab-expand','',()=>{absoluteEdit={op:'expand'};feedback='';more.open=false;drawControls();});
      for(const kind of ['clay','slate','copper'].filter(v=>v!==lab.roof)){
        button(menu,kind[0].toUpperCase()+kind.slice(1)+' roof · 5','data-lab-roof',kind,()=>{absoluteEdit={op:'roof',kind};feedback='';drawControls();});
      }
      button(menu,showRoof?'Cut away roof':'View roof','data-lab-cover','',()=>{showRoof=!showRoof;scene.setRoof(showRoof);renderTools();});
      tools.append(more);
    }
  }
  function decorateModes(){
    for(const b of root.querySelectorAll('[data-lab-mode]'))b.setAttribute('aria-pressed',String(b.dataset.labMode===mode));
    root.dataset.mode=mode;
  }
  function inspectionButton(station){
    const state=getState(),passed=state.inspection!=null&&state.inspection===state.layoutRevision;
    button(strip,passed?'Inspection passed':'Inspect workshop','data-lab-inspect',station,async()=>{
      if(pending)return;pending=true;controlText();
      try{
        const result=await dispatch({type:'inspect',station});
        if(!disposed)feedback=result?.message||result?.reason||(result?.ok?'Inspection passed.':'Inspection could not be recorded.');
      }catch{feedback='Inspection could not be recorded. Try again.';}
      finally{if(!disposed){pending=false;update();drawControls();}}
    },passed||pending);
  }
  function controlText(){
    strip.replaceChildren();
    const action=proposal(),piece=currentPiece(),state=getState();
    let name='',message='';
    if(serviceView){
      const zone=serviceReport.zones.find(z=>z.id===serviceReport.zoneId);
      const f=selected&&serviceReport.services.find(s=>s.x===selected.x&&s.y===selected.y);
      name=f?title(f.kind):zone?.label||'Workshop services';
      if(f?.reason)message=f.reason;
      else if(f&&f.kind!=='bench')message=title(f.kind)+' is reachable. '+LAB_PIECES[f.kind].detail;
      else {
        const cap=serviceReport.capabilities;
        message=(cap.includes('ventilation')?'V · Hood connected. ':'V · Hood needed. ')+
          (cap.includes('waste')?'W · Waste reachable. ':'W · Waste needed. ')+
          (cap.includes('eyewash')?'E · Eyewash reachable. ':'E · Eyewash needed. ')+
          (cap.includes('storage')?'S · Cabinet reachable.':'S · No reagent cabinet.');
      }
      inspectionButton(serviceStation);
      button(strip,'Close services','data-lab-services-close','',()=>{serviceView=false;selected=null;drawControls();});
    }else if(mode==='walk'){
      const fixture=readyStation&&lab.objects.find(t=>t.id===readyStation);
      if(fixture){
        name=title(fixture.kind);
        if(fixture.kind==='bench'){
          message='The work surface is ready for your apparatus.';
          inspectionButton(fixture.id);
          button(strip,'Design an experiment','data-lab-go',fixture.id,()=>onExperiment?.(fixture.id));
        }else message=LAB_PIECES[fixture.kind].detail;
      } else {
        name=walkGoal?'Walking to '+title(walkGoal.kind).toLowerCase():'Inside the workshop';
        message=walkGoal?'Following the open aisle.':'Touch a floor to walk. Select the work table to use it.';
      }
    }else if(action){
      const verdict=changeLabLayout(lab,action),cost=verdict.cost??LAB_PIECES[action.kind]?.cost??0;
      const allowed=verdict.ok&&(state.coins??0)>=cost;
      name=action.op==='expand'?'Adjoining land':action.op==='roof'?'Roof covering':action.op==='remove'?'Remove '+title(piece?.kind).toLowerCase():title(action.kind||moving?.kind);
      message=!verdict.ok?verdict.message:!allowed?'This change costs '+price(cost)+'.':action.op==='expand'?'Extend the parcel to '+verdict.layout.width+' × '+verdict.layout.height+' cells.':
        action.op==='roof'?'Replace the workshop roofing with '+action.kind+'.':(selected?coord(selected.x,selected.y)+' · ':'')+(cost?price(cost):'No charge');
      if(action.op==='place'&&['edge','furniture'].includes(LAB_PIECES[action.kind].layer)||action.op==='move'){
        button(strip,'Turn','data-lab-turn','',()=>{rotation=(rotation+1)%4;feedback='';drawControls();});
      }
      button(strip,'Cancel','data-lab-cancel','',()=>{absoluteEdit=null;moving=null;selected=null;feedback='';drawControls();});
      button(strip,action.op==='remove'?'Remove':action.op==='expand'?'Buy land':action.op==='move'?'Move here':action.op==='roof'?'Replace roof':'Place','data-lab-commit','',commit,!allowed||pending);
    }else if(moving){
      name='Move '+title(moving.kind).toLowerCase();message='Choose a new floor cell.';
      button(strip,'Cancel','data-lab-cancel','',()=>{moving=null;drawControls();});
    }else if(tool==='select'&&piece){
      name=title(piece.kind);message=LAB_PIECES[piece.kind]?.detail||'Existing floor in the workshop.';
      if(mode==='plan'){
        const at=tile(selected.x,selected.y),sel=document.createElement('select');sel.setAttribute('aria-label','Selected layer');
        for(const [k,v] of Object.entries(at)){if(!v)continue;let op=document.createElement('option');op.value=k;op.textContent=title(v.kind);if(v.id===piece.id)op.selected=true;sel.append(op);}
        sel.addEventListener('change',()=>{selectedLayer=sel.value;controlText();});strip.append(sel);
        button(strip,'Next edge','data-lab-turn','',()=>{rotation=(rotation+1)%4;selectedLayer='edge';drawControls();});
      }
      if(LAB_PIECES[piece.kind]?.layer==='furniture')button(strip,'Relocate','data-lab-move','',()=>{moving=piece;rotation=piece.rotation;selected=null;feedback='';drawControls();});
      button(strip,'Remove…','data-lab-remove','',()=>{absoluteEdit={op:'remove',id:piece.id};feedback='';drawControls();});
    }else{
      name=tool==='select'?'Select a workshop piece':title(tool);
      message=tool==='select'?'Choose an occupied cell to inspect, move or remove a piece.':LAB_PIECES[tool].detail;
      if(tool==='foundation'&&!lab.floors.some(t=>t.kind==='foundation'))message='Choose the outlined plot east of the work table, or another adjoining square.';
      if(tool==='vent'&&lab.floors.some(t=>t.kind==='foundation'))message='Choose new stone flooring close to a work table.';
    }
    selectedName.textContent=name;hint.textContent=feedback||message;
  }
  function drawControls(){decorateModes();renderTools();gridState();controlText();}
  function selectCell(x,y){
    const old=cells.get(focusCell.x+','+focusCell.y);if(old)old.tabIndex=-1;
    focusCell={x,y};cells.get(x+','+y).tabIndex=0;
    selected={x,y};selectedLayer='';feedback='';absoluteEdit=null;
    if(serviceView){
      const fixture=labPieceAt(lab,x,y);
      if(fixture?.kind==='bench')serviceStation=fixture.id;
    }else if(mode==='walk'){
      readyStation=null;walkGoal=null;const fixture=labPieceAt(lab,x,y),from=scene.current();
      const route=fixture?approachFixture(lab,from,fixture):labPath(lab,from,selected);
      if(route){walkGoal=fixture||null;scene.walk(route,fixture?.id);}
      else feedback='There is no open route to that space.';
    }
    gridState();controlText();
  }
  async function commit(){
    const edit=proposal();if(!edit||pending)return;
    if(!changeLabLayout(lab,edit).ok)return;
    pending=true;controlText();
    try{
      const response=await dispatch({type:'layout',edit,revision:getState().revision});
      if(disposed)return;
      if(response?.ok===false){feedback=response.reason||response.message||'The layout changed. Select the piece again.';}
      else{
        feedback=response?.message||'Workshop updated.';selected=null;absoluteEdit=null;moving=null;
        if(edit.op==='roof'){showRoof=true;scene.setRoof(true);}
        if(edit.op==='place'&&edit.kind==='foundation')feedback='Stone bay laid. In Furnish, place an extraction hood on the new stone.';
        if(edit.op==='place'&&edit.kind==='vent')feedback='Hood installed. Visit the work table to check your experimental setup.';
      }
    }catch{feedback='The workshop could not save this change. Try again.';}
    finally{if(!disposed){pending=false;update();drawControls();}}
  }
  function setMode(m){
    if(!['plan','interior','walk'].includes(m))return;
    mode=m;serviceView=false;tool=m==='plan'?'foundation':m==='interior'?'vent':'select';selected=null;absoluteEdit=null;moving=null;readyStation=null;walkGoal=null;feedback='';
    scene.setMode(m);drawControls();
  }
  function update(){
    if(disposed)return;
    const state=getState();
    if(!state?.lab)return;
    if(state.revision===lastRevision&&lab===state.lab)return;
    const stamp=JSON.stringify(state.lab);lastRevision=state.revision;
    if(stamp!==fingerprint){
      lab=state.lab;fingerprint=stamp;
      if(!lab.objects.some(f=>f.kind==='bench'&&f.id===serviceStation))serviceStation=lab.objects.find(f=>f.kind==='bench')?.id||'field-bench';
      rebuildCells();scene.setLab(lab);
      if(mode==='walk'){scene.resetWalk();walkGoal=null;readyStation=null;}
    }
    drawControls();
  }
  scene=createLabScene({host:mount,appearance,onProject:projectCells,onArrive:id=>{readyStation=id||null;walkGoal=null;controlText();}});
  for(const b of root.querySelectorAll('[data-lab-mode]'))listen(b,'click',()=>setMode(b.dataset.labMode));
  for(const b of root.querySelectorAll('[data-lab-camera]'))listen(b,'click',()=>{
    const op=b.dataset.labCamera;
    if(op==='rotate')scene.rotate(1);else if(op==='center')scene.center();else scene.zoom(op==='in'?1.18:1/1.18);
  });
  listen(mount,'wheel',e=>{e.preventDefault();scene.zoom(e.deltaY<0?1.1:1/1.1);},{passive:false});
  listen(mount,'pointerdown',e=>{drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId};suppressClick=false;});
  listen(mount,'pointermove',e=>{
    if(!drag||e.pointerId!==drag.id||!e.buttons)return;
    if(!suppressClick&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<8)return;
    mount.setPointerCapture(e.pointerId);suppressClick=true;scene.pan(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  });
  listen(mount,'pointerup',()=>{drag=null;});listen(mount,'pointercancel',()=>{drag=null;});
  listen(mount,'click',e=>{
    if(suppressClick){suppressClick=false;return;}
    const b=e.target.closest('[data-lab-cell]');
    const pick3D=e.detail>0&&(mode==='walk'||tool==='select'||serviceView);
    const fixture=pick3D&&scene.fixtureUnder(e.clientX,e.clientY);
    if(fixture)selectCell(fixture.x,fixture.y);
    else if(b)selectCell(Number(b.dataset.x),Number(b.dataset.y));
  });
  listen(root,'keydown',e=>{
    if(e.target.closest('select,input,summary') || (mode!=='walk'&&!plane.contains(e.target)))return;
    if(mode==='walk'&&e.key.toLowerCase()==='e'){
      const station=lab.objects.find(f=>f.kind==='bench'&&approachFixture(lab,scene.current(),f)?.length===1);
      if(station){e.preventDefault();e.stopPropagation();onExperiment?.(station.id);}
      return;
    }
    const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
    const key=Object.hasOwn(keys,e.key)&&keys[e.key];if(!key)return;
    e.preventDefault();e.stopPropagation();
    const at=mode==='walk'?scene.current():focusCell;
    const [dx,dy]=scene.gridStep(...key);
    const x=at.x+dx,y=at.y+dy,next=cells.get(x+','+y);
    if(!next)return;
    if(mode==='walk'){selectCell(x,y);next.focus({preventScroll:true});}
    else{cells.get(focusCell.x+','+focusCell.y).tabIndex=-1;focusCell={x,y};next.tabIndex=0;next.focus({preventScroll:true});}
  });
  update();
  return {update,dispose(){disposed=true;subscribers.abort();scene.dispose();root.remove();}};
}
