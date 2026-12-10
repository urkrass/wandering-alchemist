// Integer cells are shared by the planner, room navigation and the room authority.
// Floor, edge and furniture layers may coincide. Rotations count clockwise quarter turns.
const tileKey = (x, y) => x + ',' + y;
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const LAB_ENTRY = Object.freeze({x: 2, y: 3});
export const LAB_MAX_SIZE = Object.freeze({width: 11, height: 8});

export const LAB_PIECES = Object.freeze({
  foundation: {name: 'Stone foundation', cost: 4, layer: 'floor', detail: 'Join a stone bay to the workshop. It can carry an extraction hood.'},
  wall: {name: 'Plaster wall', cost: 3, layer: 'edge', detail: 'Divide the workroom. Keep a route to each fixture.'},
  door: {name: 'Oak doorway', cost: 3, layer: 'edge', detail: 'Make a walkable opening through a wall.'},
  window: {name: 'Leaded window', cost: 4, layer: 'edge', detail: 'A glazed opening in an enclosing wall.'},
  path: {name: 'Garden path', cost: 2, layer: 'floor', detail: 'Link outdoor sites using setts from the village quarry.'},
  bench: {name: 'Work table', cost: 10, layer: 'furniture', caps: ['bench'], detail: 'Select this surface during a visit to design an experiment.'},
  vent: {name: 'Extraction hood', cost: 8, layer: 'furniture', caps: ['ventilation'], detail: 'Install on new stone flooring within two open steps of a work table.'},
  sink: {name: 'Wash sink', cost: 7, layer: 'furniture', caps: ['water','drainage'], detail: 'Supplies water and drainage to the laboratory.'},
  safety: {name: 'Eyewash', cost: 6, layer: 'furniture', caps: ['eyewash'], detail: 'An accessible emergency wash station.'},
  waste: {name: 'Waste station', cost: 5, layer: 'furniture', caps: ['waste'], detail: 'Receives separated residue from a virtual run.'},
  cabinet: {name: 'Reagent cabinet', cost: 8, layer: 'furniture', caps: ['storage'], detail: 'Stores characterized reagents separately from waste.'},
  balance: {name: 'Balance desk', cost: 9, layer: 'furniture', caps: ['measurement'], detail: 'A two-pan balance permanently mounted on its own oak desk.'},
  garden: {name: 'Herb bed', cost: 5, layer: 'furniture', caps: ['botanical'], detail: 'An outdoor raised bed for botanical work.'},
  glasshouse: {name: 'Cold frame', cost: 10, layer: 'furniture', caps: ['botanical','shelter'], detail: 'Shelters botanical samples beside a garden path.'},
  shelf: {name: 'Book press', cost: 6, layer: 'furniture', caps: ['library'], detail: 'A reading shelf for the workshop collection.'},
});
const ownedKind = kind => typeof kind === 'string' && Object.hasOwn(LAB_PIECES, kind);
const isCoord = (lab, x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < lab.width && y < lab.height;
const cell = (lab, x, y) => lab.floors.find(t => t.x === x && t.y === y);
export const labPieceAt = (lab, x, y) => lab.objects.find(t => t.x === x && t.y === y);
function wallAt(lab, x, y, rotation) {
  const [dx,dy] = directions[rotation];
  return lab.edges.find(t => (t.x === x && t.y === y && t.rotation === rotation) ||
    (t.x === x + dx && t.y === y + dy && t.rotation === (rotation + 2) % 4));
}
function connectedCells(lab, x, y, openOnly) {
  return directions.flatMap(([dx,dy],r) => {
    const nx=x+dx, ny=y+dy;
    if (!cell(lab,nx,ny) || (openOnly && labPieceAt(lab,nx,ny))) return [];
    const edge=wallAt(lab,x,y,r);
    return (edge && edge.kind!=='door') ? [] : [{x:nx,y:ny}];
  });
}
export function labPath(lab, from, to) {
  if (!from || !to || !cell(lab,from.x,from.y) || labPieceAt(lab,from.x,from.y) || !cell(lab,to.x,to.y) || labPieceAt(lab,to.x,to.y)) return null;
  const queue=[from], seen=new Map([[tileKey(from.x,from.y),null]]);
  for (let i=0;i<queue.length;i++) {
    const at=queue[i];
    if (at.x===to.x && at.y===to.y) {
      const path=[];
      for(let step=at;step;step=seen.get(tileKey(step.x,step.y))) path.push({x:step.x,y:step.y});
      return path.reverse();
    }
    for (const next of connectedCells(lab,at.x,at.y,true)) {
      const key=tileKey(next.x,next.y);
      if (!seen.has(key)) {seen.set(key,at);queue.push(next);}
    }
  }
  return null;
}
export function approachFixture(lab, from, obj) {
  const paths = connectedCells(lab,obj.x,obj.y,true).map(t => labPath(lab,from,t)).filter(Boolean);
  return paths.sort((a,b)=>a.length-b.length)[0] || null;
}
export function freshLabLayout() {
  const floors=[],edges=[];
  for(let y=0;y<4;y++) for(let x=0;x<5;x++) floors.push({id:'floor-'+x+'-'+y,x,y,kind:'timber'});
  for(let x=0;x<5;x++) edges.push({id:'rear-'+x,x,y:0,kind:x===1||x===3?'window':'wall',rotation:0});
  for(let y=0;y<3;y++) edges.push({id:'gable-'+y,x:0,y,kind:y===1?'window':'wall',rotation:3});
  edges.push({id:'front-door',...LAB_ENTRY,kind:'door',rotation:2});
  return {version:1, width:7,height:5,nextId:1, roof:'slate', floors,edges,objects:[
    {id:'field-bench',kind:'bench',x:3,y:1,rotation:0}, {id:'washbasin',kind:'sink',x:0,y:0,rotation:0},
    {id:'emergency-wash',kind:'safety',x:0,y:2,rotation:1}, {id:'residue-station',kind:'waste',x:1,y:0,rotation:0},
  ]};
}
// Station utilities are computed from physical access. The hood serves only nearby tables;
// walls in the aisle can interrupt its connection. Portable glassware is handled by stock.
// The same door can be walked through while still separating two service zones.
// Fixtures count as physical floor for this room flood even where an actor cannot stand.
export function labZones(lab) {
  const member=new Map(),zones=[];
  for(const start of lab.floors){
    const startKey=tileKey(start.x,start.y);if(member.has(startKey))continue;
    const outdoor=start.kind==='path',cells=[{x:start.x,y:start.y}];
    const zone={id:'zone-'+startKey,label:'Workroom',outdoor,cells,fixtures:[]};
    member.set(startKey,zone);zones.push(zone);
    for(let i=0;i<cells.length;i++){
      const {x,y}=cells[i];
      for(let r=0;r<directions.length;r++){
        const [dx,dy]=directions[r],nx=x+dx,ny=y+dy,key=tileKey(nx,ny);
        if(member.has(key)||wallAt(lab,x,y,r))continue;
        const n=cell(lab,nx,ny);if(!n||(n.kind==='path')!==outdoor)continue;
        member.set(key,zone);cells.push({x:nx,y:ny});
      }
    }
  }
  for(const fixture of lab.objects)member.get(tileKey(fixture.x,fixture.y))?.fixtures.push(fixture.id);
  for(const z of zones){
    const kinds=new Set(lab.objects.filter(f=>z.fixtures.includes(f.id)).map(f=>f.kind));
    z.label=z.outdoor?(kinds.has('glasshouse')?'Propagation house':kinds.has('garden')?'Botanical garden':'Garden walk'):
      kinds.has('bench')&&kinds.has('vent')?'Organic workroom':kinds.has('balance')?'Analytical room':
      kinds.has('bench')?'Field workroom':kinds.has('cabinet')?'Reagent store':kinds.has('shelf')?'Reading room':
      kinds.has('sink')?'Washroom':kinds.has('waste')?'Waste collection':'Workroom';
  }
  return zones;
}
export function inspectLab(lab, stationId) {
  const capabilities=[],findings=[],stations=lab.objects.filter(p=>p.kind==='bench');
  const station=stationId==null?(stations.find(p=>p.id==='field-bench')||stations[0]):stations.find(p=>p.id===stationId);
  const zones=labZones(lab),zone=zones.find(z=>z.fixtures.includes(station?.id)),services=[];
  const reachable=reachableCells(lab,[LAB_ENTRY]);
  const accessibleSides=fixture=>connectedCells(lab,fixture.x,fixture.y,true).filter(p=>reachable.has(tileKey(p.x,p.y)));
  if(!station||!accessibleSides(station).length)return {stations,capabilities,findings:['Choose a reachable work table.'],zones,zoneId:null,services};
  const nearby=reachableCells(lab,accessibleSides(station),1);
  for(const fixture of lab.objects) {
    const approaches=accessibleSides(fixture),sameRoom=zone?.fixtures.includes(fixture.id);
    let reason='';
    if(!approaches.length)reason='No clear aisle to the entrance.';
    else if(fixture.kind==='vent'){
      if(!sameRoom)reason='A wall or doorway separates this hood from the selected work table.';
      else if(!approaches.some(a=>nearby.has(tileKey(a.x,a.y))))reason='This hood is too far from the selected work table.';
    }
    services.push({id:fixture.id,kind:fixture.kind,x:fixture.x,y:fixture.y,active:!reason,reason});
    if(reason)continue;
    for(const c of LAB_PIECES[fixture.kind].caps||[]) if(!capabilities.includes(c))capabilities.push(c);
  }
  if(!capabilities.includes('ventilation'))findings.push(services.find(s=>s.kind==='vent')?.reason || 'Add a stone bay beside the work table and install an extraction hood there.');
  if(!capabilities.includes('eyewash'))findings.push('Provide an accessible eyewash.');
  if(!capabilities.includes('waste'))findings.push('Provide an accessible waste station.');
  return {stations,capabilities,findings,zones,zoneId:zone?.id||null,services};
}
function reachableCells(lab,seeds,limit=Infinity) {
  const queue=seeds.map(p=>({...p,d:0})), seen=new Set(seeds.map(p=>tileKey(p.x,p.y)));
  for(let i=0;i<queue.length;i++){
    const p=queue[i];if(p.d>=limit)continue;
    for(const n of connectedCells(lab,p.x,p.y,true)){
      const key=tileKey(n.x,n.y);
      if(!seen.has(key)){seen.add(key);queue.push({...n,d:p.d+1});}
    }
  }
  return seen;
}
function checkAccess(lab) {
  const seen=reachableCells(lab,[LAB_ENTRY]);
  for(const f of lab.floors) if(!labPieceAt(lab,f.x,f.y) && !seen.has(tileKey(f.x,f.y))) return 'Keep every floor space linked to the entrance. Add a doorway or an aisle.';
  for(const obj of lab.objects) if(!connectedCells(lab,obj.x,obj.y,true).some(p=>seen.has(tileKey(p.x,p.y)))) return 'Leave a reachable side at the '+LAB_PIECES[obj.kind].name.toLowerCase()+'.';
  return '';
}
const reject=message=>({ok:false,message,reason:message});
function doesFit(lab,obj) {
  const f=cell(lab,obj.x,obj.y);
  if(!f) return 'Place a foundation or garden path here first.';
  if(obj.x===LAB_ENTRY.x && obj.y===LAB_ENTRY.y) return 'Keep the workshop entrance clear.';
  if(labPieceAt(lab,obj.x,obj.y)) return 'Another fixture already occupies this space.';
  if(obj.kind==='vent' && f.kind!=='foundation') return 'The extraction hood needs a stone foundation. Add a bay beside the work table.';
  if(['garden','glasshouse'].includes(obj.kind)) return f.kind==='path'?'':'Place this garden fixture on an outdoor path.';
  if(f.kind==='path') return 'Indoor equipment needs a workshop floor.';
  return '';
}
export function changeLabLayout(layout, edit) {
  if(!edit || typeof edit!=='object') return reject('Choose a construction action.');
  const lab={...layout,floors:[...layout.floors],edges:[...layout.edges],objects:[...layout.objects]};
  let cost=0, message='';
  if(edit.op==='expand'){
    if(lab.width>=LAB_MAX_SIZE.width && lab.height>=LAB_MAX_SIZE.height) return reject('All adjoining land belongs to the workshop.');
    lab.width=Math.min(LAB_MAX_SIZE.width,lab.width+2);lab.height=Math.min(LAB_MAX_SIZE.height,lab.height+1);
    return {ok:true,layout:lab,cost:18,message:'The adjoining ground is yours.'};
  }
  if(edit.op==='roof'){
    if(!['slate','clay','copper'].includes(edit.kind)||edit.kind===lab.roof) return reject('Choose a different roof covering.');
    lab.roof=edit.kind;
    return {ok:true,layout:lab,cost:5,message:'Roof covering changed.'};
  }
  if(edit.op==='remove'){
    const group=['objects','edges','floors'].find(k=>lab[k].some(v=>v.id===edit.id));
    if(!group) return reject('Select a piece to remove.');
    const item=lab[group].find(v=>v.id===edit.id);
    if(group==='floors'){
      if(item.x===LAB_ENTRY.x&&item.y===LAB_ENTRY.y) return reject('The entrance floor must stay in place.');
      if(labPieceAt(lab,item.x,item.y)||lab.edges.some(e=>e.x===item.x&&e.y===item.y)) return reject('Remove the fixtures and walls on this floor first.');
    }
    lab[group]=lab[group].filter(v=>v.id!==edit.id);message='Piece removed.';
  } else if(edit.op==='move'||edit.op==='place'){
    const {x,y}=edit,rotation=edit.rotation??0;
    if(!isCoord(lab,x,y)||!Number.isInteger(rotation)||rotation<0||rotation>3) return reject('Choose a cell inside your land and a quarter-turn orientation.');
    let kind=edit.kind,id;
    if(edit.op==='move'){
      const old=lab.objects.find(v=>v.id===edit.id);
      if(!old) return reject('Select a piece of furniture to move.');
      id=old.id;kind=old.kind;lab.objects=lab.objects.filter(v=>v.id!==id);
    } else {
      if(!ownedKind(kind)) return reject('Choose a listed construction piece.');
      cost=LAB_PIECES[kind].cost;id='piece-'+lab.nextId++;
    }
    const definition=LAB_PIECES[kind],item={id,kind,x,y,rotation};
    if(definition.layer==='floor'){
      if(cell(lab,x,y)) return reject('This cell already has flooring.');
      if(!directions.some(([dx,dy])=>cell(lab,x+dx,y+dy))) return reject('Join this floor to the existing workshop or path.');
      lab.floors.push(item);
    } else if(definition.layer==='edge'){
      if(!cell(lab,x,y)) return reject('Walls and openings need a floor beneath them.');
      const mainDoor=x===LAB_ENTRY.x&&((y===LAB_ENTRY.y&&rotation===2)||(y===LAB_ENTRY.y+1&&rotation===0));
      if(mainDoor&&kind!=='door')return reject('Keep the main entrance open.');
      const old=wallAt(lab,x,y,rotation);
      if(old?.kind===kind) return reject('There is already a '+definition.name.toLowerCase()+' on this edge.');
      if(old) lab.edges=lab.edges.filter(v=>v.id!==old.id);
      lab.edges.push(item);
    } else {
      const error=doesFit(lab,item);if(error)return reject(error);
      lab.objects.push(item);
    }
    message=definition.name+(edit.op==='move'?' moved.':' placed.');
  } else return reject('Unknown construction action.');
  const issue=checkAccess(lab);
  return issue?reject(issue):{ok:true,layout:lab,cost,message};
}

// Never merge imported layout fields into a live game before validating the complete model.
export function isValidLabLayout(lab) {
  if(!lab || lab.version!==1 || !Number.isInteger(lab.width) || !Number.isInteger(lab.height) ||
    lab.width<7 || lab.height<5 || lab.width>LAB_MAX_SIZE.width || lab.height>LAB_MAX_SIZE.height ||
    !Number.isSafeInteger(lab.nextId) || lab.nextId<1 || lab.nextId>100000000 ||
    !['slate','clay','copper'].includes(lab.roof)) return false;
  const ids=new Set(),occupied={floor:new Set(),edge:new Set(),furniture:new Set()};
  for(const [group,layer,max] of [['floors','floor',88],['edges','edge',196],['objects','furniture',87]]) {
    if(!Array.isArray(lab[group])||lab[group].length>max)return false;
    for(const p of lab[group]){
      if(!p||!isCoord(lab,p.x,p.y)||typeof p.id!=='string'||!(/^[a-z0-9-]{1,40}$/).test(p.id)||ids.has(p.id))return false;
      if(p.kind!=='timber' && (!ownedKind(p.kind)||LAB_PIECES[p.kind].layer!==layer))return false;
      if(p.kind==='timber' && layer!=='floor')return false;
      if(p.rotation!==undefined&&(!Number.isInteger(p.rotation)||p.rotation<0||p.rotation>3))return false;
      if(layer!=='floor'&&p.rotation===undefined)return false;
      if(p.id.startsWith('piece-') && !(/^piece-[1-9][0-9]*$/).test(p.id))return false;
      if(p.id.startsWith('piece-') && Number(p.id.slice(6))>=lab.nextId)return false;
      let key=tileKey(p.x,p.y);
      if(layer==='edge'){
        const [dx,dy]=directions[p.rotation];
        key=[key,tileKey(p.x+dx,p.y+dy)].sort().join('/');
      }
      if(occupied[layer].has(key))return false;
      occupied[layer].add(key);ids.add(p.id);
    }
  }
  if(!cell(lab,LAB_ENTRY.x,LAB_ENTRY.y) || labPieceAt(lab,LAB_ENTRY.x,LAB_ENTRY.y))return false;
  const doorway=wallAt(lab,LAB_ENTRY.x,LAB_ENTRY.y,2);
  if(doorway && doorway.kind!=='door')return false;
  if(lab.edges.some(e=>!cell(lab,e.x,e.y)))return false;
  for(const obj of lab.objects)if(doesFit({...lab,objects:lab.objects.filter(t=>t!==obj)},obj))return false;
  return !checkAccess(lab);
}
