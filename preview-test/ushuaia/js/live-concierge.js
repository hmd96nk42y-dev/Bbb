/* bubl concierge and the guest page (test and live mode). Plumbing only: no screen, button or word is added
   (Sk, 23 Nov 2026). In demo mode this file does nothing.

   1. Signed in from the chat. A button bubl sends in WhatsApp carries a one-time key after the "#" of the address.
      The page hands the key back to bubl once and drops it from the address; bubl answers with the sign-in of the
      guest whose own chat the button was sent to. The page's own start waits for that before it looks at who is
      signed in. A key that was used, is too old, or was never real changes nothing: the guest signs in as today.
      Someone already signed in on this browser stays signed in: the chat never signs anyone out or swaps accounts.
   1b. What the chat already knows goes into the page's own forms (Sk, 24 Nov 2026: "prefill the hold form from the
      chat"). With the sign-in bubl also says who the guest is: their number, and their name and email where it has
      them. The hold form and the invitation's form open with those already in their own boxes, for the guest to
      check or change. The number the guest is signed in on is proven by that sign-in, so it is taken as it is and
      no code is asked for again. (The studio's simulated guests are on numbers no phone can have: without this the
      form could never be passed.) Nothing is added to either form.
   2. Opening from its own address. ?e=<night> opens that night, ?n=<guests> sets the party, and ?tier=<kind of
      table> lights the open tables of that kind the way the build's own budget search lights its matches: by
      recolouring the tables' own details: their glow, and their seats in their section's own colour. Nothing is
      drawn on top. Tables of that kind that are taken or too small for the party are not lit: they look
      unavailable, as they do today. The venue opens on the plan of the section where those tables are (Sk, 24 Nov
      2026; before that, whole and in 3D); the guest picks the exact table there, or any other.
      ?e=<night>&p=<plan> alone (the message a host forwards) opens on the venue for that night.
      ?pick=1 also proposes one table of that kind (Sk, 23 Nov 2026: a table picked for the guest is shown before
      anything is confirmed, to change or to confirm). The table is selected exactly as a tap selects it, with its
      own sheet open: its own button holds it, and closing the sheet and tapping another table changes it. Nothing
      is held by the page itself.
   3. The page's own WhatsApp button is shown again, pointing at bubl's number, once bubl has one. */
(function(){
if(!LIVE)return;
const q=new URLSearchParams(location.search);

/* ---- 1. signed in from the chat ---- */
let chatGuest=null;   /* { phone:'+…', name, email }: who bubl says this page was signed in as; only ever set by that sign-in */
const digits=v=>String(v==null?'':v).replace(/\D/g,'');
const key=BUBL.auth.takeChatKey();   /* already taken out of the address, the moment the page started (engine/api.js) */
const entered=(async()=>{
  if(!key)return false;
  if(await BUBL.auth.phone())return false;
  const r=await BUBL.call('concierge-hooks','web/enter',{key:key});
  const ok=!!(r&&r.ok&&r.session)&&await BUBL.auth.enter(r.session);
  if(ok&&r.guest&&typeof r.guest.phone==='string'&&/^\+\d{5,20}$/.test(r.guest.phone))chatGuest={phone:r.guest.phone,name:typeof r.guest.name==='string'?r.guest.name:'',email:typeof r.guest.email==='string'?r.guest.email:''};
  return ok;
})().catch(()=>false);
const startAsBuilt=window.openGuestLink;
/* The page's own start calls this the moment it has drawn itself. A button from the chat is acted on right there,
   before anything is waited for (Sk, 26 Nov 2026: "open on the picked table straight away"): see fromChat below. */
window.openGuestLink=async function(){try{if(!q.get('i')&&!q.get('v')){early=true;fromChat();}}catch(_){}await entered;return startAsBuilt.apply(this,arguments);};

/* ---- 1b. what the chat already knows goes into the page's own forms ---- */
/* the number this page is signed in on, from the guest's own chat: proven already, so every form takes it as it is */
const parseAsBuilt=BUBL.phone.parse;
BUBL.phone.parse=function(text,dial){
  let r;try{r=parseAsBuilt.apply(this,arguments);}catch(_){r={ok:false,reason:'That does not look like a mobile number. Check it and try again.'};}
  if(!r.ok&&chatGuest){const mine=digits(chatGuest.phone),typed=digits(text);
    if(typed&&(typed===mine||digits(dial)+typed.replace(/^0+/,'')===mine))return {ok:true,e164:chatGuest.phone,country:null};}
  return r;
};
const fill=(el,v)=>{if(el&&v&&!el.value){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));}};
/* the hold form: the build opens it empty; what bubl knows is then put in its own boxes */
const holdFormAsBuilt=window.openGinfo;
if(typeof holdFormAsBuilt==='function')window.openGinfo=function(){
  const r=holdFormAsBuilt.apply(this,arguments);
  /* Sk's retest, 7 Dec 2026: "Form must not prefill a one-word name it then rejects: prefill nothing or the full
     saved name." A name the form itself would refuse (one word, or not a name) is not put in. */
  const wholeName=n=>typeof n==='string'&&typeof nameTwo==='function'&&typeof nameCheck==='function'&&nameTwo(n.trim())&&nameCheck(n.trim())!=='blocked';
  if(chatGuest){if(wholeName(chatGuest.name))fill($('#ginfoName'),chatGuest.name.trim());fill($('#ginfoPhone'),chatGuest.phone);fill($('#ginfoEmail'),chatGuest.email);}
  return r;
};
/* the invitation's form (drawn when an invitation is opened): its country box is set where the number's code is one
   it lists, and the rest of the number goes in the number box */
function fillInvitation(root){
  if(!chatGuest||!root||!root.querySelector)return;
  const tel=root.querySelector('.ip-tel'),cc=root.querySelector('.ip-cc');
  fill(root.querySelector('.ip-name'),chatGuest.name);fill(root.querySelector('.ip-em'),chatGuest.email);
  /* the country goes in the box and the rest of the number beside it, also for a code the box does not list; a
     simulated number shows "+999" in the box (ccPut, live-invite.js). The two boxes always add up to the number. */
  if(tel&&!tel.value&&!(cc&&typeof ccPut==='function'&&ccPut(cc,tel,chatGuest.phone)))fill(tel,chatGuest.phone);
}
try{new MutationObserver(list=>{if(!chatGuest)return;for(const m of list)for(const n of m.addedNodes){if(n.nodeType!==1)continue;
  if((n.matches&&n.matches('.ip-s1'))||(n.querySelector&&n.querySelector('.ip-s1')))fillInvitation(n.closest&&n.closest('#ipv')||n);}}).observe(document.documentElement,{childList:true,subtree:true});}catch(_){}
entered.then(ok=>{if(ok)fillInvitation(document);});

/* ---- 2. the night, the party and the kind of table bubl spoke of ---- */
const want={e:q.get('e'),tier:q.get('tier'),n:parseInt(q.get('n')||'',10),pick:q.get('pick')};
let lit=null,opened=false,early=false,putAt=null;   /* early: acted on at the page's start; putAt: where the page was put then */
/* lit: the kind of table bubl suggested, by the venue's own key */
const litIds=()=>TABLES.filter(t=>t.tier===lit&&!t.req&&tableOpen(t)).map(t=>t.id);
/* the suggestion steps aside once the guest has a table, is buying tickets, or searches by budget themselves */
const litNow=()=>!!lit&&!S.boothId&&!S.tixMode&&!BUD.on&&!BUD.search;
/* The lit tables' own seats also take their section's own colour (Sk, 23 Nov 2026: "right much better"), with the
   seat colouring the venue view already has for public tables; a public table keeps its own colour. The colours are
   the 3D venue's own, read from it: none is written here. */
const postAsBuilt=window.dollPost;
let seatsAsSent={},coloured=false;   /* seatsAsSent: the seat colours the page itself last sent (public tables) */
function litColours(){
  const m={};
  try{const w=dollFrame&&dollFrame.contentWindow;if(!w||!w.TIER||!w.UshVenue)return m;
    const kind={};w.UshVenue.tables.forEach(t=>{kind[t.id]=t.tier;});
    litIds().forEach(id=>{const c=w.TIER[kind[id]]&&w.TIER[kind[id]].c;if(typeof c==='number')m[id]='#'+c.toString(16).padStart(6,'0');});}catch(_){}
  return m;
}
/* The picked table (Sk, 27 Nov 2026, D1: "its own glow in the 'Your pick' green, no ring or cone"; rule 3). The venue
   view already turns a picked or held table's own glow to its "Your pick" green; over it, it also drew a ring and a
   column of light. In test and live mode those two are taken out of the venue view's picture, so only the table's own
   glow says which one is picked. Nothing in the venue view's own file is changed: its two shapes are lifted out of
   its scene from here, each time the venue view is loaded. */
/* Sk, 30 Nov 2026: "Remove the invitation beam, the 'suggest' beam and the public-table beacons. Only a table's own
   glow may highlight it (rule 3); public tables glow in the venue's colour." So the same is done for every shape the
   venue view draws over a table, in the page's venue view and in the invitation's: the ring and column on a picked
   or held table (in the invitation, the beam on the host's table), the ring and beam on the table the team helper
   found, and the ring and column that rose from public tables. What is left is each table's own glow, which the
   venue view already gives: "Your pick" green for a picked, held or host's table, and for a public table the glow it
   has always had, in the colour the build gives public tables. */
function plainPick(){
  document.querySelectorAll('iframe.doll-frame').forEach(f=>{
    try{const w=f.contentWindow;if(!w||!w.selRing||!w.selCol||!w.BEAC)return;
      const out=o=>{if(o&&o.parent)o.parent.remove(o);};
      /* Sk, 7 Dec 2026: "the glow in 3d should be a green beacon". On the invitation the host's table is one small
         glow in a whole venue seen in 3D, so there, and only there, the venue view's own column of light over the
         host's table is left in (the beam his note of 30 Nov took out everywhere). The page's own venue view, the
         helper's table and public tables stay as they were: their own glow only. */
      const beam=f!==dollFrame;
      if(!w.__plainPick){[w.selRing,beam?null:w.selCol,w.BEAC.col,w.BEAC.ring].forEach(out);w.__plainPick=true;}
      /* the helper's ring and beam are made by the venue view the first time it is asked for one: lifted out then */
      (w.spotObjs||[]).forEach(o=>{out(o.r);out(o.c);});
      /* Sk's retest, 7 Dec 2026: "Stage logo in 3D: large cut-off USHUA with a second smaller logo over it. Real logo
         only, shown once." The second one is the stage screen's own "logo slam" visual, which at the drop fills the
         screen with the logo behind the neon sign. The screen plays its flame wall for those bars instead (the
         visual it already alternates with there), so the sign is the one logo on the stage. */
      /* His retest of 23:15: "still doubled… a large cut-off 'USH…' on the stage screen behind the neon sign. Keep only
         the neon sign." That one is the screen's opening visual ("stomp type"), which spells the venue's name letter
         by letter as the show starts, so it is what is on the screen whenever the view has just opened. The screen
         plays its sunrise rays for those bars instead. No visual that writes the name is left on the screen. */
      if(w.SCR&&w.SCR.slam&&w.SCR.flame&&!w.__oneLogo){w.SCR.slam=w.SCR.flame;
        if(w.SCR.stomp&&w.SCR.rays&&w.SCR.cue)w.SCR.stomp=function(x,T,S){return w.SCR.rays(x,T,S,w.SCR.cue(),-1);};
        w.__oneLogo=true;}}catch(_){}
  });
}
window.addEventListener('message',e=>{if(e.data&&e.data.source==='ush-venue')plainPick();},true);
/* The table the team helper found has no beam now, so it is shown by its own glow and seats in the "Your pick" green,
   through the venue view's own colouring of a table (the one public tables use). The green is the venue view's own,
   read from it. A public table keeps its own colour. */
let suggId=null;
/* Sk, 30 Nov 2026: "keep the rule and zoom in on the pointed-out table's section." With the whole venue shown, one
   table's glow is small, so the venue view is asked to move in on the section the table stands in: the same request a
   tap on a section makes, and the one this file already makes for a table picked from the chat. It is asked once, at
   the moment the table is pointed out (the team helper's suggested table; the host's table on an invitation), and never
   again: where the guest takes the venue after that is theirs. The section is the page's own (T(id).sec). Nothing is
   drawn over the venue. */
/* Sk, 8 Dec 2026: "when the venue is shown at any circumstance it is never zoomed in… the entire point is for it to
   show compared to the rest of the venue so zooming in to the area removes the point… and it opens the ui of table
   info before i even choose the table in the section that is terrible." This replaces his rules of 24 and 30 Nov
   (open on the lit section's plan; move in on a table pointed out) and of 23 Nov (propose one table with its sheet
   open). From here the page never moves the venue view in on a section and never opens a table's sheet by itself:
   the venue opens whole, as the view itself opens, the tables bubl spoke of glow in their own colours, and the
   guest taps the one they want. Zooming is only ever the guest's own doing, in the venue view. */
function moveIn(){}
/* The invitation has its own venue view. It says which table is the host's when the view first speaks; the view is
   moved in on that table's section right after, once. If the view has to be loaded again (the phone dropped it) after
   the guest has touched it, it is left as it loads. */
let invTouched=false;
/* Sk, 2 Dec 2026: "Hide the section bar on the invitation." Now that the invitation's venue view is moved in on the
   host's table's section, that view shows its own bar over the plan ("All sections", the section's name, "Right
   side"). On the invitation only, the bar is not shown: the view stays moved in, the host's table glows in its own
   green, and the 3D / Plan switch stays. Nothing in the venue view's own file is changed: the bar is switched off in
   the invitation's copy of the view from here, each time that view is loaded. The page's own venue view keeps its bar. */
function noSectionBar(f){
  try{const d=f.contentDocument;if(!d||!d.head||d.getElementById('no-section-bar'))return;
    const st=d.createElement('style');st.id='no-section-bar';st.textContent='#hud{display:none!important}';d.head.appendChild(st);}catch(_){}
}
window.addEventListener('message',e=>{
  try{if(!e.data||e.data.source!=='ush-venue')return;
    const f=[...document.querySelectorAll('iframe.doll-frame')].find(x=>x.contentWindow===e.source);
    if(!f||f===dollFrame)return;
    noSectionBar(f);
    if(f.__movedIn)return;f.__movedIn=true;
    const w=f.contentWindow;
    ['touchstart','wheel','pointerdown'].forEach(k=>{try{w.addEventListener(k,()=>{invTouched=true;},{passive:true,capture:true});}catch(_){}});
    if(invTouched)return;
    /* Sk, 7 Dec 2026: "The venue view opens in 3D, with the host's table glowing in its own colour (no markers), not
       the zoomed-in plan. Plan button: opens the whole venue plan, wide, not zoomed in on one section. The host's
       table still glows there." So the invitation's view is no longer moved in on the table's section (his rule of
       30 Nov, which he has now changed for the invitation): it opens as the view itself opens, in 3D on the whole
       venue, and its Plan is the whole plan. The table the team helper points out on the main page is still moved in on. */
  }catch(_){}
},true);
function pickGreen(){try{const w=dollFrame.contentWindow;return typeof w.TONE_SEL==='number'?'#'+w.TONE_SEL.toString(16).padStart(6,'0'):null;}catch(_){return null;}}
function seatsNow(){const m=litNow()?litColours():{},g=suggId&&pickGreen();if(g)m[suggId]=g;return Object.assign(m,seatsAsSent);}
window.dollPost=function(m){
  plainPick();
  /* the page never asks the venue view to move in on one section, whichever part of the page asks (the budget search,
     the team helper, a returning guest's view): only "all sections" is passed on. A guest who taps a section inside
     the venue view still moves in, as built: that is theirs to do (Sk, 8 Dec 2026). */
  if(m&&m.cmd==='focus'&&m.zone!=='all')return;
  if(m&&m.cmd==='suggest'){const was=suggId;suggId=m.id||null;const r=postAsBuilt.call(this,m);postAsBuilt.call(this,{cmd:'social',map:seatsNow()});[0,60,250,800].forEach(ms=>setTimeout(plainPick,ms));
    if(suggId&&suggId!==was)moveIn(m2=>postAsBuilt.call(this,m2),suggId);return r;}
  if(m&&m.cmd==='social'){seatsAsSent=m.map||{};if(litNow())coloured=true;if(litNow()||suggId)m=Object.assign({},m,{map:seatsNow()});}
  return postAsBuilt.call(this,m);
};
const syncAsBuilt=window.syncBudget;
window.syncBudget=function(){syncAsBuilt.apply(this,arguments);
  if(litNow()){dollPost({cmd:'budget',on:true,ids:litIds()});dollPost({cmd:'social',map:seatsAsSent});}
  else if(coloured){coloured=false;dollPost({cmd:'social',map:seatsAsSent});}   /* the suggestion stepped aside: the seats go back to their own */
};
/* The "N open" figure beside the night follows the kind of table bubl spoke of (Sk, 27 Nov 2026: the page said "214
   open" while the chat said "46 tables free" for Silver). While that kind is lit, the figure is the open tables of
   that kind for the night, from the same real availability the page already has; it is counted again every time the
   page hears that a table was taken or freed. With no kind lit, or once the suggestion has stepped aside, it is the
   whole venue's, as built. A picked table shows its seats there, as built. */
const ctxAsBuilt=window.updateBkCtx;
window.updateBkCtx=function(){
  const r=ctxAsBuilt.apply(this,arguments);
  try{if(litNow()&&!S.pick){const n=$('#bkOpenN');if(n)n.textContent=String(litIds().length);}}catch(_){}
  return r;
};
/* The venue view can take a while to load on a phone, more so inside the studio's own phone. It is waited for as long
   as five minutes, not thirty seconds: given up on sooner, the page was left at its top with nothing lit and nothing
   proposed (Sk, 24 Nov 2026: the link "landed on Buy tickets / Returning guest"). */
function whenRoomShows(fn){let tries=0;const t=setInterval(()=>{const up=dollReady;   /* the 3D venue has spoken: it is listening */
  if(up||++tries>3000){clearInterval(t);if(up)fn();}},100);}
/* The venue opens on the plan of the section where the lit tables are (Sk, 24 Nov 2026: "open the venue on the lit
   section's plan, not 3D"; before that it opened whole, in 3D at an angle). Where a kind of table sits on both sides,
   it is the side with more of them open; the build's own "other side" chip shows the rest. The plan and the section
   are asked of the venue view exactly as a tap on its "Plan" switch and on a section asks them. */
function litSection(){
  const n={};litIds().forEach(id=>{const t=T(id);if(t)n[t.sec]=(n[t.sec]||0)+1;});
  return Object.keys(n).sort((a,b)=>n[b]-n[a]||a.localeCompare(b))[0]||null;
}
/* The page is put on the venue in one step, not slid there: while the venue view loads the phone is too busy to slide,
   and the guest was left looking at the event's cover until it had finished (Sk, 26 Nov 2026). */
function toVenue(){const a=$('#app'),rc=$('#roomCanvas');if(a&&rc){const top=Math.max(0,rc.offsetTop-150);try{a.scrollTo({top:top,behavior:'instant'});}catch(_){a.scrollTop=top;}putAt=a.scrollTop;}}
/* the venue view has loaded: the page is put on the venue once more, and again when what loads after it has arrived */
function settle(){[0,700,1800,3500].forEach(ms=>setTimeout(()=>{if(!S.boothId&&!S.tixMode&&!moved())toVenue();},ms));}
function showLit(){
  if(!litSection())return;
  settle();   /* the page is put on the venue; the view stays whole (Sk, 8 Dec 2026) */
}
/* The table proposed: the one named if it is still open, or the first open one of the lit kind that fits the party.
   It is shown the way the build's own helper shows a table it found: the venue goes to its section, then the table
   is picked as a tap picks it. Between the two the table is seen glowing where it stands, by the venue view's own
   selection, for a moment: on a phone the table's sheet then covers most of the venue. A guest who taps a table
   themselves in that moment has chosen, and nothing more is proposed. */
function proposed(){const open=litIds().map(T).filter(t=>t&&(!S.party||fits(t,S.party))),sec=litSection();return open.find(t=>t.id===want.pick)||open.find(t=>t.sec===sec)||open[0]||null;}
function propose(){
  /* Sk, 8 Dec 2026, 14:05: "The chat's 'Open the venue' no longer opens the picked table's sheet; the host has to tap
     the section, then the table. Restore it." So: a table the guest picked in the chat (its link names that table)
     is selected on the page and its sheet opens, as before. The venue is still not moved in on its section, and where
     bubl's link names no table (only a kind of table) nothing is picked for the guest and no sheet opens: his note of
     that morning stands for those. */
  if(!want.pick||want.pick==='1')return;
  const t=proposed();if(!t||t.id!==want.pick||S.boothId||!litNow())return;
  const still=()=>!S.boothId&&litNow()&&!S.pick;
  if(!still())return;
  /* The venue view answers a selection by opening the table's sheet at once. For the proposed table that answer
     is held back for a moment (a tap on any other table is not), then given exactly as built. The table is selected
     the moment the venue view listens, and its sheet follows after the same moment as before: there is no other wait
     (Sk, 26 Nov 2026; before that the table was selected 1.4 seconds after the venue view listened). */
  const pickAsBuilt=window.onPick;let done=false;
  const giveBack=()=>{done=true;window.onPick=pickAsBuilt;};
  window.onPick=function(id){if(id===t.id&&!done)return;giveBack();return pickAsBuilt.apply(this,arguments);};
  dollPost({cmd:'select',id:t.id});
  setTimeout(()=>{if(done)return;giveBack();if(still())pickAsBuilt(t.id);},1700);
}
/* Run at the page's start, before the sign-in and the guest's own tables are known: the night, the party and the
   page's place on the venue wait for nothing. (They used to wait for the back end's answer, which the phone could not
   take in until the venue view had finished loading: many seconds on the event's cover.) */
function fromChat(){
  if(opened)return;opened=true;
  if(S.boothId||window.GUEST)return;   /* the guest already has a table, or opened an invitation: the page shows that, as it always does */
  const ev=want.e?EVENTS.find(x=>x.id===want.e):null;
  if(want.e&&!ev)return;   /* a night that is no longer on sale: the page opens as it always does */
  if(ev&&S.ev!==ev){applyEvent(ev);buildEvents();setLbl('#pkDate',ev.short);}
  if(want.n>=2&&want.n<=16&&!S.party){S.party=want.n;$$('.ppill').forEach(p=>p.classList.toggle('sel',p.textContent===String(want.n)));setLbl('#pkParty',String(want.n));if(window.paintGuests)paintGuests();}
  if(want.tier&&TIERS[want.tier]&&!TIERS[want.tier].req)lit=want.tier;
  afterPick();
  /* (until 8 Dec 2026 the venue was turned to the plan here; it now opens as the view itself opens, whole) */
  /* the page goes to the venue at once, while the venue view is still loading: the guest is never left at the top */
  /* and again as the parts of the page above the venue arrive and push it down, for as long as the guest has not
     scrolled the page themselves */
  if(lit||(ev&&q.get('p'))){toVenue();let n=0;const t=setInterval(()=>{if(++n>24||S.boothId||S.tixMode||moved())clearInterval(t);else toVenue();},350);}
  if(lit)whenRoomShows(()=>{if(litNow()){syncBudget();showLit();if(want.pick)propose();}});
  /* The night alone, from the message a host forwards ("Are you in?"): the page opens on the venue for that night
     rather than leaving a friend at the ticket button further up (Sk, 24 Nov 2026). Nothing is lit or proposed. */
  else if(ev&&q.get('p'))whenRoomShows(()=>{settle();});
}
/* the guest has scrolled the page themselves: it is left where they put it. (Told by their own finger, tap or wheel, not by
   where the page is: the page also shifts by itself as the parts above the venue arrive.) */
let touched=false;
['touchmove','wheel','pointerdown'].forEach(k=>{try{window.addEventListener(k,()=>{touched=true;},{passive:true,capture:true});}catch(_){}});
function moved(){return touched;}
const restoreAsBuilt=window.restoreMine;
window.restoreMine=async function(){const r=await restoreAsBuilt.apply(this,arguments);
  try{fromChat();
    /* the guest turned out to have a table already: the page shows that from its top, as it always does */
    if(early&&S.boothId){lit=null;}
    if(early&&S.boothId&&putAt!=null&&!moved()){const a=$('#app');putAt=null;if(a){try{a.scrollTo({top:0,behavior:'instant'});}catch(_){a.scrollTop=0;}}}
  }catch(_){}return r;};

/* ---- 3. the page's own WhatsApp button, pointed at bubl ---- */
bublLine().then(n=>{   /* asked once for the whole page (live-invite.js) */
  const box=$('#waBox');if(!n||!box)return;
  const shown=$('#waNum');if(shown)shown.textContent=BUBL.phone.pretty('+'+n);   /* written the way the page writes every number */
  box.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();try{window.open('https://wa.me/'+n+(typeof _firstWords==='string'&&_firstWords?'?text='+encodeURIComponent(_firstWords):''),'_blank');}catch(_){}toast('Opening WhatsApp');},true);
  /* the button was hidden only because the build's number was a placeholder (live-gates.js): it is offered again */
  const st=document.getElementById('not-yet-css');
  if(st&&NOT_YET&&NOT_YET.whatsapp){const css=st.textContent,i=css.indexOf('{');
    st.textContent=css.slice(0,i).split(',').filter(s=>s.trim()!==NOT_YET.whatsapp).join(',')+css.slice(i);delete NOT_YET.whatsapp;}
},()=>{});
})();
