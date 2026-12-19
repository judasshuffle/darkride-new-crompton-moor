const assert=require('node:assert/strict'),Box=require('./dispatcher'),routes=require('./turnouts.json');
const box=new Box(routes);
for(let i=0;i<20;i++)box.register('train'+i,120);
box.register('long',310);
for(const r of routes){
 const a='train0',b='train1';
 assert.equal(r.turn,'right');
 box.choose('long','right');assert.equal(box.approach('long',r.id).reason,'too long');
 for(let n=0;n<50;n++){
  box.choose(a,'right');
  const move=box.approach(a,r.id);
  assert.equal(move.movement,'enter');
  assert.equal(box.choose(a,'auto'),false);
  assert.equal(box.park(a,move.token,1,true,15),false);
  assert.equal(box.park(a,move.token,0,false,15),false);
  assert.equal(box.park(a,move.token,0,true,5),false);
  for(let i=1;i<20;i++)assert.equal(box.approach('train'+i,r.id).signal,'stop');
  assert(box.park(a,move.token,0,true,15));
  box.choose(b,'right');assert.equal(box.approach(b,r.id).signal,'stop');
  box.choose(b,'left');const pass=box.approach(b,r.id);
  assert.equal(pass.movement,'through');assert.equal(box.status(b).choice,'left');
  assert.equal(box.reverseOut(a).signal,'stop');
  assert(!box.clearSection(b,move.token,true));assert(!box.clearSection(b,pass.token,false));
  assert(box.clearSection(b,pass.token,true));
  const out=box.reverseOut(a);assert.deepEqual(out.path,move.path.slice().reverse());
  assert.equal(box.approach(b,r.id).signal,'stop');
  assert(box.clearSection(a,out.token,true));assert.equal(box.status(a).choice,'auto');
 }
}
assert.equal(box.approach('train0','J99').signal,'stop');
const left=new Box([{...routes[0],turn:'left'}]);left.register('Mallard',120);left.choose('Mallard','left');
assert.equal(left.approach('Mallard','J04').movement,'enter');
console.log('100 siding cycles passed; 20 competing trains, occupied routes, stale events, clearance and reverse path checked');
