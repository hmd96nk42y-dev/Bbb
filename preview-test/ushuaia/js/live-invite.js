/* The invitation, for a real guest (test and live mode).
   Someone was sent a link. They open it: Sk's invitation (the envelope, the room with the table lit, who is at the
   table, "Claim your spot") is drawn from what the back end says that link is for. Claiming is real: the guest's own
   name, number and email, a login code, and the seat is theirs in the database. Their part of the deposit, if they
   have one, is the back end's figure, and paying it holds their card.
   A guest never types anyone else's details, and sees other guests by first name only. */
/* Showcase mode: the build's example menu is shown (labelled DEMO, live-gates.js). Its prices are written in whole
   dirhams and this page counts in fils, so they are put into fils once, here, before anything reads them. */
if(LIVE&&PAGE.showcase){try{MENU.forEach(c=>c.d.forEach(d=>{d.pr*=UNIT;if(d.at)d.at*=UNIT;}));}catch(_){}}
window.GUEST=null;   /* { token, view (what the link shows), me (my first name once I have a seat), seat (my seat) } */
function guestsButMe(v){const a=(v.guests||[]).slice();if(GUEST&&GUEST.me){const i=a.indexOf(GUEST.me);if(i>-1)a.splice(i,1);}return a;}
const LINK_SAYS={link_not_set:'This link has no place set for you yet. Ask your host for the link meant for you.',ended:'This invitation has ended.',inactive:'This link is no longer active. Ask your host for the new one.',full:'Every seat on this link has been claimed.',not_confirmed_yet:'This table is not confirmed yet. Try again in a moment.',link_invalid:'This link is not one we know. Check it with your host.'};

/* the page was opened from a link (…/?i=<token>): show that invitation. → true if there was a link to show */
/* (the shell keeps a page opened from a link behind its loader until the invitation is up, or until this says the
   link led nowhere: __linkDone) */
async function openGuestLink(){try{return await openGuestLinkNow();}finally{window.__linkDone=true;}}
async function openGuestLinkNow(){
  const token=new URLSearchParams(location.search).get('i');if(!token)return false;
  const v=await BUBL.link({token});
  /* Sk's retest, 7 Dec 2026: "an expired invitation must show clear 'This invitation has ended', not the front page
     with 'Access your experience'." A link that leads nowhere now says so on a page of its own, over the venue's. */
  if(!v.ok){linkStop(LINK_SAYS[v.code]||v.reason||LINK_SAYS.ended,'');return false;}
  const ev=EVENTS.find(e=>e.id===v.service);
  if(!ev||v.status==='ended'||v.status==='inactive'){linkStop(v.status==='inactive'?'This link is no longer active.':LINK_SAYS.ended,v.status==='inactive'?'Ask your host for the new one.':'Ask your host if there is a new one.');return false;}
  /* "a paid personal link opened by someone else still shows 'Toufic, James invites you' and big CLAIM YOUR SEAT (say
     it's Toufic's and to ask James for their own link)". A link made for one named guest, whose place is taken, opened
     by anyone who does not hold that place: it says whose it is. The guest it was made for, on another phone, taps
     "This is my invitation" and goes on as before (the claim form knows them by their number). */
  /* Sk, 8 Dec 2026, 14:05: "Two free links are live… only the links on the page may be valid." The same page is
     shown for any link with no place left (a free link whose places are all taken, the table's own link once its
     places went onto price points), so a link that gives no place never looks as if it does. */
  if(v.status==='full'&&!v.your_seat&&!window.__linkMine){
    const whose=typeof v.for_name==='string'?v.for_name.trim().split(/\s+/)[0]:'',host=(v.host_name||'').trim().split(/\s+/)[0];
    const askHost=host?`Ask ${host} for a link of your own.`:'Ask your host for a link of your own.';
    /* Sk, 7 Dec 2026, 23:15: "'This is my invitation' just reopens it with 'every seat claimed', so the real guest on
       a new phone can't get back in." It now asks for the number the place was taken with. In showcase mode that
       number signs this phone in with no code (as claiming does), and the link then opens on the guest's own place;
       a number that does not hold the place is told so. Outside showcase mode it opens the invitation as before. */
    linkStop(window.__linkNotYours?(whose?'That number does not hold this place.':'That number holds no place on this invitation.'):whose?`This invitation is ${whose}’s.`:'Every place on this invitation is taken.',askHost,
      PAGE.showcase?{label:'This is my invitation',ask:'The mobile number you claimed it with',go:'Open my place',
        act:async(text,say)=>{const ph=BUBL.phone.parse(text);if(!ph.ok){say(ph.reason);return false;}
          const s=await BUBL.auth.showcase(ph.e164);if(!s.ok){say(s.reason||'That did not work just now. Please try again.');return false;}
          window.__linkNotYours=true;openGuestLink();return true;}}
      :{label:'This is my invitation',act:()=>{window.__linkMine=true;openGuestLink();}});
    return false;}
  window.__linkNotYours=false;
  GUEST={token,view:v,me:null,seat:v.your_seat||null};
  if(S.ev!==ev){applyEvent(ev);buildEvents();setLbl('#pkDate',ev.short);}
  onlyInvitedNight(ev);
  if(v.your_seat){const me=await BUBL.me();if(me.ok&&me.guest){GUEST.me=(typeof v.your_name==='string'&&v.your_name.trim()?v.your_name.trim():me.guest.full_name).split(' ')[0];window.__ipClaimed=true;window.__ipName=GUEST.me;const mine=(me.bookings||[]).find(b=>b.my_seat&&b.my_seat.seat_no===v.your_seat.seat_no&&b.table.key===v.table.key);GUEST.booking=mine||null;GUEST.bookingId=mine?mine.booking_id:null;}}
  S.holdUntil=v.hold_expires_at?Date.parse(v.hold_expires_at):0;
  window.openInvitePreview();guestIntro();guestTiles();showcaseContinue();
  if(GUEST.me){try{guestOwnPlace();}catch(_){}setTimeout(guestClaimedView,0);}
  return true;
}
/* A guest who already has their seat at this table opens the link on their own place, not on the sealed envelope
   (Sk, 26 Nov 2026): "You're on the table, <name>.", with their part of the deposit and its button in view. The back
   end says whose seat it is from the sign-in and the table, so any link of that table does this, not only the one
   they joined through. The envelope is opened by the build's own key for it, with its picture never shown; a guest
   who has not joined gets the envelope as always. */
function guestOwnPlace(){
  const R=document.getElementById('ipv');if(!R)return;
  const stage=R.querySelector('.ip-stage'),env=R.querySelector('.ip-env'),sc=R.querySelector('.ip-scroll');
  if(stage)stage.style.display='none';
  if(env)env.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  R.classList.remove('sealed');R.classList.add('open');
  guestClaimedView();
  let touched=false;['touchmove','wheel','pointerdown'].forEach(k=>R.addEventListener(k,()=>{touched=true;},{passive:true,capture:true}));
  const put=()=>{const c=R.querySelector('.ip-claim');if(touched||!R.isConnected||!sc||!c)return;
    const top=Math.max(0,Math.round(sc.scrollTop+c.getBoundingClientRect().top-sc.getBoundingClientRect().top+20));
    try{sc.scrollTo({top:top,behavior:'instant'});}catch(_){sc.scrollTop=top;}};
  put();[60,400,1200,2500,4500,7000].forEach(ms=>setTimeout(put,ms));   /* again as the parts above it arrive */
}
/* what the back end now says about this link and my seat */
async function guestRefresh(){
  if(!GUEST)return;const v=await BUBL.link({token:GUEST.token});if(!v.ok)return;
  GUEST.view=v;GUEST.seat=v.your_seat||GUEST.seat;S.holdUntil=v.hold_expires_at?Date.parse(v.hold_expires_at):0;
  GDEP.paid=!!(GUEST.seat&&(GUEST.seat.card||(GUEST.seat.share_minor>0&&GUEST.seat.paid_minor>=GUEST.seat.share_minor)));
  if(v.your_seat&&['confirmed','arrived','seated'].includes(v.booking_state)&&!(GUEST.booking&&GUEST.booking.entry_token)){const me=await BUBL.me();if(me.ok)GUEST.booking=(me.bookings||[]).find(b=>b.table.key===v.table.key&&b.my_seat&&b.my_seat.seat_no===v.your_seat.seat_no)||null;}
  ipDepRender();ipWaitRender();guestIntro();
}
setInterval(()=>{if(GUEST&&GUEST.me&&!document.hidden&&document.querySelector('.ip-dep'))guestRefresh();},6000);

/* the claim form: Sk's first step, then his code step, then the seat is taken for real */
function wireFormLive(I,ip){
  const q=ip.q,R=ip.R;
  if(!window.GUEST){const c=q('.ip-claim');if(c)c.style.display='none';return;}   /* the host previewing: nothing to claim */
  if(GUEST.view.status==='full'&&!GUEST.me){q('.ip-s1').hidden=true;q('.ip-claim .ip-why').textContent=LINK_SAYS.full;return;}
  const e1=q('.ip-e1'),say=(m,el)=>{e1.textContent=m;if(el){el.classList.add('bad');el.focus();}};
  q('.ip-tel').addEventListener('input',e=>{e.target.classList.remove('bad');e1.textContent='';});
  q('.ip-name').addEventListener('input',e=>{e.target.classList.remove('bad');e1.textContent='';});
  q('.ip-em').addEventListener('input',e=>{e.target.classList.remove('bad');e1.textContent='';emFit(e.target);});
  setTimeout(()=>{if(R.isConnected)emFit(q('.ip-em'));},400);
  ccWire(q('.ip-cc'),q('.ip-tel'));
  let busy=false;
  /* showcase mode (test only): no code is sent, so the button says what it does, in the words of Sk's own second step */
  const SEND=PAGE.showcase?'Claim my spot':'Send code';q('.ip-send').textContent=SEND;
  /* (Sk, 7 Dec 2026) and the line under it does not speak of a code that is not sent */
  if(PAGE.showcase){const fine=q('.ip-fine');if(fine)fine.textContent='Your number and email are only used for this reservation.';}
  q('.ip-s1').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;
    const nm=q('.ip-name').value.trim().replace(/\s+/g,' '),em=q('.ip-em').value.trim(),ph=BUBL.phone.parse(q('.ip-tel').value,q('.ip-cc').value);
    if(nm.length<2){e1.innerHTML=`Add your name so <em>${esc(I.first)}</em> knows who's coming.`;q('.ip-name').classList.add('bad');q('.ip-name').focus();return;}
    if(nameCheck(nm)==='blocked')return say(NAME_BLOCKED,q('.ip-name'));
    if(!nameTwo(nm))return say(NAME_TWO,q('.ip-name'));   /* a first name and a family name (live-hold.js) */
    if(!emailOk(em))return say('Add your email. Your confirmation and receipt go there.',q('.ip-em'));
    if(!ph.ok)return say(ph.reason,q('.ip-tel'));
    busy=true;const b=q('.ip-send');b.disabled=true;b.textContent=PAGE.showcase?'Claiming':'Sending';
    const s2=q('.ip-s2');
    /* the second step is Sk's code screen; its button reads "Claim my spot" */
    const ui={show:on=>{q('.ip-s1').hidden=on;s2.hidden=!on;if(on)s2.innerHTML='<div class="ip-code"></div><button class="ip-btn ip-verify" type="button" disabled>Claim my spot</button>';},
      get codeBox(){return s2.querySelector('.ip-code');},get verifyBtn(){return s2.querySelector('.ip-verify');}};
    const back=()=>{busy=false;b.disabled=false;b.textContent=SEND;s2.hidden=true;q('.ip-s1').hidden=false;};
    const already=await BUBL.auth.phone();
    /* showcase mode (test only): the page is signed in on this number with no code. Where the back end will not do
       that (the number is on a venue's team, or it is switched off), the code is asked for as always. */
    let through=already===ph.e164;
    if(!through&&PAGE.showcase){const s=await BUBL.auth.showcase(ph.e164);if(!R.isConnected)return;
      if(s.ok)through=true;else if(s.code==='phone_invalid'||s.code==='offline'){back();return say(s.reason,q('.ip-tel'));}}
    if(!through)ui.show(true);
    const who=through?true:await provePhoneFor(ph.e164,ui);
    if(!R.isConnected)return;
    if(who===false){back();q('.ip-tel').focus();return;}
    if(who&&who.ok===false){back();return say(who.reason,q('.ip-tel'));}
    const r=await BUBL.join({token:GUEST.token,details:{full_name:nm,email:em}});
    if(!R.isConnected)return;
    if(!r.ok){back();return say(r.field==='full_name'?NAME_BLOCKED:(LINK_SAYS[r.code]||r.reason),r.field==='full_name'?q('.ip-name'):r.field==='email'?q('.ip-em'):null);}
    GUEST.bookingId=r.booking_id;GUEST.seat={seat_no:r.seat_no,share_minor:r.share_minor,paid_minor:r.paid_minor,card:null,requested_minor:null};
    /* Sk's retest, 7 Dec 2026: "'Claiming…' ~15 s". Once the seat is the guest's, the page asked three things one
       after the other (who the guest is, the card step, the table as it now stands). The first and third are now
       asked while the card step is being made, so the wait is the longest of them, not their sum. */
    /* the guest is named as they typed it here, with a capital first letter, never by the account's saved name (Sk, 8 Dec 2026) */
    GUEST.me=(nm[0].toUpperCase()+nm.slice(1)).split(' ')[0];
    const seen=guestRefresh();
    /* Sk, 7 Dec 2026: "Claiming and paying are one step. The guest fills in name, number and email, taps once, and
       lands straight on the pay sheet: their part plus the fee… If they close the pay sheet, their seat is reserved
       but unpaid, and they see 'Pay your part' with the countdown. Free seats (AED 0) just claim, with no pay sheet."
       The card step is asked for while the button still says it is working, so the pay sheet comes up together with
       the guest's own place behind it, never after a screen in between. */
    const owes=Number(r.share_minor)>Number(r.paid_minor);
    const pay=owes?await BUBL.pay({booking_id:r.booking_id}):null;
    try{await seen;}catch(_){if(!GUEST.me)GUEST.me=nm.split(' ')[0];}
    if(!R.isConnected)return;
    ip.named(GUEST.me);guestClaimedView();
    if(pay&&pay.ok)openPayLive(pay,{title:'Your part of the deposit',sub:`${GUEST.view.table.name}, ${S.ev.short}`,held:true,testTap:{booking_id:r.booking_id},onDone:()=>guestRefresh(),onCancel:()=>guestRefresh()});
  });
}
/* Sk, 7 Dec 2026: "Only the invited event. The invitation shows only the night the guest is invited to. No other
   nights, no 'Pick your night' row, nothing about other events." A page opened from an invitation keeps that one
   night in its own list of nights, so every place that lists nights (the row under the event card, the date picker,
   the tickets' date step) has only it; the row and its heading, which would hold a single night, are not shown. */
function onlyInvitedNight(ev){
  try{EVENTS.splice(0,EVENTS.length,ev);
    ['.ev-head','#evRail','#pnDate .pkhint'].forEach(s=>{const e=document.querySelector(s);if(e)e.style.display='none';});
    railBuild();buildEvents();}catch(_){}
}
/* The invitation's two tiles. The "Inside Ushuaïa" tile sat alone at half width, because the Menu tile is not shown
   until Ushuaïa's own menu is in its profile (question 57).
   Sk, 7 Dec 2026: "right should be menu proportional to the inside ushuaia widget, with another high def image when
   opened just add bottle service spirites, we have done it before". So, in showcase mode only (test only, never
   live): the build's own Menu tile is shown beside it, as the build draws it, with its own picture; tapped, it opens
   the build's own menu sheet on its bottle list alone, to read. It is the build's list, not Ushuaïa's: the sheet says
   DEMO, nothing can be added or pre-ordered from it, and the page's own Menu tile and every other way into the menu
   stay hidden. Outside showcase mode the one tile takes the full width. */
function guestTiles(){
  const R=document.getElementById('ipv');if(!R||!GUEST||!GUEST.view)return;
  const va=R.querySelector('.ip-acts .venue-actions');if(!va)return;
  const menu=va.querySelector('.vact.menu');
  if(!PAGE.showcase||!menu){va.style.gridTemplateColumns='1fr';return;}
  menu.style.setProperty('display','block','important');
  if(menu.__bottles)return;menu.__bottles=true;
  const sub=menu.querySelector('.vsub');if(sub)sub.textContent='Bottle service';
  /* after the build's own handler has opened its sheet: the bottle list alone, to read, and said to be a demo */
  menu.addEventListener('click',()=>setTimeout(bottlesOnly,0));
}
/* Sk, 7 Dec 2026: "'Continue' after claiming goes to the guest's own seat: menu and pre-orders with DEMO. It must not
   go to the venue's front page, where 'Access your experience' and Buy tickets show." In showcase mode, Continue on a
   seat that still owes its part opens the pay sheet; on a seat that owes nothing it opens the build's whole menu (with
   its pre-orders, labelled DEMO) over the guest's own place, which stays where it is behind it. */
function showcaseContinue(){if(!PAGE.showcase||window.__scContinue)return;window.__scContinue=true;const asBuilt=window.ipGuestNext;
  window.ipGuestNext=function(){
    const s=window.GUEST&&GUEST.seat;
    if(s&&!s.card&&Number(s.share_minor)>Number(s.paid_minor))return ipPayPartLive();
    try{const sh=document.getElementById('menuSheet');sh.classList.remove('bottles-only');const h=sh.querySelector('.msh-hd h3');if(h)h.textContent='Menu';openMenu('Bottles');guestMenuToRead();}
    catch(_){if(asBuilt)asBuilt();}};}
/* Sk's retest, 7 Dec 2026: "guest can add bottles but can't place the order, 10% off not applied; for a guest with a
   seat wording must not say 'Hold a table to pre-order'. Either let them place a DEMO pre-order that shows on host's
   page, or hide the '+' buttons." BUBL does not take a pre-order yet (rule 5), so the guest's menu is the build's whole
   menu to read: no "+", no basket, and no line about holding a table. It is put back to the build's own the moment the
   sheet is opened any other way. */
function guestMenuToRead(){
  const sh=document.getElementById('menuSheet');if(!sh)return;
  if(!document.getElementById('menu-to-read-css')){const st=document.createElement('style');st.id='menu-to-read-css';
    st.textContent='#menuSheet.to-read #menuMin,#menuSheet.to-read .basket-bar,#menuSheet.to-read .madd,#menuSheet.to-read .padd,#menuSheet.to-read .mnote,#menuSheet.to-read .pkg .pp s{display:none!important}';document.head.appendChild(st);}
  sh.classList.add('to-read');
  const n=document.getElementById('menuNote');if(n)n.textContent='DEMO · an example menu, not Ushuaïa’s own menu or prices';
}
/* opened any other way (the page's own Menu tile, a table's "Browse the menu"), the sheet is the build's whole menu */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#menuBtn,#tsMenu,.hn-acts [data-go="menu"],#msPre');if(!b)return;
  const sh=document.getElementById('menuSheet');if(!sh)return;
  /* Sk, 7 Dec 2026, 23:15: "The host's own 'Pre-order from the menu' still has '+' and a basket with no way to place
     the order. Make it read-only like the guest's." In showcase mode the menu is to read however it is opened. */
  if(PAGE.showcase)setTimeout(guestMenuToRead,0);
  if(!(sh.classList.contains('bottles-only')||sh.classList.contains('to-read')))return;
  sh.classList.remove('bottles-only','to-read');const h=sh.querySelector('.msh-hd h3');if(h)h.textContent='Menu';try{renderMenu();updateBasket();}catch(_){}},true);
function bottlesOnly(){
  const sh=document.getElementById('menuSheet');if(!sh)return;
  if(!document.getElementById('bottles-only-css')){const st=document.createElement('style');st.id='bottles-only-css';
    st.textContent='#menuSheet.bottles-only #mTabs,#menuSheet.bottles-only #menuMin,#menuSheet.bottles-only .basket-bar,#menuSheet.bottles-only .madd{display:none!important}';document.head.appendChild(st);}
  sh.classList.add('bottles-only');sh.classList.remove('to-read');
  try{curCat='Bottles';renderMenu();}catch(_){}
  /* each price as the build's list has it, with no pre-order price beside it */
  try{const list=(MENU.find(c=>c.cat==='Bottles')||{d:[]}).d;sh.querySelectorAll('#menuList .mrow .mpr').forEach((e,i)=>{if(list[i])e.textContent=AED(list[i].pr);});}catch(_){}
  const h=sh.querySelector('.msh-hd h3');if(h)h.textContent='Bottle service';
  const n=document.getElementById('menuNote');if(n)n.textContent='DEMO · an example list, not Ushuaïa’s own menu or prices';
}
/* A long email address is written a little smaller so that all of it is seen in its box, rather than cut off at the
   box's right edge (Sk, 26 Nov 2026: "the email is clipped on the right"). The box itself does not change. */
function emFit(el){
  if(!el)return;el.style.fontSize='';if(!el.value||!el.clientWidth)return;
  for(let px=16;px>=12&&el.scrollWidth>el.clientWidth;px--)el.style.fontSize=px+'px';
}
/* the code part alone (the join call saves the guest's details itself) → true: proven; false: "use a different number"; {ok:false}: could not send */
async function provePhoneFor(e164,ui){
  if((await BUBL.auth.phone())===e164)return true;
  const sent=await BUBL.auth.sendCode(e164);if(!sent.ok)return sent;
  return new Promise(res=>{const step=codeStep(ui.codeBox,{phone:e164,verifyBtn:ui.verifyBtn,onVerified:()=>res(true),onChangeNumber:()=>res(false)});step.sent();});
}
/* "You're on the table, Layla." */
function guestClaimedView(){
  const R=document.getElementById('ipv');if(!R||!GUEST||!GUEST.me)return;const q=s=>R.querySelector(s),host=esc((GUEST.view.host_name||'').split(' ').slice(0,2).join(' '));
  window.__ipClaimed=true;window.__ipName=GUEST.me;R.querySelectorAll('.ip-claimbtn').forEach(b=>b.remove());
  const cb=q('.ip-close2');if(cb)cb.textContent='Continue';
  q('.ip-dh').textContent=`You're on the table, ${GUEST.me}.`;q('.ip-dp').innerHTML=`<em>${host}</em> can see you're coming.`;
  /* the claim form's own line, not the first ".ip-why" on the page: that one is now the intro under the logo, and
     hiding it left the form's line showing above "You're on the table" (Sk, 26 Nov 2026) */
  q('.ip-ch').style.display='none';R.querySelectorAll('.ip-claim .ip-why').forEach(p=>{p.style.display='none';});q('.ip-s1').hidden=true;q('.ip-s2').hidden=true;q('.ip-done').hidden=false;
  if(!q('.ip-dep'))q('.ip-done').insertAdjacentHTML('beforeend','<div class="ip-dep"></div>');
  /* the list "At the table" now has me on it */
  const first=host,joined=guestsButMe(GUEST.view),party=Math.max(2,GUEST.view.party_size||2);
  const rows=[[first,'Host','on']].concat(joined.map(n=>[esc(n),'Confirmed','on']),[[esc(GUEST.me),'Confirmed','you on']]);
  let h='';rows.forEach(([n,s,c],i)=>{h+=`<div class="ip-g"><i class="${c}"></i><b${i===0?' class="host"':''}>${n}</b><span>${s}</span></div>`;});
  for(let i=rows.length;i<party;i++)h+='<div class="ip-g"><i></i><b class="muted">Open place</b><span></span></div>';
  q('.ip-guests').innerHTML=h;q('.ip-count').textContent=`${rows.length} of ${party} confirmed`;
  ipDepRender();guestIntro();guestUpdatesButton(R);
}
/* The booking fee is shown wherever the guest's share is (Sk, 26 Nov 2026), and only ever as the back end's own
   figure: the page works no fee out. Without one from the back end, nothing is said of a fee here; the card step
   shows it, as it always has. */
function feeOk(f){return Number.isSafeInteger(f)&&f>0;}
/* my part of the deposit, from the back end's own figures */
function ipDepRenderLive(box){
  if(!GUEST||!GUEST.seat){box.innerHTML='';return;}
  const s=GUEST.seat,v=GUEST.view,host=esc((v.host_name||'').split(' ')[0]||'Your host'),owes=Math.max(0,s.share_minor-s.paid_minor),paid=!!s.card||(s.share_minor>0&&s.paid_minor>=s.share_minor);
  const ok=['confirmed','arrived','seated'].includes(v.booking_state),tok=GUEST.booking&&GUEST.booking.entry_token;
  const qr=tok?`<div class="hn-qrc ipd-qr">${BUBL.qr.tile(BUBL.qr.payload('seat',tok))}<div><b>Your entry QR</b><p>Tap it to fill the screen at the door. Bring your ID.</p></div></div>`:'';
  if(s.requested_minor!=null&&!paid)   /* the host changed the split: a higher amount is only ever taken with the guest's own yes (Sk, 17 Nov 2026) */
    box.innerHTML=`<div class="ipd"><small>Your part of the deposit</small><b>${AED(s.requested_minor)}</b><span>${host} changed the split. Your part was ${AED(s.share_minor)}. It only changes if you accept.</span><button type="button" class="ip-btn ipd-yes">Accept ${AED(s.requested_minor)}</button><button type="button" class="ip-link ipd-no">Keep ${AED(s.share_minor)}</button></div>`;
  else if(paid)box.innerHTML=`<div class="ipd ok"><b>Your part is ${s.card==='charged'?'paid':'held'}</b><span>${AED(s.share_minor)} toward the table's deposit. ${s.card==='charged'?'Your spot is locked.':'Your card is held, not charged, until the table is secured.'}</span>${qr}</div>`;
  else if(owes>0)box.innerHTML=`<div class="ipd"><small>Your part of the deposit</small><b>${AED(owes)}</b>${feeOk(s.fee_minor)?`<span>Plus a ${AED(s.fee_minor)} booking fee.</span>`:''}<span class="ipd-t" id="ipdT">Due in ${hms(holdLeft())}, or the spot is released</span><button type="button" class="ip-btn ipd-go">Pay your part</button></div>`;
  else if(ok)box.innerHTML=`<div class="ipd ok"><b>${host} covered the deposit</b><span>Nothing for you to pay. Your spot is locked.</span>${qr}</div>`;
  /* the whole deposit is assigned and this place carries none of it: the host covers it (Sk's retest, 7 Dec 2026:
     after "the rest are free" a guest on the table's own link was told "Not split yet") */
  else if(v.deposit_assigned)box.innerHTML=`<div class="ipd ok"><b>${host} covers your place</b><span>Nothing for you to pay. Your entry QR appears here once the table is confirmed.</span></div>`;
  else if(v.own_link)box.innerHTML=`<div class="ipd soft"><small>Your part of the deposit</small><b>Not split yet</b><span>${host} hasn’t split the table’s deposit yet. Your part shows up right here, on this invite, the moment they do.</span></div>`;
  else box.innerHTML=`<div class="ipd soft"><small>Your part of the deposit</small><b>Nothing to pay</b><span>${host} sent you an invite link: you join free. Your entry QR appears here once the table is confirmed.</span></div>`;
}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('.ipd-yes,.ipd-no');if(!b||!LIVE||!GUEST||!GUEST.booking&&!GUEST.view)return;
  const id=(GUEST.booking&&GUEST.booking.booking_id)||GUEST.bookingId;if(!id)return;b.disabled=true;
  const r=await BUBL.answerAmount({booking_id:id,accept:b.classList.contains('ipd-yes')});if(!r.ok)toast(r.reason);await guestRefresh();});
async function ipPayPartLive(){
  if(!GUEST||!GUEST.seat)return;const id=(GUEST.booking&&GUEST.booking.booking_id)||GUEST.bookingId;if(!id)return;
  const r=await BUBL.pay({booking_id:id});
  if(!r.ok){if(r.code!=='nothing_owed')toast(r.reason);await guestRefresh();return;}
  openPayLive(r,{title:'Your part of the deposit',sub:`${GUEST.view.table.name}, ${S.ev.short}`,held:true,testTap:{booking_id:id},onDone:()=>guestRefresh(),onCancel:()=>guestRefresh()});
}

/* ---- the first screen: who invites, to which table, and this guest's part (Sk, 25 Nov 2026) ----
   Under the venue's logo, in the invitation's own words and type. The host and the table are the back end's; the part
   is the back end's figure for this link's next seat, or for my own seat once I have one. No figure from the back
   end, or a part of nothing: no word about a part (a nought is never shown). */
function guestIntro(){
  const R=document.getElementById('ipv');if(!R||!GUEST||!GUEST.view)return;const v=GUEST.view,brand=R.querySelector('.ip-brand');if(!brand)return;
  const host=esc((v.host_name||'').trim().split(/\s+/)[0]||''),table=v.table&&v.table.name?esc(v.table.name):'';
  const part=GUEST.seat?GUEST.seat.share_minor:v.amount_minor;
  let h=host&&table?`<em>${host}</em> invites you to ${table}.`:host?`<em>${host}</em> invites you.`:table?`You are invited to ${table}.`:'';
  /* a link the host made for one guest by name greets them by it (Sk, 7 Dec 2026); a guest who has taken the place is
     greeted by their own name elsewhere, so the host's word for them is only said before that */
  const forName=!GUEST.me&&typeof v.for_name==='string'?esc(v.for_name.trim().split(/\s+/)[0]||''):'';
  if(forName&&h)h=`${forName}, ${h}`;
  const fee=GUEST.seat?GUEST.seat.fee_minor:v.fee_minor;   /* BUBL's fee on that part: the back end's own figure, or no word of a fee */
  if(Number.isSafeInteger(part)&&part>0)h+=` Your part of the deposit is ${AED(part)}${feeOk(fee)?`, plus a ${AED(fee)} booking fee`:''}.`;
  let box=R.querySelector('.ip-intro');
  if(!h){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.className='ip-hw ip-intro';box.innerHTML='<p class="ip-why"></p>';brand.insertAdjacentElement('afterend',box);}
  const p=box.firstChild;if(p.innerHTML!==h)p.innerHTML=h;
}

/* ---- the country box follows the number (Sk, 25 Nov 2026) ----
   A number written with its country code (+44…, 0044…) says which country it is: the box beside it shows that country,
   picked from its own list, or added to it when the list does not have it. A code that is no country's (the studio's
   simulated +999 numbers) shows a plain "+", never a country the number is not from. Once the number no longer starts
   with a code, the box goes back to what the guest had chosen. Choosing a country by hand keeps the rest of the number. */
function ccRead(text){
  const t=String(text||'').trim().replace(/^00/,'+');if(t.charAt(0)!=='+')return null;
  let code='',country=null,rest='';try{const a=new libphonenumber.AsYouType();a.input(t);code=a.getCallingCode()||'';country=a.getCountry()||null;rest=a.getNationalNumber()||'';}catch(_){}
  return {code,country,rest,digits:t.replace(/\D/g,'')};
}
function ccFollow(cc,tel){
  if(!cc||!tel)return;const n=ccRead(tel.value),own=()=>{if(cc.__own&&cc.__own.isConnected&&!cc.__own.selected){cc.__own.remove();cc.__own=null;}};
  if(!n){if(cc.__was!=null){cc.value=cc.__was;cc.__was=null;if(cc.selectedIndex<0)cc.selectedIndex=0;}own();return;}
  if(!n.code&&n.digits.length<4)return;   /* a country code is one to three digits: too early to say */
  if(cc.__was==null)cc.__was=cc.value;
  const listed=n.code?[...cc.options].find(o=>o!==cc.__own&&o.value===n.code):null;
  if(listed){cc.value=n.code;own();return;}
  if(!cc.__own||!cc.__own.isConnected){cc.__own=document.createElement('option');cc.appendChild(cc.__own);}
  const flag=n.country&&/^[A-Z]{2}$/.test(n.country)?String.fromCodePoint(...[...n.country].map(c=>0x1F1E6+c.charCodeAt(0)-65))+' ':'';
  cc.__own.value=n.code;cc.__own.textContent=n.code?flag+'+'+n.code:'+';cc.__own.selected=true;
}
/* A whole number bubl already knows (the invitation's form, opened from the chat) is put in the two boxes the way the
   build shows a number: its country in the box, the rest of it in the number box (Sk, 26 Nov 2026: "the country box
   shows '+' alone, the full number is in the second box"). A number that is no country's (the studio's simulated +999
   numbers) shows its own first three digits in the box, "+999", and the rest beside it: the two together are always
   the number itself. → true when the number was put in. */
function ccPut(cc,tel,number){
  const n=ccRead(number);if(!cc||!tel||!n||n.digits.length<5)return false;
  const code=n.code||n.digits.slice(0,3),rest=n.code&&n.rest?n.rest:n.digits.slice(code.length);
  const listed=[...cc.options].find(o=>o!==cc.__own&&o.value===code);
  if(listed){cc.value=code;if(cc.__own&&cc.__own.isConnected){cc.__own.remove();cc.__own=null;}}
  else{if(!cc.__own||!cc.__own.isConnected){cc.__own=document.createElement('option');cc.appendChild(cc.__own);}
    const flag=n.code&&n.country&&/^[A-Z]{2}$/.test(n.country)?String.fromCodePoint(...[...n.country].map(c=>0x1F1E6+c.charCodeAt(0)-65))+' ':'';
    cc.__own.value=code;cc.__own.textContent=flag+'+'+code;cc.__own.selected=true;}
  cc.__was=null;tel.value=rest;tel.dispatchEvent(new Event('input',{bubbles:true}));
  return true;
}
function ccWire(cc,tel){
  if(!cc||!tel)return;
  tel.addEventListener('input',()=>ccFollow(cc,tel));
  cc.addEventListener('change',()=>{const n=ccRead(tel.value);cc.__was=null;
    if(n)tel.value=n.code?n.rest:n.digits;   /* the guest chose the country themselves: the number keeps its own part */
    if(cc.__own&&!cc.__own.selected){cc.__own.remove();cc.__own=null;}});
  ccFollow(cc,tel);
}

/* ---- "Get updates on WhatsApp", once a friend has their seat (Sk, 25 Nov 2026) ----
   A guest who writes to bubl first may be written back to (WhatsApp's 24-hour rule). The button opens WhatsApp on
   bubl's own number, which only the back end knows, with the message ready to send. No number (the line is not
   connected), or no table name to put in the message: no button. */
let _bublLine=null;
let _firstWords='';
function bublLine(){
  return _bublLine||(_bublLine=BUBL.call('concierge-hooks','web/line',{venue:BUBL.venueSlug}).then(r=>{
      /* showcase mode on Twilio's Sandbox: a phone is heard only once it has sent the Sandbox its join phrase, so the
         page's buttons write that phrase for the guest (Sk, 7 Dec 2026, 23:15). It comes from the back end, never from here. */
      _firstWords=r&&r.ok&&typeof r.first_words==='string'&&/^join [a-z-]{3,60}$/i.test(r.first_words)?r.first_words:'';
      return r&&r.ok&&typeof r.number==='string'&&/^[0-9]{6,20}$/.test(r.number)?r.number:null;},()=>null)
    .then(n=>{if(!n)_bublLine=null;return n;}));
}
function guestUpdatesButton(R){
  const table=GUEST&&GUEST.view&&GUEST.view.table&&GUEST.view.table.name;if(!R||!table||R.querySelector('.ip-wa')||R.__waAsked)return;
  R.__waAsked=true;
  bublLine().then(n=>{R.__waAsked=false;
    const row=R.querySelector('.ip-done .ip-row');if(!n||!row||!R.isConnected||R.querySelector('.ip-wa'))return;
    row.insertAdjacentHTML('afterend','<div class="ip-row" style="margin-top:10px"><button class="ip-btn ip-wa" type="button">Get updates on WhatsApp</button></div>');
    R.querySelector('.ip-wa').addEventListener('click',()=>{try{window.open('https://wa.me/'+n+'?text='+encodeURIComponent(_firstWords||('Keep me posted on '+table)),'_blank');}catch(_){}toast('Opening WhatsApp');});
  });
}

/* ---- "Tables booked" is not shown at 0% (Sk, 25 Nov 2026) ----
   On the invitation and on the page, in test and live mode: the figure is real, and it is shown as soon as it is more
   than nought. A row left with nothing in it is not shown either. */
if(LIVE){
  const nightAsBuilt=window.fillIpNight;
  window.fillIpNight=function(el){
    /* "Your night starts in" counts to the night's doors, as the back end gives them (Sk, 26 Nov 2026). The build
       counts to the arrive-by time (22:00 on a night whose doors are 20:00), and at nought says "Doors are open". */
    const whenAsBuilt=window.arrivalAt,doors=S.ev&&S.ev.doorsAt;let r;
    if(typeof whenAsBuilt==='function'&&Number.isFinite(doors))window.arrivalAt=()=>new Date(doors);
    try{r=nightAsBuilt.apply(this,arguments);}finally{window.arrivalAt=whenAsBuilt;}
    try{const box=el.querySelector('.ipn-stats');
      if(box){[...box.children].forEach(d=>{const b=d.querySelector('b'),l=d.querySelector('span');if(b&&l&&l.textContent==='Tables booked'&&b.textContent.trim()==='0%')d.style.display='none';});
        if([...box.children].every(d=>d.style.display==='none'))box.style.display='none';}}catch(_){}
    return r;
  };
  const statsAsBuilt=window.refreshRoomStats;
  window.refreshRoomStats=function(){
    const r=statsAsBuilt.apply(this,arguments);
    try{const w=$('#roomStats'),b=$('#rsTaken');
      if(w&&b){b.parentNode.style.display=b.textContent.trim()==='0%'?'none':'';
        if(!w.hidden&&[...w.querySelectorAll('.rs')].every(x=>getComputedStyle(x).display==='none'))w.hidden=true;}}catch(_){}
    return r;
  };
}

/* The page a link shows when it has nothing to open: one plain sentence in the invitation's own type on the page's
   black, and nothing of the venue's front page behind it. */
function linkStop(title,sub,more){
  let o=document.getElementById('linkStop');if(o)o.remove();
  o=document.createElement('div');o.id='linkStop';
  o.style.cssText='position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px;gap:14px';
  const h=document.createElement('h2');h.textContent=title;h.style.cssText="margin:0;font:400 34px/1.1 var(--disp);color:#fff;letter-spacing:.01em";
  o.appendChild(h);
  if(sub){const p=document.createElement('p');p.textContent=sub;p.style.cssText='margin:0;font:400 16px/1.4 var(--ui);color:rgba(255,255,255,.7)';o.appendChild(p);}
  if(more){const pill='margin-top:18px;background:none;border:1px solid rgba(255,255,255,.35);color:#fff;border-radius:999px;padding:12px 20px;font:500 15px/1 var(--ui)';
    const b=document.createElement('button');b.type='button';b.textContent=more.label;b.style.cssText=pill;
    b.addEventListener('click',()=>{
      if(!more.ask){o.remove();more.act();return;}
      /* a question first (a mobile number): asked on this same page */
      b.remove();
      const f=document.createElement('form');f.style.cssText='display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:18px;width:100%;max-width:320px';
      const l=document.createElement('label');l.textContent=more.ask;l.style.cssText='font:400 14px/1.3 var(--ui);color:rgba(255,255,255,.7)';
      const i=document.createElement('input');i.type='tel';i.inputMode='tel';i.autocomplete='tel';i.placeholder='+971 50 123 4567';i.setAttribute('aria-label',more.ask);
      i.style.cssText='width:100%;box-sizing:border-box;background:#111;border:1px solid rgba(255,255,255,.3);border-radius:12px;color:#fff;padding:14px;font:400 17px/1.2 var(--ui);text-align:center';
      const e=document.createElement('p');e.style.cssText='margin:0;min-height:18px;font:400 14px/1.3 var(--ui);color:#ff6a4a';
      const g=document.createElement('button');g.type='submit';g.textContent=more.go;g.style.cssText=pill+';margin-top:4px';
      f.append(l,i,e,g);o.appendChild(f);try{i.focus();}catch(_){}
      f.addEventListener('submit',async ev=>{ev.preventDefault();if(g.disabled)return;g.disabled=true;e.textContent='';const was=g.textContent;g.textContent='One moment';
        let ok=false;try{ok=await more.act(i.value,t=>{e.textContent=t;});}catch(_){e.textContent='That did not work just now. Please try again.';}
        if(ok)o.remove();else{g.disabled=false;g.textContent=was;}});
    });o.appendChild(b);}
  document.body.appendChild(o);
}

/* Sk, 8 Dec 2026, 14:05: "on my browser the envelope took 20–30 s and a dead link about 30 s on the spinner." A page
   opened from an invitation link was loading the venue in 3D twice at the same moment: once for the venue's own page
   behind the invitation, which the guest does not see yet, and once for the invitation's own view. On a phone that is
   the heaviest thing the page does. The page's own venue view now waits: it is loaded when the invitation is closed
   (or straight away if the link turned out to open nothing but the page). A dead link, which shows its own page,
   never loads it. Any other address loads the venue at once, as built. */
(function(){
  let byLink=false;try{byLink=!!new URLSearchParams(location.search).get('i');}catch(_){}
  if(!LIVE||!byLink||typeof renderRoom!=='function')return;
  const roomAsBuilt=renderRoom;let held=true,asked=null,seen=false;
  renderRoom=function(){if(held){asked=arguments;return;}return roomAsBuilt.apply(this,arguments);};
  const go=()=>{if(!held)return;held=false;clearInterval(t);if(asked)try{roomAsBuilt.apply(window,asked);}catch(_){}};
  const t=setInterval(()=>{
    const up=!!document.getElementById('ipv'),stopped=!!document.getElementById('linkStop');
    if(up){seen=true;return;}
    if(stopped)return;                       /* a link that opens nothing: its own page is all there is to see */
    if(seen||window.__linkDone)go();         /* the invitation was closed, or there was none after all */
  },300);
})();
