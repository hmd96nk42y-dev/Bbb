/* What this page does not offer yet in test and live mode.
   CLAUDE.md rule 5: the page only offers what BUBL really does. Each line below is a part of Sk's design whose back end
   is not wired yet. In test and live mode it is hidden, not faked. In demo mode nothing here applies: the page behaves
   exactly as the build does. As each part is wired, its line comes out of this file. */
const NOT_YET=LIVE?{
  /* the menu and pre-orders: Ushuaïa's menu is not in its profile (DECISIONS question 57). The invitation shows a
     copy of the page's two tiles, without their ids: its "Menu" tile is hidden with the page's (Sk, 27 Nov 2026, D8) */
  menu:'#menuBtn,.ip-acts .vact.menu,#tsMenu,#msPre,.hn-acts [data-go="menu"],#msNote',
  interested:'.ip-int',                                    /* the Interested wall inside an invitation: its "Invite" needs messaging (step 11). The wall on the page is real */
  member:'#vPriv',                                         /* the Backstage List's privileges: nothing real feeds them yet. "Access your experience" itself is real */
  whatsapp:'#waBox',                                       /* the venue's WhatsApp line: the build's number is a placeholder */
  follow:'.soc-follow',                                    /* "Follow" only showed a message; it does nothing real yet */
  decisions:'#tabDec',                                     /* nudge the rest, arrival reminder: messaging is step 11 */
  sms:'#sSMS,#smsForm',                                    /* sending the invite by SMS from the page: messaging is step 11 */
  crowd:'#rsLocked',                                       /* "Your crowd": the matchmaking brain is not built */
  spent:'#minSpend>.sec-hd,#minSpend .ms-nums,#msBar,#msOver,#msNote,#msPre,#hostBlock .vp-stats>div:nth-child(3)'   /* spend toward the minimum: needs pre-orders or the POS; a nought is never shown in its place. The table votes in the same section are real */
}:null;
if(NOT_YET){const st=document.createElement('style');st.id='not-yet-css';st.textContent=Object.keys(NOT_YET).map(k=>NOT_YET[k]).join(',')+'{display:none!important}'
  +'.ip-preview .ip-claimbtn,.ip-preview .ip-claim{display:none!important}'   /* the host previewing their invitation has nothing to claim */
  /* "Browse the menu" is not offered yet, so the table sheet's row of two buttons has one: it takes the whole row, on
     one line (Sk, 26 Nov 2026: "'Hold this table' is half width and wraps onto two lines") */
  +'#tsMenu+#tsHold{grid-column:1/-1;white-space:nowrap}'
  /* the page's header hides what scrolls beneath it: the page's own black, with a short fade at its lower edge
     (Sk, 26 Nov 2026: "the web header lets content show through"). No new colour. */
  +'.hdr{background:linear-gradient(180deg,#000 86%,rgba(0,0,0,0))}'
  /* the strip under the header ("Gold L1 · Gold, AED 10,000 minimum · 10 seats") was cut off by the header while a
     sheet was open over the page: it is not shown while a sheet is open, and is back when the sheet closes (Sk, 27 Nov
     2026, D2). It keeps its place, so nothing on the page moves. */
  +'body:has(.msh.on) #bkCtx{visibility:hidden}'
  /* "Hold this table" stays at the bottom of the table's sheet while the rest of the sheet scrolls above it: on a
     short screen the sheet is taller than the screen and the button was below its edge (Sk, 27 Nov 2026, D6). Nothing
     else in the sheet changes: the row keeps its place and its spacing, on the sheet's own black. */
  +'#tsBody:has(>.ts-acts:last-child){padding-bottom:0}'   /* the space under the row is now the row's own, below */
  +'#tsBody>.ts-acts:last-child{position:sticky;bottom:0;z-index:1;margin:0;padding:10px 0 calc(18px + var(--sab));background:#0B0B0D}';
  document.head.appendChild(st);}
/* the same question, for code: is this part offered here? (always yes in demo) */
const offered=k=>!NOT_YET||!(k in NOT_YET);
