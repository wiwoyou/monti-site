// Сколько мест осталось по цене 4900 ₽
const places=47
// Ролик name лежит в m/name.mp4, обложка в m/name.jpg
// На телефоне берём лёгкую копию из m/l/, если она есть
const light=new Set(['bloger', 'business', 'camera-novice-3', 'cut-monti-2', 'mem-full', 'pics-monti-3', 'pics-novice-3', 'subs-monti', 'subs-novice-2', 'two-screens', 'vibe', 'camera-monti', 'cut-before']),phone=matchMedia('(max-width:679px)')
const localMedia=name=>'m/'+(phone.matches&&light.has(name)?'l/':'')+name+'.mp4'

const all=(s,root=document)=>Array.from(root.querySelectorAll(s)),one=(s,root=document)=>root.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const watch=new IntersectionObserver(items=>items.forEach(e=>e.target.classList.toggle('active',e.isIntersecting)))
all('.screen').forEach(e=>watch.observe(e))
all('header').forEach(el=>{let b=one('.menu',el),n=one('nav',el);function toggle(show){n.hidden=!show;b.setAttribute('aria-expanded',show)}b.onclick=()=>toggle(n.hidden);n.onclick=()=>toggle(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})})
all('[data-go]').forEach(b=>b.onclick=()=>{let id=b.dataset.go,dest=document.getElementById(id)||all('.row')[['','start','reels','how','compare','quality','chat','kit','cost','price','faq','finish'].indexOf(id)-1]?.children[b.closest('section').dataset.v];dest?.scrollIntoView({block:'start',inline:'nearest'})})

// Сначала приезжают все обложки по порядку, начиная с тех, что на экране. Ролики ждут, чтобы не отнимать сеть
let calm=false
;(()=>{
 const queue=[...all('video[data-poster]'),...all('img[loading=lazy]')],near=new Set();let busy=0
 const eye=new IntersectionObserver(items=>items.forEach(e=>e.isIntersecting?near.add(e.target):near.delete(e.target)),{rootMargin:'700px 400px'})
 queue.forEach(e=>eye.observe(e))
 const go=()=>{calm=true;focusVideo();updateLoops()}
 function next(){
  while(busy<4&&queue.length){
   const i=Math.max(0,queue.findIndex(e=>near.has(e))),e=queue.splice(i,1)[0],url=e.dataset.poster||e.getAttribute('src')
   busy++;eye.unobserve(e)
   const pic=new Image(),done=()=>{busy--;if(e.dataset.poster)e.poster=url;else e.loading='eager';next()}
   pic.onload=pic.onerror=done;pic.src=url
  }
  if(!queue.length&&!busy&&!calm)go()
 }
 if(document.readyState==='complete')next();else{addEventListener('load',next,{once:true});setTimeout(next,2500)}
 setTimeout(()=>calm||go(),9000)
})()

let playing=null
function pause(v){if(v){v.pause();if(playing===v)playing=null}}
// Ролик ушёл с экрана недокачанным: отпускаем сеть и помним место
function release(v){
 const b=v.buffered,d=v.duration
 if(!v.dataset.loaded||b.length===1&&b.start(0)<.3&&b.end(0)>=d-.3)return
 v.back=v.currentTime;v.removeAttribute('src');delete v.dataset.loaded;v.load()
}
function source(v,full){
 let name=v.dataset.file
 if(name==='mem')name+=full||v.dataset.full?'-full':'-short'
 if(v.dataset.loaded!==name){v.src=localMedia(name);v.dataset.loaded=name;const at=v.back;v.back=0;if(at>.5)v.addEventListener('loadedmetadata',()=>{v.currentTime=at},{once:true})}
 if(full)v.dataset.full='1'
}
async function start(v,sound,full=false){
 if(playing&&playing!==v){const old=playing;pause(old);release(old)}
 playing=v;source(v,full)
 v.muted=!sound;delete v.dataset.stop
 try{await v.play()}catch{if(playing===v&&v.paused)pause(v)}
}
const desktop=matchMedia('(min-width:680px)');const autos=all('.film[data-auto] video,.loop video')
function focusVideo(){
 if(document.hidden)return
 function visible(v){
  let r=v.getBoundingClientRect()
  if(!r.width||r.left< -2||r.right>innerWidth+2||v.closest('.track')&&!v.closest('.current')&&!(desktop.matches&&v.closest('#reels,.info')))return 0
  return Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/Math.min(innerHeight,r.height)
 }
 if(playing){
 if(document.fullscreenElement||playing.webkitDisplayingFullscreen||visible(playing)>.27)return
 const gone=playing;pause(gone);release(gone)
 }
 if(reduce.matches||!calm)return
 const v=autos.find(v=>(!v.closest(".track")||v.closest(".current"))&&!v.dataset.stop&&visible(v)>.57)
 if(v)start(v,false)
}
const icons={
 play:'M7 4L20 12 7 20Z',pause:'M6 4H10V20H6ZM14 4H18V20H14Z',
 audio:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',
 expand:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15'}
function icon(b,key,label){
 if(b.dataset.key===key)return
 b.dataset.key=key;b.setAttribute('aria-label',label)
 b.innerHTML='<svg viewBox="0 0 24 24" fill="'+(['pause','play'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[key]+'"/></svg>'
}
all('.film').forEach(box=>{
 const v=one('video',box),meme=v.dataset.file==='mem'
 one('.sound',box).remove()
 v.loop=box.hasAttribute('data-auto')
 box.insertAdjacentHTML('beforeend','<div class="deck"><input type="range" min="0" max="1000" value="0" aria-label="Перемотка"><div><button></button><output>0:00</output><button></button><button></button></div></div>')
 const [play,sound,expand]=all('button',box),seek=one('input',box),clock=one('output',box)
 const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 let scrub=false
 const update=()=>{
 const t=v.currentTime,d=Number.isFinite(v.duration)?v.duration:0
 if(!scrub)seek.value=d?t/d*1000:0
 seek.style.setProperty('--pos',seek.value/10+'%')
 clock.textContent=time(t)+(d&&box.clientWidth>=210?' / '+time(d):'')
 seek.setAttribute('aria-valuetext',time(t)+' / '+time(d))
 icon(play,v.paused?'play':'pause',v.paused?'Воспроизвести':'Пауза')
 icon(sound,v.muted?'mute':'audio',v.muted?'Включить звук':'Выключить звук')
 box.classList.toggle('waiting',v.paused&&!v.currentTime)
 }
 icon(expand,'expand','На весь экран')
 for(const e of ['loadedmetadata','timeupdate','play','pause','volumechange','ended','seeked','emptied'])v.addEventListener(e,update)
 const toggle=()=>{if(!v.paused){v.dataset.stop='1';pause(v)}else start(v,!v.dataset.loaded||!v.muted||meme&&!v.dataset.full,true)}
 play.onclick=toggle
 v.onclick=()=>{if(meme&&!v.dataset.full)start(v,true,true);else toggle()}
 sound.onclick=()=>{if(!v.dataset.loaded||meme&&!v.dataset.full)start(v,true,true);else v.muted=!v.muted}
 seek.oninput=()=>{
 scrub=true
 const fraction=seek.value/1000
 if(!v.dataset.loaded||meme&&!v.dataset.full){pause(v);v.dataset.stop='1';source(v,true);v.preload='auto';v.load()}
 const apply=()=>{if(Number.isFinite(v.duration))v.currentTime=v.duration*fraction}
 if(v.readyState)apply();else v.addEventListener('loadedmetadata',apply,{once:true})
 update()
 }
 seek.onchange=seek.onpointercancel=seek.onblur=()=>{scrub=false}
 expand.onclick=async()=>{
 if(!v.dataset.loaded||meme&&!v.dataset.full)start(v,true,true)
 if(document.fullscreenElement)return document.exitFullscreen()
 try{if(box.requestFullscreen)await box.requestFullscreen();else v.webkitEnterFullscreen()}catch{v.webkitEnterFullscreen?.()}
 }
 v.addEventListener('ended',()=>{v.dataset.stop='1';pause(v)})
 update()
})


all('.slider').forEach(s=>{let track=one('.track',s),items=[...track.children]
// точек всегда столько, сколько роликов
one('.dots',s).innerHTML=items.map((_,i)=>'<button aria-label="'+(i+1)+'"></button>').join('')
let controls=all('.dots button',s)
function update(){let a=track.getBoundingClientRect(),mid=a.left+a.width/2;let d=items.map(e=>{let b=e.getBoundingClientRect();return Math.abs(b.left+b.width/2-mid)}),idx=d.indexOf(Math.min(...d));if(desktop.matches&&s.closest("#reels"))idx=0;items.forEach((e,i)=>{e.classList.toggle('current',i===idx);controls[i]?.classList.toggle('sel',i===idx)});focusVideo()}
controls.forEach((b,i)=>b.onclick=()=>{let rect=items[i].getBoundingClientRect(),a=track.getBoundingClientRect();track.scrollBy({left:rect.left-a.left+(rect.width-a.width)/2,behavior:reduce.matches?'instant':'smooth'})});track.addEventListener('scroll',update,{passive:true})
new ResizeObserver(()=>{update();updateLoops()}).observe(track);update()
// На компьютере карусель тянется мышью, на телефоне листается пальцем сама
let from=null,moved=false
track.addEventListener('pointerdown',e=>{moved=false;if(e.pointerType==='mouse'&&e.button===0&&!e.target.closest('input,button')&&track.scrollWidth>track.clientWidth+2)from={x:e.clientX,left:track.scrollLeft}})
addEventListener('pointermove',e=>{if(!from)return;const d=e.clientX-from.x;if(!moved&&Math.abs(d)<6)return;moved=true;track.style.scrollSnapType='none';track.style.cursor='grabbing';track.scrollLeft=from.left-d})
const drop=e=>{if(!from)return;const d=e.clientX-from.x,step=items[1]?items[1].offsetLeft-items[0].offsetLeft:1,near=Math.round(from.left/step),go=moved?Math.max(0,Math.min(items.length-1,Math.abs(d)>40?near+Math.max(1,Math.round(Math.abs(d)/step))*(d<0?1:-1):near)):null
 from=null;if(go===null)return;track.style.cursor='';controls[go]?.click();setTimeout(()=>track.style.scrollSnapType='',reduce.matches?0:600)}
addEventListener('pointerup',drop);addEventListener('pointercancel',drop)
track.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true)
track.addEventListener('dragstart',e=>e.preventDefault())
})
addEventListener('scroll',focusVideo,{passive:true});addEventListener('resize',focusVideo);document.addEventListener('visibilitychange',()=>document.hidden?pause(playing):focusVideo());focusVideo()

all('.tabs').forEach(t=>{let buttons=all(':scope>.switch>button',t),panels=all(':scope>.panel',t);buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach((el,k)=>el.setAttribute('aria-pressed',i===k));panels.forEach((p,k)=>p.hidden=k!==i);focusVideo()})})
all('details').forEach(d=>d.addEventListener('toggle',()=>{if(!d.open)all('video',d).forEach(pause);focusVideo()}))

all('.zoom:not([data-shot])').forEach(b=>b.onclick=()=>{let d=document.createElement('dialog');d.innerHTML='<img alt="" src="'+one('img',b).getAttribute('src')+'"><button aria-label="Закрыть">×</button>';document.body.append(d);d.showModal();d.onclick=()=>d.close();d.onclose=()=>d.remove()})

all('.places').forEach(e=>{e.textContent=places;e.closest('.availability').style.setProperty('--left',2*places+'%')})



reduce.addEventListener('change',()=>{if(reduce.matches&&playing?.muted)pause(playing);focusVideo()})



// Движение следует за обычной прокруткой. Координаты в CSS-пикселях.
;(()=>{
const tau=2*Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const into=(y,r)=>clamp((innerHeight-y)/(innerHeight+r))
const rings=[],tracks=[],visible=new Set()
function orbit(el){
  const money=el.classList.contains('stat'),canvas=document.createElement('canvas')
  canvas.className='orbit';canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  el.append(canvas);el.classList.add('orbital')
  const a={el,canvas,ctx,money,turn:money ? .13 : .28,dir:1,reverse:0,velocity:0}
  a.boost=0;a.speed=.08;a.held=false
if(el.closest('.s1')){
 el.removeAttribute('aria-hidden');el.setAttribute('role','button');el.tabIndex=0;el.setAttribute('aria-label','Ускорить комету')
 function kick(){if(reduce.matches)return;a.boost=Math.min(.94,a.boost+.72);schedule()}
 el.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){a.held=true;el.setPointerCapture(e.pointerId);kick()}})
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(evt,()=>a.held=false)
 el.onclick=e=>{if(!e.detail)kick()}
 el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)kick()}}
}

rings.push(a)
  return a
}
function draw(o){
  const {ctx:c,canvas,el,money}=o,w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  const pad=money?20:0,W=w+2*pad,H=h+2*pad
  const dpr=Math.min(devicePixelRatio||1,1.8,Math.max(1,1510/w)),rad=h*.335,tilt=money?-.32:-.355,
    rx=money?w*.48:Math.min(w*.461,h*.61),ry=h*(money ? .412 : .178),
    cx=w*.5-(money?0:h*.011),cy=h*(money ? .50 : .499)
  if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
  }
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
  c.translate(cx+pad,cy+pad);c.rotate(tilt)
  const angle=o.turn*tau
  function glow(x,y,r,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'rgba(255,255,255,'+alpha+')')
    g.addColorStop(.14,'rgba(255,98,171,'+alpha*.88+')')
    g.addColorStop(.43,'rgba(255,98,171,'+alpha*.32+')')
    g.addColorStop(1,'rgba(255,98,171,0)')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Две половины одной орбиты. На дальнем полукруге вычитаем диск луны.
  for(const near of [false,true]){
    c.save()
    if(!near&&!money){
      c.beginPath();c.rect(-w,-h,2*w,2*h);c.moveTo(rad,0);c.arc(0,0,rad,0,tau);c.clip('evenodd')
    }
    const depth=money?1:near?1:.64
    c.beginPath();c.ellipse(0,0,rx,ry,0,near?0:Math.PI,near?Math.PI:tau)
    c.lineWidth=.85;c.strokeStyle='rgba(255,255,255,'+(.34*depth)+')';c.stroke()
    const length=(money?1.00:1.28)+Math.min(.68,Math.abs(o.velocity)*1.3)
    for(const direction of [1,-1]){
      const weight=(direction===1?1-o.reverse:o.reverse)*depth
      if(weight<.003)continue
      const N=56
      let x=0,y=0
      for(let i=N;i>=0;i--){
        const t=i/N,theta=angle-t*direction*length,px=rx*Math.cos(theta),py=ry*Math.sin(theta)
        if(i!==N&&(py>=0)===near){
          const power=(1-t)**1.65*weight
          c.beginPath();c.moveTo(x,y);c.lineTo(px,py)
          c.lineCap='round';c.lineWidth=7*(1-t)+1;c.strokeStyle='rgba(255,98,171,'+power*.11+')';c.stroke()
          c.lineWidth=1.75*(1-t)+.3;c.strokeStyle='rgba(255,98,171,'+power*.96+')';c.stroke()
          if(i%4===0)glow(px,py,13,power*.26)
        }
        x=px;y=py
      }
    }
    if((Math.sin(angle)>=0)===near){
      const x=rx*Math.cos(angle),y=ry*Math.sin(angle)
      glow(x,y,31+Math.min(24,Math.abs(o.velocity)*40),depth*.62);glow(x,y,13,depth)
      c.fillStyle='white';c.beginPath();c.arc(x,y,2.9*depth,0,tau);c.fill()
    }
    c.restore()
  }
}
const flights=all('.s11.v1 .sky2')
const observe=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)visible.add(target);else visible.delete(target)
  }
  schedule()
},{rootMargin:'60px 0px'})
const watchEl=(el,type)=>{if(el){tracks.push({el,type});observe.observe(el)}}
all('.scene.sky0:not(.conversation .scene),.s8.v0 .stat:first-child').forEach(el=>{orbit(el);observe.observe(el)})
all('.sky1,.sky2').forEach(el=>watchEl(el,'flight'))
all('.s2 .slider').forEach(el=>watchEl(el,'film'))
all('.s3 .steps .step,.s4 .pair,.s5 details,.s5 .demo,.s7 .req,.s10 details').forEach(el=>watchEl(el,'focus'))
all('.s6 .msg').forEach(el=>watchEl(el,'bubble'))
all('.s9 .offer').forEach(el=>watchEl(el,'price'))
all('.s8:not(.v0) .stat:first-child').forEach(el=>watchEl(el,'stat'))
let drawnAt=0,dirtySize=true,raf=0,last=0,previous=scrollY,lag=0,dirty=true,lastInput=0
function schedule(){dirty=true;if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function frame(now){
  raf=0
  const dt=last?Math.min((now-last)/1000,.065):.016;last=now
  const still=reduce.matches
  const delta=scrollY-previous;previous=scrollY
  if(delta&&!still){lag=clamp((lag*delta<0?0:lag)+delta,-innerHeight*.45,innerHeight*.45);lastInput=now}
  if(still)lag=0
  const travel=lag*(1-Math.exp(-dt*12));lag-=travel
  let moving=false
  for(const sky of flights){if(!visible.has(sky)||still)continue;moving=true;sky.phase=((sky.phase??.27)+dt/13+Math.abs(travel)/2200)%1;const a=sky.phase;sky.style.setProperty("--flight",(.78*a+.22*a*a).toFixed(4));sky.style.setProperty("--brilliance",Math.min(1,a*8,(1-a)*8).toFixed(3))}
  if(dirty||still){
    const reads=tracks.filter(({el})=>visible.has(el)||still).map(a=>[a,a.el.getBoundingClientRect()])
    for(const [{el,type},rect] of reads){
      if(still){for(const key of ['--pass','--shine','--rise','--flight','--brilliance'])el.style.removeProperty(key);continue}
      const p=into(rect.top,rect.height)
      if(type==='focus'){
        const f=clamp(1-Math.abs(rect.top+Math.min(85,rect.height/2)-innerHeight*.48)/(innerHeight*.33))
        el.style.setProperty('--shine',f.toFixed(3))
      }else if(type==='bubble'){
        const remain=clamp((rect.top-innerHeight*.56)/(innerHeight*.35))
        el.style.setProperty('--rise',(remain*12).toFixed(2)+'px')
      }else el.style.setProperty('--pass',p.toFixed(4))
    }
    dirty=false
  }
  for(const o of rings){
    if(!visible.has(o.el)&&!still){if(dirtySize)draw(o);continue}
    if(still){o.turn=o.money ? .13 : .70;o.reverse=0;o.velocity=0}
    else{
      moving=true
            if(Math.abs(travel)>.55)o.dir=Math.sign(travel)
      const coast=1-clamp(Math.abs(lag)/55)
      const idle=coast*(1+.14*Math.cos(o.turn*tau*2))/(o.money?15:11)
      o.boost=o.held?.64:o.boost*Math.exp(-dt*1.95)
      const aim=clamp(travel/dt/(o.money?1060:840),-1.08,1.08)+o.dir*(idle+o.boost)
      o.speed+=(aim-o.speed)*(1-Math.exp(-dt*(o.boost>.25?12:7)))
      o.turn=(o.turn+o.speed*dt+1)%1
      o.velocity=o.speed

      o.reverse+=((o.dir<0?1:0)-o.reverse)*(1-Math.exp(-dt*18))
    }
    if(!o.money||still||dirtySize||Math.abs(travel)>.2||now-drawnAt>=30)draw(o)
  }
  if(now-drawnAt>=30)drawnAt=now
  dirtySize=false
  if(!still&&(moving||Math.abs(lag)>.1))raf=requestAnimationFrame(frame)
  else{last=0;lag=0}
}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule,{passive:true})
document.addEventListener('visibilitychange',()=>{last=0;previous=scrollY;schedule()})
reduce.addEventListener('change',schedule)
const ro=new ResizeObserver(()=>{dirtySize=true;schedule()})
all('.screen,.orbit').forEach(e=>ro.observe(e))
schedule()
})()





all('.wipe input').forEach(slider=>slider.oninput=()=>slider.parentElement.style.setProperty('--divide',slider.value+'%'))
all('.modes,.editUI').forEach(root=>{
 const buttons=all('.modeKeys button',root)
 const views=all('.view,.zoom',root),copies=all('.copyMode',root)
 buttons.forEach((b,i)=>b.onclick=()=>{
 buttons.forEach((other,k)=>{other.setAttribute('aria-pressed',i===k);if(views[k])views[k].hidden=k!==i;if(copies[k])copies[k].hidden=k!==i})
 root.dataset.mode=i;focusVideo()
 })
})
all('.editUI .zoom').forEach((b,i)=>{
 b.setAttribute('aria-label','Увеличить — '+all('.editUI .modeKeys button')[i].textContent)
 const src=one('img',b)

})
all('.styleStrip button').forEach(b=>b.onclick=()=>{
 const slide=all('.s2 .dots button')[[0,3,1,2][+b.dataset.slide]]
 if(desktop.matches){const item=all(".s2 article")[[0,3,1,2][+b.dataset.slide]];all(".s2 article").forEach(a=>a.classList.toggle("current",a===item));pause(playing);delete one("video",item).dataset.stop}else slide.click();one('.s2 .slider').scrollIntoView({block:'center'})
})
document.addEventListener('visibilitychange',()=>document.body.classList.toggle('sleep',document.hidden))

const symbols=['M12 3V15M7 10L12 15L17 10M3 16V20H21V16','M3 5H21V19H3ZM3 10H21M6 15H10','M3 12A9 9 0 1 1 21 12A9 9 0 1 1 3 12M8 12H16M12 8V16']
all('#kit .install .index').forEach((el,i)=>el.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[i]+'"/></svg>'))

all('[data-shot]').forEach(b=>b.onclick=()=>{
 const d=document.createElement('dialog');d.className='demoDialog'
 const preview=one('.previewEdit',b).cloneNode(true);d.dataset.shot=b.dataset.shot
 d.append(preview);d.insertAdjacentHTML('beforeend','<button aria-label="Закрыть">×</button>')
 document.body.append(d);d.showModal();d.onclick=()=>d.close();d.onclose=()=>d.remove()
})
const navWide=matchMedia('(min-width:960px)')
function layout(){
 const nav=one('#start nav')
 if(!nav)return
 nav.hidden=!navWide.matches;one('#start .menu').setAttribute('aria-expanded','false')
 if(navWide.matches)nav.onclick=null
 else nav.onclick=()=>{nav.hidden=true;one('#start .menu').setAttribute('aria-expanded','false')}
}
layout();navWide.addEventListener('change',layout)
all('#reels article').forEach(item=>one('video',item).addEventListener('play',()=>{
 if(desktop.matches)all('#reels article').forEach(el=>el.classList.toggle('current',el===item))
}))
desktop.addEventListener('change',()=>{one('#reels .track')?.dispatchEvent(new Event('scroll'));focusVideo()})


const guides=all('.guideSteps button'),shots=all('.guide .shot'),shotBox=one('.guide .shots')
const markStep=s=>guides.forEach((b,k)=>b.setAttribute('aria-pressed',k==s))
const showShot=n=>{shots.forEach((s,i)=>s.classList.toggle('on',i===n));markStep(shots[n].dataset.step);const t=one('.shotNext span');if(t){t.textContent=n===shots.length-1?'Посмотреть сначала':n?'Дальше':'Нажимай прямо на экран';t.nextSibling.textContent=n===shots.length-1?'↺':'→'}}
guides.forEach((b,i)=>b.onclick=()=>showShot(shots.findIndex(s=>s.dataset.step==i)))
const nextShot=()=>{showShot((shots.findIndex(s=>s.classList.contains('on'))+1)%shots.length)}
const nextBtn=one('.shotNext');nextBtn.onclick=shotBox.onclick=nextShot;shotBox.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();nextShot()}}
const chatKeys=all('.tgChat .modeKeys button'),chatPlates=all('.tgChat .plate')
chatKeys.forEach((b,i)=>b.onclick=()=>chatKeys.forEach((btn,k)=>{btn.setAttribute('aria-pressed',i===k);chatPlates[k].hidden=k!==i}))
const previews=all('.autoClip video')
const onscreen=new Set()
function updateLoops(){
 for(const v of previews){
  const show=onscreen.has(v)&&v.closest('details').open&&!document.hidden&&!reduce.matches&&(!v.closest('.info')||desktop.matches||v.closest('.current'))
  if(!show){if(!v.paused){v.pause();release(v)}continue}
  if(v.paused&&calm){v.muted=true;v.loop=true;source(v,false);v.play().catch(()=>{})}
 }
}
const loopWatch=new IntersectionObserver(items=>{
 for(const it of items){if(it.isIntersecting&&it.intersectionRatio>.12)onscreen.add(it.target);else onscreen.delete(it.target)}
 updateLoops()
},{threshold:[0,.13,.55]})
previews.forEach(v=>loopWatch.observe(v))
all('#quality details').forEach(el=>el.addEventListener('toggle',updateLoops))
one('#quality .info .track')?.addEventListener('scroll',updateLoops,{passive:true})
reduce.addEventListener('change',updateLoops)
desktop.addEventListener('change',updateLoops)
document.addEventListener('visibilitychange',updateLoops)


const editNear=new IntersectionObserver(items=>{if(items.some(e=>e.isIntersecting)){all('.editUI img').forEach(i=>i.loading='eager');editNear.disconnect()}},{rootMargin:'1400px 0px'})
all('.editUI').forEach(e=>editNear.observe(e))
