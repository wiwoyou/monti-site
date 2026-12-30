// Карусели. Стоит сразу после раздела с роликами, чтобы его можно было листать, пока остальное едет
let onCard=()=>{} // сюда встанет запуск роликов
const slid=new WeakSet()
function sliders(){all('.slider').forEach(s=>{if(slid.has(s))return;slid.add(s)
let track=one('.track',s),items=[...track.children]
// точек всегда столько, сколько роликов
const dots=one('.dots',s);if(dots.children.length!==items.length)dots.innerHTML=items.map((_,i)=>'<button aria-label="'+(i+1)+'"></button>').join('')
let controls=all('.dots button',s)
function update(){let a=track.getBoundingClientRect(),mid=a.left+a.width/2;let d=items.map(e=>{let b=e.getBoundingClientRect();return Math.abs(b.left+b.width/2-mid)}),idx=d.indexOf(Math.min(...d));if(desktop.matches&&s.closest("#reels"))idx=0;items.forEach((e,i)=>{e.classList.toggle('current',i===idx);controls[i]?.classList.toggle('sel',i===idx)});onCard()}
controls.forEach((b,i)=>b.onclick=()=>{let rect=items[i].getBoundingClientRect(),a=track.getBoundingClientRect();track.scrollBy({left:rect.left-a.left+(rect.width-a.width)/2,behavior:reduce.matches?'instant':'smooth'})});track.addEventListener('scroll',update,{passive:true})
new ResizeObserver(()=>{update()}).observe(track);update()
// На компьютере карусель тянется мышью, на телефоне листается пальцем сама
let from=null,moved=false
track.addEventListener('pointerdown',e=>{moved=false;if(e.pointerType==='mouse'&&e.button===0&&!e.target.closest('input,button')&&track.scrollWidth>track.clientWidth+2)from={x:e.clientX,left:track.scrollLeft}})
addEventListener('pointermove',e=>{if(!from)return;const d=e.clientX-from.x;if(!moved&&Math.abs(d)<6)return;moved=true;track.style.scrollSnapType='none';track.style.cursor='grabbing';track.scrollLeft=from.left-d})
const drop=e=>{if(!from)return;const d=e.clientX-from.x,step=items[1]?items[1].offsetLeft-items[0].offsetLeft:1,near=Math.round(from.left/step),go=moved?Math.max(0,Math.min(items.length-1,Math.abs(d)>40?near+Math.max(1,Math.round(Math.abs(d)/step))*(d<0?1:-1):near)):null
 from=null;if(go===null)return;track.style.cursor='';controls[go]?.click();setTimeout(()=>track.style.scrollSnapType='',reduce.matches?0:600)}
addEventListener('pointerup',drop);addEventListener('pointercancel',drop)
track.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true)
track.addEventListener('dragstart',e=>e.preventDefault())
})}
sliders()
