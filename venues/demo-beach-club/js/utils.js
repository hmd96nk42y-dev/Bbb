/* ================= utils ================= */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const ce=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const DOWS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MONS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDK(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function dOf(k){return new Date(k+'T12:00:00')}
const NAME_BLOCKED='Please enter your full name exactly as it appears on your ID.';
/* a first look on the phone, as in the build */
function nameCheck(n){n=String(n||'').normalize('NFKC').trim().replace(/\s+/g,' ');const k=n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  if(!/\p{L}/u.test(n))return 'blocked';if(/[\p{N}]/u.test(n)||/[^\p{L}\p{M}\s'\-.·,()]/u.test(n))return 'blocked';
  const L=[...k.replace(/[^\p{L}]/gu,'')];if(L.length<2||L.every(c=>c===L[0])||/(.)\1{3,}/u.test(k))return 'blocked';
  if(/^(test|testing|guest|none|null|na|n a|xxx+|asdf\w*|qwer\w*|john doe|jane doe|mickey mouse|donald duck|elon musk|santa claus|batman|spider ?man|no name|anonymous|unknown)$/.test(k))return 'blocked';
  return 'ok';}
const emailOk=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e||'').trim());
/* every amount is whole minor units of the venue's own currency, written out exactly (engine/money.js) */
const MONEY=n=>BUBL.money.fmt(n,CUR);
function toast(m){const t=ce('div','toast');t.textContent=m;$('#toastHost').appendChild(t);setTimeout(()=>t.remove(),3000)}
function flash(){const f=$('#flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function updatePause(){}   /* the build pauses its 3D room under a sheet; there is no 3D room here */
