/* ================= the one place a simulated figure comes from =================
   DEMO only. Which tables are taken on a night, how many guests sit at them and what they add up to are worked out
   from the venue's own tables and prices and a fixed seed (the venue's web name, the night, the table): the same
   venue and night always give the same figures, and no figure is typed in anywhere. Amounts stay whole minor units.
   Nothing here may be used outside a page that says DEMO. */
(function(root){
  'use strict';
  /* the build's own hash, then stirred (the stirring its night-art seed uses), so tables with neighbouring names do not all fall the same way */
  function h32(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;
    h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return (h^(h>>>16))>>>0;}
  var TAKEN_PCT=45;   /* the build's own stand-in share for a table of no particular kind */
  function taken(seed,night,table){return h32(seed+'|'+night+'|'+table.id)%100<TAKEN_PCT;}
  function party(seed,night,table){var cap=table.cap||2;return cap<=2?cap:2+h32('p|'+seed+'|'+night+'|'+table.id)%(cap-1);}
  /* one night: the tables taken, guests at them, and their minimums added up */
  function night(seed,nightId,tables){
    var ids=[],guests=0,takings=0;
    tables.forEach(function(t){if(!taken(seed,nightId,t))return;ids.push(t.id);guests+=party(seed,nightId,t);
      if(typeof t.min==='number'){if(!Number.isSafeInteger(t.min))throw new Error('A minimum must be whole minor units.');takings+=t.min;}});
    return {takenIds:ids,booked:ids.length,tables:tables.length,pct:tables.length?Math.round(ids.length/tables.length*100):0,guests:guests,takingsMinor:takings};
  }
  var api={taken:taken,party:party,night:night};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BUBL_DEMO=api;
})(typeof globalThis!=='undefined'?globalThis:this);
