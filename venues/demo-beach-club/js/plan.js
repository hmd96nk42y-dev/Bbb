/* ================= the venue view: a flat plan, or the tables by section =================
   The build's venue view is the venue's own 3D room, which is a design job per venue. Here each table is drawn flat,
   from above, where the venue's profile puts it (x across, z down). A table says what it is by its own fill and glow
   and nothing else: open (white), not available (dark), your pick (green). Nothing is ever placed over a table.
   A table with no position yet is listed under its section instead; with no positions at all there is no plan. */
function fits(t,p){if(!p)return false;return p>=2&&p<=t.cap+EXTRA_MAX;}
/* DEMO: which tables are taken is simulated (js/demo.js), from the venue's own tables */
function isTaken(ev,t){return BUBL_DEMO.taken(V.slug,ev.id,t);}
function seeded(id){return !isTaken(S.ev,T(id));}
function tableOpen(t){if(S.boothId===t.id)return true;if(S.party&&!fits(t,S.party))return false;return seeded(t.id);}
function ready(){return !!(S.ev&&S.party);}
function openCount(){return TABLES.filter(tableOpen).length;}
function tableCls(t,ids){return S.boothId===t.id?'mine':(!S.boothId&&S.pick===t.id)?'pick':(tableOpen(t)&&(!ids||ids.has(t.id)))?'':'taken';}
function tableSay(t,c){return t.name+', '+(c==='mine'?'your table':c==='pick'?'your pick':c==='taken'?'not available':'open');}
function updateBkCtx(){
  const box=$('#bkCtx');box.classList.remove('is-pick');
  const pick=S.boothId||S.pick;
  if(pick){const t=T(pick);box.classList.remove('is-prompt');box.classList.add('is-pick');
    $('#bkMain').textContent=t.name+(S.boothId?(t.req?' is requested':' is yours'):'');
    $('#bkSub').textContent=t.req?`${t.label}, minimum on request`:`${t.label}, ${MONEY(S.boothId?S.bookMin:minFor(t,S.party))} minimum`;
    $('#bkOpenN').textContent=String(t.cap);$('#bkOpen').lastChild.textContent=' seats';}
  else if(ready()){box.classList.remove('is-prompt');
    $('#bkMain').textContent=`${S.ev.short}, party of ${S.party}`;
    $('#bkSub').textContent='Tap your table.';
    $('#bkOpenN').textContent=String(openCount());$('#bkOpen').lastChild.textContent=' open';}
  else{box.classList.add('is-prompt');
    $('#bkMain').textContent=`${S.ev.short}: find your table`;
    $('#bkSub').textContent=`Tap your table. Doors ${S.ev.doors}.`;
    $('#bkOpenN').textContent=String(openCount());$('#bkOpen').lastChild.textContent=' open';}
  refreshRoomStats();
}
/* DEMO figures: tables booked and guests at them on this night, from js/demo.js; the table held on this page counts */
function refreshRoomStats(){
  const w=$('#roomStats');w.hidden=!S.ev;if(w.hidden)return;
  const st=BUBL_DEMO.night(V.slug,S.ev.id,TABLES),mine=S.boothId&&seeded(S.boothId)?1:0;
  $('#rsTaken').textContent=Math.round((st.booked+mine)/TABLES.length*100)+'%';
  $('#rsFloor').textContent=(st.guests+(mine?S.party:0)).toLocaleString('en-US');w.classList.add('is-on');
}
let planBuilt=false;
function buildPlan(){
  const host=$('#roomCanvas'),list=$('#tableList');
  if(PLACED.length){
    const xs=PLACED.map(t=>t.x),zs=PLACED.map(t=>t.z);let near=Infinity;
    for(let i=0;i<PLACED.length;i++)for(let j=i+1;j<PLACED.length;j++){const d=Math.hypot(PLACED[i].x-PLACED[j].x,PLACED[i].z-PLACED[j].z);if(d>0&&d<near)near=d;}
    if(!isFinite(near))near=40;
    const s=near*.62,pad=near*.75,x0=Math.min(...xs)-pad,z0=Math.min(...zs)-pad,w=Math.max(...xs)-Math.min(...xs)+2*pad,h=Math.max(...zs)-Math.min(...zs)+2*pad,f=n=>(+n.toFixed(2));
    host.innerHTML=`<svg class="plan" viewBox="${f(x0)} ${f(z0)} ${f(w)} ${f(h)}" style="aspect-ratio:${f(w)}/${f(h)}" role="group" aria-label="Plan of the tables">`+PLACED.map(t=>{
      const rot=/^-?\d+(\.\d+)?$/.test(String(t.orient||''))?` transform="rotate(${+t.orient} ${f(t.x)} ${f(t.z)})"`:'';
      return `<g class="pt" data-id="${esc(t.id)}" role="button" tabindex="0"><rect class="hit" x="${f(t.x-near/2)}" y="${f(t.z-near/2)}" width="${f(near)}" height="${f(near)}"/><rect class="tb" x="${f(t.x-s/2)}" y="${f(t.z-s/2)}" width="${f(s)}" height="${f(s)}" rx="${f(s*.2)}"${rot}/><text x="${f(t.x)}" y="${f(t.z)}" font-size="${f(s*(t.id.length>3?.3:.38))}">${esc(t.id)}</text></g>`;}).join('')+'</svg>';
    host.classList.add('ready');
  }else{host.hidden=true;$('#roomLegend').hidden=true;}
  /* the tables with no place on a plan, by section, in the order the venue gave its sections */
  const rest=PLACED.length?UNPLACED:TABLES;list.hidden=!rest.length;
  const secs=V.sections.map(s=>[s.key,s.label]).concat(rest.some(t=>!V.sections.some(s=>s.key===t.section))?[[null,'Tables']]:[]);
  list.innerHTML=secs.map(([k,lab])=>{const ts=rest.filter(t=>k===null?!V.sections.some(s=>s.key===t.section):t.section===k);if(!ts.length)return '';
    return `<div class="sec-hd"><h2 class="sech">${esc(lab)}</h2><span data-open="${esc(String(k))}"></span></div><div class="bud-res">${ts.map(t=>`<button class="bud-chip" type="button" data-id="${esc(t.id)}"><i></i>${esc(t.name)}<span>${t.req?'On request':MONEY(t.min)}</span></button>`).join('')}</div>`;}).join('');
  const tap=e=>{const g=e.target.closest('[data-id]');if(g)onPick(g.dataset.id);};
  host.addEventListener('click',tap);list.addEventListener('click',tap);
  host.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(e);}});
  $('#roomNote').textContent=PLACED.length?'Tap your table.':'Tap a table to see its minimum and hold it.';
  planBuilt=true;
}
function renderRoom(){
  if(!planBuilt)buildPlan();
  const ids=typeof budgetIds==='function'&&budgetIds()?new Set(budgetIds()):null;
  $$('#roomCanvas .pt').forEach(g=>{const t=T(g.dataset.id),c=tableCls(t,ids);g.setAttribute('class','pt'+(c?' '+c:''));g.setAttribute('aria-label',tableSay(t,c));});
  $$('#tableList .bud-chip').forEach(b=>{const t=T(b.dataset.id),c=tableCls(t,ids);b.className='bud-chip'+(c==='taken'?' none':c?' hot':'');b.setAttribute('aria-label',tableSay(t,c));});
  $$('#tableList [data-open]').forEach(sp=>{const k=sp.dataset.open,n=(PLACED.length?UNPLACED:TABLES).filter(t=>String(t.section)===k||(k==='null'&&!V.sections.some(s=>s.key===t.section))).filter(tableOpen).length;sp.textContent=n+' open';});
  if(typeof renderBudget==='function')renderBudget();
  updateBkCtx();
}
