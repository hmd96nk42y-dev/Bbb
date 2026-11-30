/* ================= a table's sheet (tap a table) ================= */
function onPick(id){
  if(S.boothId&&S.boothId!==id)S.pick=null;else S.pick=id;
  renderRoom();openTableSheet(id);
}
function tableState(t){
  if(S.boothId===t.id)return {ok:false,msg:'This is your table.',cta:'Your table',warn:false};
  if(S.boothId)return {ok:false,msg:`You already hold ${T(S.boothId).name}.`,cta:'Already holding a table',warn:true};
  if(!ready())return {ok:true,need:true,msg:'Choose your guests in Find your table to hold it.',cta:'Choose guests'};
  if(!fits(t,S.party))return {ok:false,msg:EXTRA_MAX?`Seats ${t.cap}, plus up to ${EXTRA_MAX} extra guests. For ${S.party}, look at a bigger table.`:`Seats ${t.cap}. For ${S.party}, look at a bigger table.`,cta:'Not your size',warn:true};
  if(!seeded(t.id))return {ok:false,msg:`Taken for ${S.ev.short}. Try another table.`,cta:'Taken',warn:true};
  if(t.req)return {ok:true,msg:`The team confirms this table and its minimum for ${S.ev.short} with you directly.`,cta:'Request this table'};
  const ex=extrasFor(t,S.party);
  return {ok:true,msg:ex?`Open for ${S.ev.short}. A party of ${S.party} is ${ex} over, so ${ex} extra guest${ex>1?'s':''} at ${MONEY(t.extra)} each: ${MONEY(minFor(t,S.party))} minimum.`:`Open for ${S.ev.short}, party of ${S.party}.`,cta:'Hold this table'};
}
function openTableSheet(id){
  const t=T(id),st=tableState(t);
  $('#tsHead').innerHTML=`<span class="tier"><i></i>${esc(t.label)}</span><h3>${esc(t.name)}</h3>`;
  $('#tsBody').innerHTML=`
    <div class="ts-facts"><div><b>${t.req?'On request':MONEY(t.min)}</b><span>minimum spend</span></div><div><b>${t.cap}</b><span>guests</span></div><div><b>${t.extra&&EXTRA_MAX?MONEY(t.extra):'—'}</b><span>per extra guest</span></div></div>
    <p class="ts-vote">${t.where?esc(t.where)+'. ':''}${t.req?'':`The price covers up to ${t.cap} guests${t.extra&&EXTRA_MAX?`, up to ${EXTRA_MAX} more can join at ${MONEY(t.extra)} each`:''}.`}</p>
    ${t.offers.length?'<h4>Offers for this table</h4>'+t.offers.map(o=>`<div class="offer"><b>${esc(o.t)}</b>${o.d?`<span>${esc(o.d)}</span>`:''}</div>`).join(''):''}
    <p class="ts-state ${st.warn?'warn':''}">${esc(st.msg)}</p>
    <div class="ts-acts one"><button class="btn ${st.ok?'red':'ghost'}" id="tsHold" type="button" ${st.ok?'':'disabled'}>${st.cta}</button></div>`;
  $('#tsHold').addEventListener('click',()=>{if(st.need){S.flow='table';closeSheet(true);promptWhen();return;}closeSheet(true);openGinfo(t);});
  openSheet($('#tSheet'),()=>{if(!S.boothId&&S.pick===id){S.pick=null;renderRoom();}});
}
function promptWhen(){
  const app=$('#app'),bd=$('#budget');
  app.scrollTo({top:bd.getBoundingClientRect().top+app.scrollTop-app.getBoundingClientRect().top-90,behavior:'smooth'});
  if(window.budOpen)budOpen('g');
  toast('Choose your guests in Find your table');
}
