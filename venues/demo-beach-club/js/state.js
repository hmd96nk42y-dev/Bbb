/* ================= state ================= */
/* This page has one mode: DEMO. Everything a guest does stays on the page; nothing is sent anywhere, and the tables
   shown as taken are simulated (js/demo.js). There is no test or live mode here: a venue that goes on to a test night
   gets the real guest page, which reads BUBL's back end.
   V is the venue: everything venue-specific on this page comes from venue.js, written from the venue's profile. */
const V=window.BUBL_VENUE,CUR=V.currency;
const S={ev:null,date:null,party:null,boothId:null,pick:null};
/* the venue's one colour feeds the build's accent token; text on it is black or white, whichever reads */
(function(){const h=V.accent.replace('#',''),n=parseInt(h.length===3?h.replace(/./g,'$&$&'):h,16),r=n>>16&255,g=n>>8&255,b=n&255,
  r0=document.documentElement.style;r0.setProperty('--acc',V.accent);r0.setProperty('--acc-rgb',r+','+g+','+b);
  r0.setProperty('--on',(.2126*r+.7152*g+.0722*b)/255>.6?'#000':'#fff');})();
