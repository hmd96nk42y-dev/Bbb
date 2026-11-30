/* ================= the night card ================= */
/* The build draws each night its own artwork. A venue's artwork is a design job: here the card keeps the build's
   frame, veil and type, with the venue's colour behind it and no picture. */
function heroCd(ev){try{const t=new Date();t.setHours(12,0,0,0);const n=Math.round((dOf(ev.k)-t)/864e5);return n===0?' · Today':n===1?' · Tomorrow':(n>1&&n<=60)?' · In '+n+' days':'';}catch(_){return '';}}
function fmtLong(k){const d=dOf(k);return `${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()]} ${d.getDate()} ${['January','February','March','April','May','June','July','August','September','October','November','December'][d.getMonth()]}`;}
function renderHero(){
  const ev=S.ev,h=$('#evHero');if(!ev||!h)return;
  const d=dOf(ev.k);
  h.classList.remove('swap');void h.offsetWidth;
  h.innerHTML=`<div class="eh-art plain"></div><div class="eh-veil"></div><div class="eh-in"><span class="eh-k">${DOWS[d.getDay()]} ${d.getDate()} ${MONS[d.getMonth()]} · Doors ${esc(ev.doors)}${heroCd(ev)}</span><h2 class="eh-t">${esc(ev.head)}</h2>${ev.tag?`<p class="eh-s">${esc(ev.tag)}</p>`:''}${ev.lineup.length>1?`<p class="eh-l">${esc(ev.lineup.map(x=>x[0]).join(' · '))}</p>`:''}</div>`;
  h.classList.add('swap');if(typeof railPaint==='function')railPaint();
  $('#hdrNight').innerHTML=`<b>${DOWS[d.getDay()]} ${d.getDate()} ${MONS[d.getMonth()]}</b>, doors ${esc(ev.doors)}`;
}
function applyEvent(ev){S.ev=ev;S.date=ev.k;renderHero();}
function pickEvent(ev){applyEvent(ev);if(S.pick&&!tableOpen(T(S.pick)))S.pick=null;renderRoom();}
