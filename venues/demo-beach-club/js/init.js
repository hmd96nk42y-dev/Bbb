/* ================= init ================= */
document.title='bubl · '+(V.short||V.name);
$('#wm').innerHTML=`<span class="sr">${esc(V.name)}</span><img class="vlogo" src="${esc(V.logo)}" alt="">`;
$('.mast-line').textContent=V.season||'';$('.mast-line').hidden=!V.season;
$('#evRail').setAttribute('aria-label',(V.season||V.name)+' dates');
$('#ginfoAge').textContent=String(V.minAge);
applyEvent(EVENTS[0]);railBuild();renderBudget();renderRoom();
/* the screen never scrolls itself (iOS keyboards and scroll-into-view can nudge overflow:hidden containers) */
(function(){const sc=document.getElementById('screen');if(sc)sc.addEventListener('scroll',()=>{if(sc.scrollTop||sc.scrollLeft){sc.scrollTop=0;sc.scrollLeft=0;}},{passive:true});})();
