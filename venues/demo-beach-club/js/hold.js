/* ================= hold → guest details ================= */
/* DEMO: the form checks what the build's form checks, then holds the table on this page only. Nothing is sent:
   no booking is made, no message goes out, and what is typed never leaves the page. */
let _pending=null;
function openGinfo(t){
  _pending=t;$('#ginfoHed').textContent=`${t.req?'Request':'Hold'} ${t.name}`;
  $('#ginfoSum').innerHTML=`<span>${esc(S.ev.short)}, ${S.party} guests</span><b>${t.req?'On request':MONEY(minFor(t,S.party))+' min'}</b>`;
  $('#ginfoName').value='';$('#ginfoPhone').value='';$('#ginfoEmail').value='';$('#ginfoErr').textContent='Add your name, number and email, and accept the terms.';$('#ginfoTc').checked=false;window.__setTc&&window.__setTc(false);
  ['#ginfoName','#ginfoPhone','#ginfoEmail'].forEach(s=>$(s).classList.remove('err'));$('#ginfoErr').classList.remove('show');
  $('#ginfoCta').textContent=t.req?'Request my table':'Hold my table';
  $('#ginfoModal').classList.add('show');setTimeout(()=>$('#ginfoName').focus(),200);
}
$('#ginfoModal').addEventListener('click',e=>{if(e.target.id==='ginfoModal'){$('#ginfoModal').classList.remove('show');_pending=null;if(S.pick){S.pick=null;renderRoom();}}});
$('#ginfoCta').addEventListener('click',()=>{
  const n=$('#ginfoName').value.trim().replace(/\s+/g,' '),p=$('#ginfoPhone').value.trim(),em=$('#ginfoEmail').value.trim(),tc=$('#ginfoTc').checked,nv=nameCheck(n),eok=emailOk(em);
  $('#ginfoName').classList.toggle('err',!n||nv==='blocked');$('#ginfoPhone').classList.toggle('err',!p);$('#ginfoEmail').classList.toggle('err',!eok);
  if(n&&nv==='blocked'){$('#ginfoErr').textContent=NAME_BLOCKED;$('#ginfoErr').classList.add('show');return;}
  if(!n||!p||!eok||!tc){$('#ginfoErr').textContent=em&&!eok?'Check your email address.':'Add your name, number and email, and accept the terms.';$('#ginfoErr').classList.add('show');return;}
  const t=_pending;_pending=null;$('#ginfoModal').classList.remove('show');if(t)book(t);
});
function book(t){
  S.boothId=t.id;S.bookMin=minFor(t,S.party);S.pick=null;
  flash();renderRoom();
  $('#selSum').classList.add('show');$('#selName').textContent=t.name;$('#selMeta').textContent=t.req?`requested for ${S.ev.short}, the team confirms the minimum`:`held for ${S.ev.short}, ${MONEY(S.bookMin)} minimum`;
  $('#demoSent').hidden=false;
  toast(`DEMO: ${t.name} is ${t.req?'requested':'held'} on this page only. Nothing is sent.`);
  setTimeout(()=>{const a=$('#app');a.scrollTo({top:$('#selSum').offsetTop-160,behavior:'smooth'})},80);
}
$('#selChg').addEventListener('click',()=>{
  S.boothId=null;S.pick=null;$('#selSum').classList.remove('show');$('#demoSent').hidden=true;renderRoom();
  setTimeout(()=>{const a=$('#app');a.scrollTo({top:$('#roomCanvas').offsetTop-100,behavior:'smooth'})},80);
});
