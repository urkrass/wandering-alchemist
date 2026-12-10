import test from 'node:test';
import assert from 'node:assert/strict';
import {freshLabLayout,changeLabLayout,inspectLab,labPath,approachFixture,isValidLabLayout,LAB_ENTRY} from './lab-layout.js';

function place(lab,kind,x,y,rotation=0){
  const result=changeLabLayout(lab,{op:'place',kind,x,y,rotation});
  assert.equal(result.ok,true,result.message);
  return result.layout;
}
test('a paid service bay and a nearby hood make a bench eligible; the original layout remains intact',()=>{
  const first=freshLabLayout();assert(isValidLabLayout(first));
  assert(!inspectLab(first).capabilities.includes('ventilation'));
  assert(!changeLabLayout(first,{op:'place',kind:'vent',x:4,y:1}).ok);
  const bay=changeLabLayout(first,{op:'place',kind:'foundation',x:5,y:1});
  assert.equal(bay.cost,4);const extraction=changeLabLayout(bay.layout,{op:'place',kind:'vent',x:5,y:1});
  assert.equal(extraction.cost,8);assert.deepEqual(inspectLab(extraction.layout).findings,[]);
  assert(isValidLabLayout(JSON.parse(JSON.stringify(extraction.layout))));
  assert(!first.floors.some(f=>f.x===5));assert(!bay.layout.objects.some(f=>f.kind==='vent'));
  const distant=place(extraction.layout,'bench',0,3);
  const bench=distant.objects.at(-1);assert(!inspectLab(distant,bench.id).capabilities.includes('ventilation'));
});
test('collisions, blocked emergency access, wall partitions and unconnected extensions are refused',()=>{
  let lab=freshLabLayout();
  for(const edit of [{op:'place',kind:'bench',x:3,y:1},{op:'place',kind:'bench',...LAB_ENTRY},
    {op:'place',kind:'wall',...LAB_ENTRY,rotation:2},{op:'place',kind:'foundation',x:6,y:4},
    {op:'place',kind:'shelf',x:6,y:5},{op:'place',kind:'shelf',x:'1',y:2},{op:'place',kind:'constructor',x:2,y:2}]){
    assert(!changeLabLayout(lab,edit).ok);
  }
  const porch=place(lab,'foundation',2,4);
  assert(!changeLabLayout(porch,{op:'place',kind:'wall',x:2,y:4,rotation:0}).ok);
  assert(!changeLabLayout(lab,{op:'place',kind:'wall',x:0,y:1,rotation:1}).ok);
  lab=place(lab,'door',0,1,1);assert(isValidLabLayout(lab));
  assert(approachFixture(lab,LAB_ENTRY,lab.objects[1]));
  assert.equal(labPath(lab,LAB_ENTRY,lab.objects[0]),null);
  assert.deepEqual(labPath(lab,LAB_ENTRY,LAB_ENTRY),[LAB_ENTRY]);
});
test('all deliberate edits conserve floor support and shared identities',()=>{
  const first=freshLabLayout();
  const land=changeLabLayout(first,{op:'expand'});assert.equal(land.cost,18);assert.equal(land.layout.width,9);
  const bay=place(land.layout,'foundation',5,1),wet=place(bay,'vent',5,1);
  assert(!changeLabLayout(wet,{op:'remove',id:bay.floors.at(-1).id}).ok);
  const more=place(wet,'foundation',5,2);
  const moved=changeLabLayout(more,{op:'move',id:wet.objects.at(-1).id,x:5,y:2,rotation:1});
  assert(moved.ok);assert.equal(moved.cost,0);assert.equal(moved.layout.objects.at(-1).id,wet.objects.at(-1).id);
  const removed=changeLabLayout(moved.layout,{op:'remove',id:wet.objects.at(-1).id});
  assert.equal(removed.cost,0);assert(!inspectLab(removed.layout).capabilities.includes('ventilation'));
  const roof=changeLabLayout(removed.layout,{op:'roof',kind:'clay'});assert.equal(roof.layout.roof,'clay');assert(isValidLabLayout(roof.layout));
});
test('corrupt imported plots cannot fabricate utilities or break ID generation',()=>{
  const value=place(freshLabLayout(),'foundation',5,1);
  for(const amend of [l=>l.width=65535,l=>l.objects[0].kind='ignition',l=>l.objects[0].x=.3,l=>l.floors=[],
    l=>l.edges.push({...l.edges[0],id:'other'}),l=>l.edges[0].rotation=7,l=>l.nextId=1,
    l=>l.objects[0].id=l.objects[1].id,l=>l.floors[0].kind='__proto__',l=>l.objects.push(null)]){
    const bad=structuredClone(value);amend(bad);assert.equal(isValidLabLayout(bad),false);
  }
  assert.equal(isValidLabLayout(null),false);
});
test('opening a doorway sustains walking access while separating the hood into a different service zone',()=>{
  let lab=place(freshLabLayout(),'foundation',5,1);
  lab=place(lab,'vent',5,1);
  lab=place(lab,'door',4,1,1);
  const separated=inspectLab(lab);
  assert(!separated.capabilities.includes('ventilation'));
  assert(separated.findings.some(s=>s.includes('doorway')));
  assert(approachFixture(lab,LAB_ENTRY,lab.objects.at(-1)));
  const isolated=separated.zones.find(z=>z.fixtures.includes(lab.objects.at(-1).id));
  assert.notEqual(isolated.id,separated.zoneId);
  const edge=lab.edges.at(-1);
  const reopened=changeLabLayout(lab,{op:'remove',id:edge.id});
  assert(inspectLab(reopened.layout).capabilities.includes('ventilation'));
});
test('storage and waste inspection resolves to physically placed and reachable fixtures',()=>{
  const base=freshLabLayout();
  assert(!inspectLab(base).capabilities.includes('storage'));
  const lab=place(base,'cabinet',4,3);
  const info=inspectLab(lab);
  assert(info.capabilities.includes('storage'));
  assert(info.services.some(s=>s.id==='residue-station'&&s.active));
  assert(info.services.some(s=>s.id===lab.objects.at(-1).id&&s.active));
  assert(!inspectLab(changeLabLayout(lab,{op:'remove',id:'residue-station'}).layout).capabilities.includes('waste'));
});

test('a replacement bench becomes the default; a stale named station cannot borrow its services',()=>{
  const lab=place(changeLabLayout(freshLabLayout(),{op:'remove',id:'field-bench'}).layout,'bench',2,2);
  assert(inspectLab(lab).capabilities.includes('bench'));
  assert.equal(inspectLab(lab,'field-bench').capabilities.length,0);
});
