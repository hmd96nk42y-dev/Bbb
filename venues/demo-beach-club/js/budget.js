/* ================= Find your table: guests, then budget ================= */
/* the budgets offered are the venue's own minimums (up to five), never figures written into the page */
const BUD={on:false,search:false,val:0};
const BUD_STEPS=[...new Set(TABLES.filter(t=>!t.req).map(t=>t.min))].sort((a,b)=>a-b).slice(0,5);
const budLab=v=>MONEY(v).slice(CUR.length+1);
function budgetIds(){
  if(!BUD.on&&!BUD.search)return null;const p=S.party||0;
  return TABLES.filter(t=>{if(t.req)return false;if(BUD.on&&minFor(t,p)>BUD.val)return false;if(p&&!fits(t,p))return false;if(!S.boothId&&!seeded(t.id))return false;return true;}).map(t=>t.id);
}
function paintGuests(){const r=$('#budGuests');if(!r)return;if(!r.childElementCount){{const a0=ce('button','bgp bgp-any','Any');a0.type='button';a0.dataset.n=0;a0.addEventListener('click',()=>{S.party=null;if(S.pick&&!tableOpen(T(S.pick)))S.pick=null;renderRoom();});r.appendChild(a0);}for(let n=2;n<=MAX_PARTY;n++){const b=ce('button','bgp',n);b.type='button';b.dataset.n=n;
    b.addEventListener('click',()=>{S.party=S.party===n?null:n;if(S.pick&&!tableOpen(T(S.pick)))S.pick=null;renderRoom();});r.appendChild(b);}}
  $$('#budGuests .bgp').forEach(b=>b.classList.toggle('sel',(+b.dataset.n||null)===(S.party||null)));const v=$('#budGv');if(v){v.textContent=S.party?String(S.party):'Any';v.classList.toggle('off',!S.party);}}
function renderBudget(){paintGuests();
  const v=$('#budVal');if(v){v.textContent=BUD.on?budLab(BUD.val):'Any';v.classList.toggle('off',!BUD.on);}
  $$('#budPre button').forEach(b=>b.classList.toggle('on',b.classList.contains('bud-any')?!BUD.on:BUD.on&&+b.dataset.v===BUD.val));}
function budSearch(){BUD.search=true;renderRoom();const ids=budgetIds()||[];
  const a=$('#app'),rc=$('#roomCanvas').hidden?$('#tableList'):$('#roomCanvas');a.scrollTo({top:rc.offsetTop-150,behavior:'smooth'});
  toast(ids.length?`${ids.length} table${ids.length===1?'':'s'} open${S.party?` for ${S.party} guests`:''}${BUD.on?` within ${MONEY(BUD.val)}`:''}.`:'Nothing open for that. Try fewer guests or a higher budget.');}
$('#budGo').addEventListener('click',budSearch);
(function(){
  const pre=$('#budPre');pre.style.setProperty('--bn',String(BUD_STEPS.length+1));
  {const b=ce('button','bud-any','Any');b.type='button';b.addEventListener('click',()=>{BUD.on=false;renderRoom();});pre.appendChild(b);}
  BUD_STEPS.forEach(v=>{const b=ce('button','',budLab(v));b.type='button';b.dataset.v=v;b.addEventListener('click',()=>{if(BUD.on&&BUD.val===v){BUD.on=false;}else{BUD.on=true;BUD.val=v;}renderRoom();});pre.appendChild(b);});
  if(!BUD_STEPS.length)$('[data-dd="b"]').hidden=true;
})();
