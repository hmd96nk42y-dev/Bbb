/* ================= the venue's nights, kinds of table and tables (all from venue.js) ================= */
/* a dated event is one night; a session that repeats every week gives its next dates (SESSION_DATES of them) */
const SESSION_DATES=7;
const EVENTS=(()=>{const out=[],today=new Date();today.setHours(12,0,0,0);
  V.sessions.forEach(s=>{let n=0;for(let i=0;i<70&&n<SESSION_DATES;i++){const d=new Date(today.getTime());d.setDate(d.getDate()+i);if(!s.days.includes(d.getDay()))continue;n++;
    out.push({id:s.id+'@'+fmtDK(d),k:fmtDK(d),short:s.label,head:s.label,tag:'',doors:s.from,lineup:[],about:''});}});
  V.events.forEach(e=>out.push({id:e.id,k:e.date,short:e.short||e.title,head:e.title,tag:e.tag||'',doors:e.doors,lineup:e.lineup||[],about:e.about||''}));
  return out.sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:a.doors<b.doors?-1:1);})();
const KINDS={};V.kinds.forEach(k=>{KINDS[k.key]=k;});
const EXTRA_MAX=V.rules.extraMax||0;
/* a table takes its seats and its minimum from its kind unless the venue gave the table its own */
const TABLES=V.tables.map(a=>{const k=KINDS[a.kind]||{},min=a.minMinor!=null?a.minMinor:k.minMinor;
  return {id:a.id,name:a.name,kind:a.kind,section:a.section||null,x:a.x,z:a.z,orient:a.orient,label:k.label||'',where:k.where||'',
    cap:a.cap||k.cap||0,extra:k.extraMinor||0,min:min==null?null:min,req:!!(a.requestOnly||k.requestOnly||min==null),offers:k.offers||[]};});
const TBY={};TABLES.forEach(t=>TBY[t.id]=t);
const T=id=>TBY[id];
const PLACED=TABLES.filter(t=>t.x!=null&&t.z!=null),UNPLACED=TABLES.filter(t=>t.x==null||t.z==null);
const MAX_PARTY=Math.max(2,...TABLES.map(t=>t.cap+EXTRA_MAX));
function extrasFor(t,p){return Math.max(0,(p||0)-t.cap);}
function minFor(t,p){return t.req?0:t.min+extrasFor(t,p)*t.extra;}
