/* ---- the venue's nights, always in view under the night card; tap one to switch ---- */
function railBuild(){const r=document.getElementById('evRail');if(!r)return;r.innerHTML='';
  const hd=document.getElementById('evRailN');if(hd)hd.textContent=EVENTS.length+(EVENTS.length===1?' date':' dates');
  EVENTS.forEach(ev=>{const d=dOf(ev.k),b=document.createElement('button');b.type='button';b.className='evc';b.setAttribute('role','tab');b.dataset.id=ev.id;b.style.setProperty('--ea','var(--acc)');
    b.innerHTML=`<span class="evc-art plain"></span><span class="evc-veil"></span><span class="evc-d"><small>${DOWS[d.getDay()].toUpperCase()}</small><b>${d.getDate()}</b><i>${MONS[d.getMonth()].toUpperCase()}</i></span><span class="evc-on" aria-hidden="true"></span><span class="evc-n">${esc(ev.short)}</span>`;
    b.setAttribute('aria-label',ev.head+', '+fmtLong(ev.k)+', doors '+ev.doors);
    b.addEventListener('click',()=>{if(!S.ev||S.ev.id!==ev.id)pickEvent(ev);railToVenue();});
    r.appendChild(b);});
  railPaint(true);}
/* tapping a night takes you down to the venue, set to that night */
function railToVenue(){const app=$('#app'),rc=$('#roomCanvas');if(!app||!rc)return;setTimeout(()=>{try{app.scrollTo({top:Math.max(0,rc.offsetTop-150),behavior:'smooth'});}catch(_){app.scrollTop=rc.offsetTop-150;}},180);}
function railPaint(jump){const r=document.getElementById('evRail');if(!r||!S.ev)return;let on=null;
  r.querySelectorAll('.evc').forEach(b=>{const s=b.dataset.id===S.ev.id;b.classList.toggle('sel',s);b.setAttribute('aria-selected',s?'true':'false');if(s)on=b;});
  if(on&&r.clientWidth){const x=on.offsetLeft-r.offsetLeft-(r.clientWidth-on.offsetWidth)/2;try{r.scrollTo({left:Math.max(0,x),behavior:jump?'auto':'smooth'});}catch(_){r.scrollLeft=Math.max(0,x);}}}
