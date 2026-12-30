// Первый экран: меню, кнопки и комета. Стоит сразу после первого экрана и работает, пока остальная страница ещё едет
const all=(s,root=document)=>Array.from(root.querySelectorAll(s)),one=(s,root=document)=>root.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const phone=matchMedia('(max-width:679px)'),desktop=matchMedia('(min-width:680px)')
const watch=new IntersectionObserver(items=>items.forEach(e=>e.target.classList.toggle('active',e.isIntersecting)))
all('header').forEach(el=>{let b=one('.menu',el),n=one('nav',el);function toggle(show){n.hidden=!show;b.setAttribute('aria-expanded',show)}b.onclick=()=>toggle(n.hidden);n.onclick=()=>toggle(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})})
// Кнопки «перейти к разделу». Если раздел ещё не приехал, прокрутим, как только он появится
document.addEventListener('click',e=>{
 const id=e.target.closest('[data-go]')?.dataset.go;if(!id)return
 const go=()=>document.getElementById(id)?.scrollIntoView({block:'start',inline:'nearest'})
 if(document.readyState==='loading'&&!document.getElementById(id)?.nextElementSibling)document.addEventListener('DOMContentLoaded',go,{once:true});else go()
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

// Движение следует за обычной прокруткой. Координаты в CSS-пикселях.
;(()=>{
const tau=2*Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const into=(y,r)=>clamp((innerHeight-y)/(innerHeight+r))
const rings=[],tracks=[],visible=new Set()
const ro=new ResizeObserver(()=>{dirtySize=true;schedule()})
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
const flights=[],known=new WeakSet()
const observe=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)visible.add(target);else visible.delete(target)
  }
  schedule()
},{rootMargin:'60px 0px'})
const watchEl=(el,type)=>{if(!known.has(el)){known.add(el);tracks.push({el,type});observe.observe(el)}}
// Вызывается дважды: для первого экрана сразу, для остального, когда страница приехала целиком
function scan(){
all('.s11.v1 .sky2').forEach(el=>flights.includes(el)||flights.push(el))
all('.scene.sky0:not(.conversation .scene),.s8.v0 .stat:first-child').forEach(el=>{if(known.has(el))return;known.add(el);orbit(el);observe.observe(el)})
all('.sky1,.sky2').forEach(el=>watchEl(el,'flight'))
all('.s2 .slider').forEach(el=>watchEl(el,'film'))
all('.s3 .steps .step,.s4 .pair,.s5 details,.s5 .demo,.s7 .req,.s10 details').forEach(el=>watchEl(el,'focus'))
all('.s6 .msg').forEach(el=>watchEl(el,'bubble'))
all('.s9 .offer').forEach(el=>watchEl(el,'price'))
all('.s8:not(.v0) .stat:first-child').forEach(el=>watchEl(el,'stat'))
all('.screen,.orbit').forEach(e=>ro.observe(e))
all('.screen').forEach(e=>watch.observe(e))
schedule()
}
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
scan();document.addEventListener('DOMContentLoaded',scan)
})()

// Первый экран показываем целиком: шрифт и луна уже раскрыты, ничего не выскакивает по очереди
;(()=>{
 const moon=new Image(),src=getComputedStyle(one('#start .scene'),':before').backgroundImage.match(/url\("?(data:[^")]+)/)?.[1]
 if(src)moon.src=src
 Promise.all([document.fonts.load('500 20px Inter','Монти Aa1'),document.fonts.load('500 20px Inter','Aa1'),src&&moon.decode()]).catch(()=>{}).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('soon'))))
})()
