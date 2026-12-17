// Run with node check.mjs. This check uses isolated demo sessions and never contacts a service.
import {strict as assert} from 'node:assert';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const files=['catalogue','studio','shop'].map(f=>readFileSync('dist/'+f+'.js','utf8'));
const nodes={};
const node=id=>nodes[id]??={classList:{toggle(){}},setAttribute(){},style:{},focus(){},value:''};
const env={document:{getElementById:node,addEventListener(){}},window:{addEventListener(){},scrollTo(){}},
  localStorage:{getItem(){return null},setItem(){}},location:{hash:''},setTimeout(){},clearTimeout(){},
  existsSync,assert,console};
const test=`
assert.equal(P.length,22);
assert.equal(marked(3780),5670);assert.equal(marked(234),351);assert.ok(postage([{sku:"WB-101-1",qty:2}]).includes("120.44"));assert.ok(postage([{sku:"WB-101-5",qty:1}]).includes("6.60"));assert.ok(!by("WB-105-3").base);
assert.equal(D.length,5);
assert.equal(new Set(P.map(p=>p.sku)).size,22);
assert.equal(P.filter(available).length,6);
assert.equal(P.reduce((n,p)=>n+p.panels.length,0),177);
assert.ok(!shop().includes('Meeting Eden'));
assert.ok(!studio().includes('Meeting Eden'));
assert.ok(!story().includes('Meeting Eden</a>'));
assert.equal(rewards().premium,false);
for (const p of P){
  for(const a of [...Object.values(p.images),...p.panels.map(t=>t.image)])assert.ok(existsSync('dist/'+a));
  sku=p.sku;
  if(p.drop>101)assert.ok(product().includes('Coming soon'));
}
location.hash='#preview';route();
assert.equal(P.filter(available).length,22);
assert.equal($('matches').textContent,'22 designs');
changeFilter('Cap');assert.equal($('matches').textContent,'3 designs');
changeFilter('Hoodie');assert.equal($('matches').textContent,'5 designs');
query='FOG NOSE HOODIE';filterProducts();assert.equal($('matches').textContent,'1 design');
for (const p of P){
  location.hash='#product/'+p.sku;route();
  assert.equal(sku,p.sku);
  assert.ok(product().includes(p.title));
  chooseSize(sizes(p).at(-1));
  side='back';bg='transparent';
  const content=product();
  assert.ok(content.includes('selected>'+size));
  assert.ok(content.includes(p.back_flag.includes('WRONG')?'Back view pending':p.images['back-transparent']));
  assert.ok(studio().includes(p.panels[0].image));
}
S=blankSession();sku=P[0].sku;
$('size').value='M';$('delivery').value='Express';add();qty(0,1);
assert.equal(totalOf(S.cart),113.4);
checkout();assert.equal(S.orders[0].member,false);assert.equal(S.orders[0].delivery,'Express');
assert.equal(rewards().owned.size,0);
returnOne(0,0);assert.equal(totalOf(S.orders[0].items),56.7);
vote(0);vote(1);assert.equal(S.poll.choice,pollOptions[1]);
assert.equal(S.poll.member,false);
S.member=true;
for(const d of D){
  setRelease(d);
  assert.equal(rewards().premium,d>101);
  assert.equal(rewards().badges[1][1],false);
  sku=P.find(p=>p.drop===d).sku;add();checkout();
  assert.equal(rewards().badges[0][1],true);
  assert.equal(rewards().badges[1][1],true);
  assert.equal(rewards().badges[2][1],d===105);
}
vote(2);assert.equal(rewards().badges.at(-1)[1],true);
S.privacy['New Supporter']=false;
assert.equal(member().includes('<span class="pill">New Supporter</span>'),false);
const backup=JSON.stringify(S);
returnOne(2,0);
assert.equal(rewards().premium,false);
assert.equal(rewards().badges[2][1],false);
assert.equal(rewards().badges[0][1],false);
assert.equal(rewards().badges[1][1],true);
S=readSession(JSON.parse(backup));assert.equal(rewards().premium,true);
assert.throws(()=>readSession({cart:[{sku:'missing',size:'S',qty:1}]}));
assert.equal(readSession({prod:{},orders:[],cart:[]}).release,101);
for(const f of Object.values(views))assert.equal(typeof f(),'string');
console.log('PASS: 22 designs, 173 garment crops, releases, product views, bag, member and guest checkout, returns, polls, badge privacy, Premium I, session restore and studio.');
`;
runInNewContext(files.join('\n')+'\n'+test,env);
