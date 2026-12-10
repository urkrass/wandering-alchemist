import test from 'node:test';
import assert from 'node:assert/strict';
import {pathTo} from '../game/navigation.js';
import {ALCHEMY_SITES} from '../shared/alchemy-sites.js';
import {canWalk} from '../shared/terrain.js';
import {spawn} from '../shared/chapter.js';

test('expedition and market routes stay clear at both client and authoritative movement intervals',()=>{
  const stops=[{...spawn,name:'Village entrance'},...Object.values(ALCHEMY_SITES)];
  for(const start of stops)for(const goal of stops){
    if(start===goal)continue;
    const route=pathTo(start.x,start.z,goal.x,goal.z);
    assert.ok(route.length,start.name+' to '+goal.name);
    assert.deepEqual(route.at(-1),{x:goal.x,z:goal.z},goal.name);
    for(const step of [.095,.22,.4,.48,.55]){
      let x=start.x,z=start.z;
      for(const corner of route){
        const sx=x,sz=z,n=Math.max(1,Math.ceil(Math.hypot(corner.x-x,corner.z-z)/step));
        for(let i=1;i<=n;i++){
          const xx=sx+(corner.x-sx)*i/n,zz=sz+(corner.z-sz)*i/n,m=Math.ceil(Math.hypot(xx-x,zz-z)/.18);
          for(let j=1;j<=m;j++){
            assert.ok(canWalk(x+(xx-x)*j/m,z+(zz-z)*j/m),start.name+' to '+goal.name+' clips scenery');
          }
          x=xx;z=zz;
        }
      }
    }
  }
});
