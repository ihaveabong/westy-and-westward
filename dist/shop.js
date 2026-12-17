'use strict';
const D=[...new Set(P.map(p=>p.drop))], by=id=>P.find(p=>p.sku===id);
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(v);
const pollOptions=['Pastel minimal','Dark surreal','Bold all-over print'];
const givingOptions=['Good deed','Sponsor','Donor'];
const sizes=p=>p.type==='Sticker'?['3″ × 3″']:p.type==='Bucket hat'?['S/M','L/XL']:p.type==='Cap'?['One size']:['XS','S','M','L','XL','2XL','3XL'];
const titleOf=d=>P.find(p=>p.drop===d).collection;
const sessionKey='westy120';
function blankSession(){
  return {cart:[],orders:[],member:false,privacy:{},poll:{},release:101,review:false,prod:{},templates:[],imported:false,metrics:{},deeds:{}};
}
function readSession(a){
  const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  if(!rec(a))throw Error('Session must be an object');
  const v={...blankSession(),...a};
  const item=x=>rec(x)&&by(x.sku)?.base&&Number.isSafeInteger(x.qty)&&x.qty>0&&sizes(by(x.sku)).includes(x.size)
    &&(x.returned===undefined||Number.isInteger(x.returned)&&x.returned>=0&&x.returned<=x.qty);
  if(!D.includes(v.release)||!Array.isArray(v.cart)||!v.cart.every(item)||!Array.isArray(v.orders)||
     !v.orders.every(o=>rec(o)&&Array.isArray(o.items)&&o.items.every(item)&&typeof o.member==='boolean')||
     ![v.privacy,v.poll,v.prod,v.metrics,v.deeds].every(rec)||!Array.isArray(v.templates)||
     !v.templates.every(t=>rec(t)&&typeof t.title==='string'&&typeof t.id==='string')||
     !Object.entries(v.prod).every(([id,r])=>by(id)&&rec(r)&&rec(r.panels)&&Object.values(r.panels).every(rec))||
     !Object.values(v.metrics).every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid session');
  if(!pollOptions.includes(v.poll.choice))v.poll={};
  for(const key of ['review','member','imported'])v[key]=v[key]===true;
  return v;
}
let S,storage=true;
try{S=readSession(JSON.parse(localStorage.getItem(sessionKey)||'{}'))}catch{S=blankSession();storage=false}
let sku=P[0].sku,liveFiles={},side='front',bg='pastel',size='',query='',type='all',drop='all',page='home';
function save(){try{localStorage.setItem(sessionKey,JSON.stringify(S));storage=true}catch{storage=false}}
function toast(t){
  $('toast').textContent=t;$('toast').style.display='block';clearTimeout(window.tm);
  window.tm=setTimeout(()=>$('toast').style.display='none',3200);
}
function cartCount(){return S.cart.reduce((n,x)=>n+x.qty,0)}
function toggleMenu(open=!$('nav').classList.contains('opened')){
  $('nav').classList.toggle('opened',open);
  $('menu').setAttribute('aria-expanded',String(open));
  $('menu').textContent=open?'Close':'Menu';
}
function nav(){
  const tabs=[['shop','Shop'],['drops','Drops'],['lore','Lore'],['supporter','Supporter'],['studio','Printful studio'],['guide','Guide']];
  const current={home:'shop',preview:'shop',drop:'drops',product:'shop',giving:'guide'}[page]||page;
  $('nav').innerHTML=tabs.map(([id,label])=>`<a href="#${id}" ${id===current?'aria-current="page"':''}>${label}</a>`).join('');
  $('count').textContent=cartCount();
  $('bag').setAttribute('aria-label','Bag ('+cartCount()+')');
}
const available=p=>S.review||p.drop<=S.release;
const visibleDrops=()=>D.filter(d=>S.review||d<=S.release);
function go(hash){
  if(location.hash==='#'+hash)route();
  else location.hash=hash;
}
function route(){
  let [key,arg]=(location.hash.slice(1)||'home').split('/');
  toggleMenu(false);
  if(key==='cart')key='bag';
  if(key==='member')key='supporter';
  if(key==='story')key='lore';
  if(key==='help')key='guide';
  if(key==='preview'){S.review=true;save()}
  if(key==='drop'&&!D.includes(Number(arg)))key='drops';
  if(key==='product'&&!by(arg))key='shop';
  if(!Object.hasOwn(views,key))key='home';
  const nextDrop=key==='drop'?Number(arg):'all';
  if(['shop','drop','home','preview'].includes(key)){
    if(drop!==nextDrop||key==='home'||key==='preview'||(key==='shop'&&page!=='product')){query='';type='all'}
    drop=nextDrop;
  }
  if((key==='product'||key==='studio')&&by(arg)){
    sku=arg;side='front';bg='pastel';size=sizes(by(sku))[0];
    if(key==='product'&&available(by(sku))){S.metrics[sku]=(S.metrics[sku]||0)+1;save()}
  }
  page=key; render();window.scrollTo(0,0);$('app').focus({preventScroll:true});
}
function render(){
  nav();
  $('app').innerHTML=(!storage?'<div class="warning">Your browser could not load or save progress. Use Export review state in Printful studio before closing.</div>':'')+views[page]();
  if($('products'))filterProducts();
}
function setReview(show){
  S.review=show;save();
  if(!show&&(page==='preview'||page==='drop'&&drop>S.release))go('shop');
  else render();
}
function setRelease(value){
  if(!D.includes(+value))return;
  S.release=+value;save();
  if(page==='drop'&&!S.review&&drop>S.release)go('shop');else render();
}
function copyLink(hash){
  const url=new URL(location.href);url.hash=hash;url.search='';copyText(url.href);
}
function testControls(){
  return `<div class="testControls"><label><input type="checkbox" ${S.review?'checked':''} onchange="setReview(this.checked)"> Review unreleased drops</label>
  <label>Simulated release <select onchange="setRelease(this.value)">${D.map(d=>`<option ${S.release===d?'selected':''}>${d}</option>`).join('')}</select></label></div>`;
}
function hero(){
  const p=P.find(x=>x.drop===S.release);
  return `<section class="hero mood${S.release}">
    <div class="intro"><div class="eyebrow"><i></i> Westbound Circus &nbsp; / &nbsp; Drop ${S.release}</div>
    <h1>THE ROAD<br>OUT OF WEST<span>.</span></h1>
    <p>Five chapters. One red nose. Made to order, one piece at a time.</p>
    <div class="actions"><a class="button" href="#drop/${S.release}">Explore drop ${S.release}</a><a class="textlink" href="#lore">Westy’s story</a></div></div>
    <a class="feature" href="#product/${p.sku}" aria-label="View ${esc(p.title)}"><img class="featured" src="${p.images['front-transparent']}" fetchpriority="high" alt="${esc(p.title)}"><span>${esc(p.title)} &nbsp; / &nbsp; ${money(p.price)}</span></a>
    </section>`;
}
function gated(d=drop){
  return `<section class="section"><p class="eyebrow">Drop ${d}</p><h2>Coming soon</h2><p>This drop is hidden at the current simulated release. You can review the artwork in test mode.</p><div class="actions"><button onclick="setReview(true)">Review unreleased drops</button><a href="#shop">Shop current drops</a></div></section>`;
}
function shop(){
  const single=drop!=='all';
  if(single&&!visibleDrops().includes(drop))return gated();
  const headline=single?titleOf(drop):page==='preview'?'All 22 designs':page==='home'&&visibleDrops().length===1?'The Invitation':'All available drops';
  return `${page==='home'?hero():''}
  <section id="catalog">
    <div class="catalogHeading"><div><p class="eyebrow">${single?'Drop '+drop+' / '+(drop>S.release?'Preview':drop===S.release?'Current chapter':'Archive'):page==='home'&&visibleDrops().length===1?'Drop 101':'Westward Evolution'}</p>
    <h2>${headline}</h2></div>
    ${testControls()}</div>
    ${single?`<div class="chapterCopy"><p>${chapters[drop].lore}</p><button class="link" onclick="copyLink('drop/${drop}')">Copy drop link</button>
    ${drop>S.release?`<button onclick="setRelease(${drop})">Test release ${drop}</button>`:''}</div>`:''}
    ${visibleDrops().length>1?`<div class="dropnav"><a href="#shop" class="${!single?'active':''}">All drops</a>${visibleDrops().map(d=>`<a class="${d===drop?'active':''}" href="#drop/${d}">${d} · ${titleOf(d)}</a>`).join('')}</div>`:''}
    <div class="filters">
      <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/></svg>
      <input type="search" aria-label="Search products" placeholder="Search products" value="${esc(query)}" oninput="query=this.value;filterProducts()"></label>
      <select aria-label="Clothing type" onchange="changeFilter(this.value)"><option value="all">All products</option>${[...new Set(P.map(p=>p.type))].map(t=>`<option ${type===t?'selected':''}>${t}</option>`).join('')}</select>
      <span class="muted" id="matches" aria-live="polite"></span>
      <a class="textlink" href="${S.review?'#drops':'#preview'}">${S.review?'Explore the drops':'Preview all 22 designs'}</a>
    </div>
    <div class="grid" id="products"></div>
  </section>`;
}
function changeFilter(value){type=value;filterProducts()}
function chooseSize(value){size=value}
function filterProducts(){
  const rows=P.filter(p=>available(p)&&(drop==='all'||p.drop===drop)&&(type==='all'||p.type===type)
    &&[p.sku,p.title,p.type,p.collection,p.drop].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  $('matches').textContent=rows.length+(rows.length===1?' design':' designs');
  $('products').innerHTML=rows.map((p,i)=>`<a class="card" href="#product/${p.sku}" aria-label="View product, ${esc(p.title)}">
    <div class="cardPhoto"><img alt="${esc(p.title)}" src="${p.images['front-pastel']}" width="620" height="620" ${i>3?'loading="lazy"':''}><span class="tag">${p.drop>S.release?'Preview · ':''}${p.drop}</span></div>
    <div class="cardbody"><h3>${esc(p.title)}</h3><span class="price">${p.base?money(p.price):"Quote pending"}</span></div></a>`).join('')||
    '<div class="empty"><p>No designs match these filters.</p><button onclick="type=\'all\';query=\'\';render()">Clear filters</button></div>';
}
function drops(){
  const visible=visibleDrops();
  return `<div class="catalogHeading"><div><p class="eyebrow">Westward Evolution</p><h2>The drops</h2></div>${testControls()}</div>
    <div class="chapters">${visible.map(d=>`<a class="chapter mood${d}" href="#drop/${d}"><div><p class="eyebrow">Drop ${d} · ${d>S.release?'Preview':d===S.release?'Current chapter':'Archive'}</p><h2>${titleOf(d)}</h2><p>${chapters[d].line}</p><span class="textlink">View collection</span></div><img src="${P.find(x=>x.drop===d).images['front-transparent']}" alt=""></a>`).join('')}</div>
    ${visible.length<D.length?`<div class="section"><h3>Coming soon</h3><p>Later chapters stay hidden until release. Dates are still to be confirmed.</p><a href="#preview" class="button">Preview all 22 designs</a></div>`:''}`;
}

function product(){
  const p=by(sku);
  if(!available(p))return gated(p.drop);
  const back=side==='back',wrong=back&&p.back_flag.includes('WRONG'),ready=p.drop<=S.release;
  const image=wrong?`<div class="missing"><strong>Back view pending</strong><p>The saved reference shows a different garment. The original is flagged in Printful studio.</p><button class="secondary" onclick="side='front';render()">Show front</button></div>`:
    `<img class="productimage ${bg==='transparent'?'checker':''}" src="${p.images[side+'-'+bg]}" alt="${esc(p.title)} ${side}">`;
  return `<div class="crumb"><a href="#shop">Shop</a><span>/</span><a href="#drop/${p.drop}">${p.drop} · ${p.collection}</a></div>
  <div class="two product">
    <section>${image}<div class="actions">
    ${(p.type==='Sticker'?['front']:['front','back']).map(view=>`<button aria-pressed="${side===view}" class="${side===view?'':'secondary'}" onclick="side='${view}';render()">${view==='front'?'Front':'Back'}</button>`).join('')}
    <button class="secondary" ${wrong?'disabled':''} onclick="bg=bg==='pastel'?'transparent':'pastel';render()">${bg==='pastel'?'Transparent':'Pastel'} background</button></div>
    ${back&&p.back_flag&&!wrong?'<p class="warning">This back design is awaiting approval.</p>':''}</section>
    <section class="buy"><p class="eyebrow">${sku} &nbsp;·&nbsp; ${p.type}</p><h2>${esc(p.title)}</h2>
    <p class="stat">${p.base?money(p.price):"Quote pending"}</p><p>${esc(p.description)}</p>
    <p class="muted">${p.method} · ${esc(p.candidate)}<br>${p.base?`UK delivery estimate from ${money(p.post/100)} · ${money((p.retail+p.post)/100)} delivered for one.`:"Supplier and price pending."}</p><p class="muted">Design preview · Final availability depends on size and print approval.</p>
    <label class="field">Demo size<select id="size" onchange="chooseSize(this.value)">${sizes(p).map(s=>`<option ${s===size?'selected':''}>${s}</option>`).join('')}</select></label>
    ${!p.base?"<p>Awaiting a matching collared jacket.</p>":ready?`<button class="add" onclick="add()">Add to demo bag</button>`:`<p>Preview only. To test this item, advance the release on this device.</p><button class="add" onclick="setRelease(${p.drop})">Test release ${p.drop}</button>`}
    <div class="actions"><a href="#bag" id="viewBag" class="textlink">View bag (${cartCount()})</a><button class="link" onclick="copyLink('product/${sku}')">Copy product link</button></div>
    <p class="muted">Guest checkout. No payments or shipping.</p><a class="textlink" href="#studio/${sku}">Inspect production files</a></section>
  </div>`;
}
function add(){
  if(!by(sku).base||by(sku).drop>S.release)return;
  const sz=$('size').value;
  const item=S.cart.find(x=>x.sku===sku&&x.size===sz);
  if(item)item.qty++;else S.cart.push({sku,size:sz,qty:1});
  save();nav();$('viewBag').textContent='View bag ('+cartCount()+')';toast('Added to demo bag');
}
function qty(i,delta){
  S.cart[i].qty+=delta;S.cart=S.cart.filter(x=>x.qty>0);
  save();render();
}
const kept=x=>x.qty-(x.returned||0);
const totalOf=items=>items.reduce((n,x)=>n+by(x.sku).price*kept(x),0);
function toggleCredit(value){
  S.member=value;save();
  if($('checkoutButton'))$('checkoutButton').textContent=(S.member?'Supporter':'Guest')+' checkout · Simulate order';
}
function cart(){
  const need=Math.max(S.release,...S.cart.map(x=>by(x.sku).drop));
  return `<p class="eyebrow">Test checkout</p><h2>Your bag</h2>
  ${!S.cart.length?'<div class="section"><p>Your bag is empty.</p><a class="button" href="#shop">Browse the shop</a></div>':`<div class="shopping">
    <section>${S.cart.map((x,i)=>`<div class="bagrow"><a href="#product/${x.sku}"><img width="96" src="${by(x.sku).images['front-pastel']}" alt="${esc(by(x.sku).title)}"></a>
    <div><strong>${esc(by(x.sku).title)}</strong><br><small>${esc(x.size)} · ${money(by(x.sku).price)} each</small>
    <div class="stepper"><button class="secondary" aria-label="Remove one ${esc(by(x.sku).title)}" onclick="qty(${i},-1)">−</button>${x.qty}<button class="secondary" aria-label="Add one ${esc(by(x.sku).title)}" onclick="qty(${i},1)">+</button></div></div>
    <strong>${money(by(x.sku).price*x.qty)}</strong></div>`).join('')}</section>
    <section class="section"><p class="eyebrow">Subtotal</p><p class="stat">${money(totalOf(S.cart))}</p>
    <label class="field">UK delivery<select id="delivery"><option>Standard</option></select></label>
    <label class="check"><input id="credit" type="checkbox" ${S.member?'checked':''} onchange="toggleCredit(this.checked)"> Try supporter rewards on this device</label>
    <p class="muted">Estimated postage by parcel group. Final charges may vary. No payment or shipment.</p>${postage(S.cart)}<p></p>
    ${need>S.release?`<p class="warning">This bag includes a later chapter.</p><button onclick="setRelease(${need})">Test release ${need}</button>`:
    `<button class="add" id="checkoutButton" onclick="checkout()">${S.member?'Supporter':'Guest'} checkout · Simulate order</button>`}</section></div>`}
    <div class="actions"><a href="#shop" class="textlink">Continue shopping</a><a href="#supporter" class="textlink">Test orders and returns</a></div>`;
}
function checkout(){
  if(!S.cart.length||S.cart.some(x=>by(x.sku).drop>S.release))return;
  S.orders.push({delivery:$('delivery').value,id:'DEMO-'+Date.now(),items:S.cart.map(x=>({...x})),member:S.member});
  S.cart=[];save();go('receipt');toast('Demo order recorded on this device');
}
function receipt(){
  const o=S.orders.at(-1);
  if(!o)return cart();
  return `<section class="section receipt"><p class="eyebrow">${esc(o.id)}</p><h2>Demo order complete</h2>
    <p>You chose ${esc(o.delivery)} delivery. No payment was taken and nothing will ship.</p>
    ${o.items.map(x=>`<p>${x.qty} × ${by(x.sku).title} · ${esc(x.size)}${x.returned?' · '+x.returned+' returned':''}</p>`).join('')}
    <p class="stat">${money(totalOf(o.items))}</p>
    <p>${o.member?'Supporter progress updated.':'Checked out as a guest. Guest orders stay separate from supporter rewards.'}</p>
    <div class="actions"><a class="button" href="#supporter">Rewards and returns</a><a href="#shop" class="textlink">Continue shopping</a></div></section>`;
}
function returnOne(oi,ii){
  const x=S.orders[oi].items[ii];
  if(kept(x)<=0)return;
  x.returned=(x.returned||0)+1;save();render();toast('Demo return recorded. Totals and rewards updated.');
}
function historyList(){
  if(!S.orders.length)return '<p>No simulated purchases yet.</p>';
  return S.orders.map((o,oi)=>`<div class="order"><p class="muted">${esc(o.id)} · ${o.member?'Supporter':'Guest'} · ${esc(o.delivery)}</p>
    ${o.items.map((x,i)=>`<div class="returnline"><div>${by(x.sku).title} · ${esc(x.size)} <small>× ${x.qty}${x.returned?' · '+x.returned+' returned':''}</small></div>
    ${kept(x)?`<button class="secondary" onclick="returnOne(${oi},${i})">Simulate return${kept(x)>1?' of one':''}</button>`:'Returned'}</div>`).join('')}
    <strong>${money(totalOf(o.items))} after returns</strong></div>`).reverse().join('');
}

function rewards(){
  const owned=new Set(S.orders.filter(o=>o.member).flatMap(o=>o.items.filter(x=>kept(x)>0).map(x=>by(x.sku).drop)));
  const released=D.filter(d=>d<=S.release),prior=released.slice(0,-1),hasAll=list=>list.length>0&&list.every(d=>owned.has(d));
  const badges=[
    ['Day 1 Supporter',hasAll(released),'Every released drop since 101.'],
    ['New Supporter',owned.has(S.release),'An item from the current drop.'],
    ['Long Term Supporter',released.length>=5&&hasAll(released.slice(-5)),'All five of the latest drops.'],
    ...givingOptions.map(t=>[t,S.deeds[t]===true,'Simulated recognition.']),
    ['Poll participant',Boolean(S.poll.choice&&S.poll.member),'A supporter vote.']
  ];
  return {badges,owned,prior,released,premium:S.member&&hasAll(prior),
    dormant:owned.size>0&&released.length>=10&&!released.slice(-10).some(d=>owned.has(d))};
}
function patch(i){
  return `<svg class="patch" aria-hidden="true" viewBox="0 0 64 72"><path fill="currentColor" d="M4 6Q32 -3 60 6V42Q60 57 32 70Q4 57 4 42Z"/><path d="M8 9Q32 2 56 9V41Q56 55 32 65Q8 55 8 41Z" fill="none" stroke="#ecdcc0" stroke-width="1.5" stroke-dasharray="2 2"/>
  <circle cx="32" cy="21" r="7" fill="#e74549" stroke="#efb799"/>${Array.from({length:[3,1,2,1,2,3,1][i]},(_,k)=>`<path d="M15 ${30+k*8}l17 9 17-9v5l-17 9-17-9Z" fill="#f4e6c8"/>`).join('')}</svg>`;
}
function vote(i){
  S.poll={choice:pollOptions[i],member:S.member,drop:S.release};
  save();render();toast('One vote saved on this device');
}
function member(){
  const {badges,owned,prior,premium,released}=rewards();
  const displayed=badges.filter(([n,ok])=>ok&&S.privacy[n]!==false);
  return `<div class="catalogHeading"><div><p class="eyebrow">Supporters club</p><h2>Earn your colours</h2></div>${testControls()}</div>
  <div class="section">
    <label class="check"><input type="checkbox" ${S.member?'checked':''} onchange="S.member=this.checked;save();render()"> Try supporter rewards on this device</label>
    <p class="muted">Optional test membership. Only items kept from supporter orders count. No email or account needed.</p>
    <p>Supported drops &nbsp; <strong>${released.filter(d=>owned.has(d)).join(', ')||'None yet'}</strong></p>
    <div class="badges">${badges.map(([n,ok,desc],i)=>i>2&&!ok?'':`<div class="badgebox ${ok?'earned':''}">${patch(i)}<div><strong>${n}</strong><p class="muted">${desc}</p><b>${ok?'Unlocked':'Locked'}</b>
      ${ok?`<label><input type="checkbox" ${S.privacy[n]!==false?'checked':''} onchange="S.privacy['${n}']=this.checked;save();render()"> Public display</label>`:''}</div></div>`).join('')}</div>
    <details><summary>Preview my public badges</summary><p>${S.member&&displayed.length?displayed.map(([n])=>`<span class="pill">${n}</span>`).join(' '):'No visible badges.'}</p><small>This preview is private to this browser. It never shows your vote, purchase history or donation amounts.</small></details>
  </div>
  <div class="two">
  <section class="section"><h3>Premium I</h3>
    <p>${premium?'Unlocked for drop '+S.release+'.':prior.length?'Locked. Keep one item from every previous drop as a supporter.':'Premium starts with the second drop. Keep an item from 101 as a supporter, then test release 102.'}</p>
    ${prior.length?`<div class="progress">${prior.map(d=>`<a href="#drop/${d}" class="pill ${owned.has(d)?'complete':''}">${d} · ${owned.has(d)?'Supported':'View drop'}</a>`).join(' ')}</div>`:''}
    <small>Premium II and III are still being planned.</small></section>
  <section class="section"><h3>Next collection poll</h3><p>Which direction should the next drop take?</p>
    <div class="actions">${pollOptions.map((t,i)=>`<button class="${S.poll.choice===t?'':'secondary'}" aria-pressed="${S.poll.choice===t}" onclick="vote(${i})">${t}</button>`).join('')}</div>
    <small>${S.poll.choice?'Your '+(S.poll.member?'supporter':'guest')+' vote is '+esc(S.poll.choice)+'. Choose again to change it.':'Vote as a guest or a supporter.'} One local vote. Nothing is sent.</small></section>
  </div>
  <section class="section"><h3>Test orders and returns (${S.orders.length})</h3>${historyList()}</section>
  <p><a href="#giving">Giving back and recognition badges</a></p>`;
}
function giving(){
  return `<div class="reading"><p class="eyebrow">The plan</p><h2>Giving back</h2><p>We plan to give 25% of profits to charity and reinvest the remaining 75%. This test shop collects no donations and generates no profit.</p>
  <section class="section"><h3>Try recognition badges</h3><p>Simulate a good deed, sponsorship or donation to test badge visibility. These examples have no monetary value.</p>
  ${S.member?givingOptions.map(t=>`<label class="check"><input type="checkbox" ${S.deeds[t]?'checked':''} onchange="S.deeds['${t}']=this.checked;save()"> ${t}</label>`).join(''):'<p>Switch on supporter rewards to try the badges.</p>'}
  <div class="actions"><a href="#supporter" class="button">Supporter settings</a></div></section></div>`;
}
function report(){
  const {dormant}=rewards();
  const items=S.orders.flatMap(o=>o.items);
  const rows=P.filter(available).map(p=>{
    const lines=items.filter(x=>x.sku===p.sku);
    return [p.sku,p.title,money(p.price),S.metrics[p.sku]||0,lines.reduce((n,x)=>n+x.qty,0),lines.reduce((n,x)=>n+(x.returned||0),0),money(totalOf(lines))];
  });
  return `<details class="section"><summary>Local test results</summary><p>Only this browser’s activity appears here. Sales and returns are simulated.</p>
  <div class="scroll"><table><thead><tr>${['SKU','Design','Price','Views','Ordered','Returned','Net sales'].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p>${S.orders.length} demo orders · ${money(totalOf(items))} after returns · ${S.poll.choice?'1 vote':'0 votes'}</p>
  <p class="muted">Export review state includes private test activity, poll choices and studio notes. Keep your file private.</p>
  ${dormant?'<p>Internal review only. Ten releases without a qualifying purchase. No contact will be sent.</p>':''}</details>`;
}
function pickStudio(id){
  if(!by(id)||!available(by(id)))return;
  sku=id;history.replaceState(null,'','#studio/'+id);render();$('workspace').scrollIntoView({block:'start'});
}
function story(){
  return `<section class="story"><article><p class="eyebrow">Westbound Circus / The original story</p>${crossroads}</article>
    <div class="compass"><img src="art/compass.svg" alt="Westy’s red nose at the centre of a brass compass"></div></section>
    <article class="reading"><p class="eyebrow">Westward Evolution</p><h2>The compass</h2>
    <p>We all carry a compass in our subconscious. When you lose yourself, you drift West. When you choose to heal, you go East.</p>
    <p>Westy is a mysterious magician who appears at crossroads. His scares and tricks turn travellers away from the West. Every plan you put off adds a brick to the Wall of Laughter.</p>
    <h3>Leave the loop. Break the wall.</h3>
    <p>Travel. Network. Love. Live. Meeting Eden is the reward.</p>
    ${visibleDrops().map(d=>`<section class="storyline"><h3><a href="#drop/${d}">${d} · ${titleOf(d)}</a></h3><p>${chapters[d].lore}</p></section>`).join('')}
    <a class="button" href="#drops">Explore the drops</a></article>`;
}
function help(){
  return `<div class="reading"><p class="eyebrow">Westy &amp; Westward / v1.2.0</p><h2>Field guide</h2>
    <h3>How do I test all five drops?</h3>
    <p>Start at 101 or choose a simulated release to try a later chapter. Older drops stay in the archive. Review unreleased drops to see later designs without unlocking checkout for them.</p>
    ${testControls()}
    <div class="actions"><a class="button" href="#preview">Preview all 22 designs</a><button class="secondary" onclick="copyLink('preview')">Copy preview link</button></div>
    <h3>Can I place an order?</h3><p>Every order and return is a simulation. No account, email, address or payment is required. Nothing ships.</p>
    <h3>How do I try the rewards?</h3><p>Turn on supporter rewards before a test order. Try a new simulated release and check your badge progress. A return will update your eligibility.</p>
    <p><a href="#supporter">Supporter badges, polls and returns</a></p>
    <h3>Where does my progress go?</h3><p>Orders, votes, badge settings and studio edits stay in this browser. No profile or vote is published. You can export and import your progress in <a href="#studio">Printful studio</a>. Use test data only.</p>
    <h3>Where can I read more?</h3><p><a href="#lore">Westy’s story and the compass</a> &nbsp;·&nbsp; <a href="#giving">Giving back</a></p></div>`;
}
const views={home:shop,shop,drop:shop,preview:shop,drops,product,bag:cart,receipt,supporter:member,giving,studio,lore:story,guide:help};
window.addEventListener('hashchange',route);
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link&&link.hash===location.hash&&!e.defaultPrevented){e.preventDefault();route()}
});
route();
