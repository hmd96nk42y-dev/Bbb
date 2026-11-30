/* ================= socials ================= */
const SOC=[
  {mark:true,name:'Ushua\u00efa Dubai',handle:'@ushuaiadubai',role:'Venue',bg:'#E2422C',fg:'#fff'},
  {init:'+*',name:'The Ushua\u00efa team',handle:'@ushuaiadubai',role:'Tables',bg:'#141418',fg:'#fff'}
];
/* The venue's own row carries Ushuaïa's real mark, not a letter standing in for it (CLAUDE.md rule 2; Sk, 30 Nov 2026):
   the hummingbird of the logo itself, from the same traced vector the page's logo is drawn with (logo.js), at rest,
   in the row's own colours. Nothing is redrawn. */
function socMark(fg){const L=LOGO_V,B=L.bb;
  return `<svg viewBox="${B[0]} ${B[1]} ${B[2]-B[0]} ${B[3]-B[1]}" role="img" aria-label="Ushua\u00efa" style="display:block;width:60%;height:60%"><path fill="${fg}" fill-rule="evenodd" d="${L.bird}"/><path fill="${fg}" fill-rule="evenodd" d="${L.wing}"/></svg>`;}
function buildSocials(){const L=$('#socList');L.innerHTML='';SOC.forEach(a=>{const c=ce('div','soc-card',`<div class="soc-av" style="background:${a.bg};color:${a.fg}">${a.mark?socMark(a.fg):a.init}</div><div class="soc-body"><div class="soc-name">${a.name}</div><div class="soc-handle">${a.handle}</div></div><div class="soc-right">${a.role?`<div class="soc-followers">${a.role}</div><div class="soc-flabel">at Ushuaïa</div>`:`<div class="soc-followers">${a.followers}</div><div class="soc-flabel">followers</div>`}<button class="soc-follow" type="button">Follow</button></div>`);
  const b=$('.soc-follow',c);b.addEventListener('click',e=>{e.stopPropagation();const on=b.classList.toggle('ing');b.textContent=on?'Following':'Follow';toast(on?`Following ${a.handle}`:`Unfollowed ${a.handle}`);});
  c.addEventListener('click',()=>toast(`Opening ${a.handle} on Instagram`));L.appendChild(c);});}
$('#rsLocked').addEventListener('click',()=>toast('Your crowd unlocks with your CA'));
