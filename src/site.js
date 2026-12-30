// Сколько мест осталось по цене 4900 ₽
const places=47

// ===== РОЛИКИ =====
// Над каждым роликом лежит картинка: точный кадр, с которого он начнёт двигаться (секунда в data-at).
// Она вшита в страницу, поэтому видна сразу. Ролик грузится под ней и открывается, только когда показал настоящий кадр.
// Ушли с карточки, а ролик не докачан: сверху остаётся его последний кадр, сеть свободна для следующего.
// Классы карточки: live – видно ролик, frozen – видно последний кадр, ready – можно показать кнопки.
const films=all('.film video'),loops=all('.autoClip video'),autos=all('.film[data-auto] video')
const card=v=>v.parentElement,live=v=>card(v).classList.contains('live')
const media=v=>'m/'+(phone.matches&&'light' in v.dataset?'l/':'')+v.dataset.file+'.mp4'
const length=v=>Number.isFinite(v.duration)?v.duration:+v.dataset.dur
let playing=null,ahead=null,blocked=false

// Готовы ли картинки внутри (нужно для экранов, которые открываются по нажатию)
const ready=root=>root?Promise.race([Promise.all(all('img',root).map(i=>{i.loading='eager';return i.decode().catch(()=>{})})),new Promise(r=>setTimeout(r,4000))]):null

all('.film video,.autoClip video').forEach(v=>v.addEventListener('loadedmetadata',()=>{if(v.goal>.03)v.currentTime=v.goal}))
const loaded=[]
function load(v,url){
 if('loaded' in v.dataset)return
 v.dataset.loaded='';v.goal=v.back??+v.dataset.at;v.preload='auto';v.src=url||media(v)
 loaded.push(v);if(loaded.length>9){const old=loaded.find(o=>o!==v&&o!==playing&&o!==ahead&&o.paused);if(old)release(old,true)}
}
// Открыть ролик, когда на экране его нужный кадр
function reveal(v){
 const id=v.turn=(v.turn||0)+1;let first=0
 const open=()=>requestAnimationFrame(()=>{if(v.turn!==id)return;v.began=true;card(v).classList.remove('frozen');card(v).classList.add('live','ready');v.dispatchEvent(new Event('open'))})
 const far=t=>v.seeking||Math.abs(t-v.goal)>.45&&performance.now()-(first||=performance.now())<1500
 // Перемотали на паузе: новых кадров не будет, открываем по окончании перемотки
 v.addEventListener('seeked',function look(){if(v.turn!==id||live(v))return v.removeEventListener('seeked',look);if(v.paused&&v.readyState>1&&!far(v.currentTime))requestAnimationFrame(open)})
 if(v.requestVideoFrameCallback){
  const look=(_,frame)=>{if(v.turn===id)far(frame.mediaTime)?v.requestVideoFrameCallback(look):open()}
  v.requestVideoFrameCallback(look)
 }else{
  const look=()=>{if(v.turn!==id)return v.removeEventListener('timeupdate',look);if(v.readyState>1&&!far(v.currentTime)){v.removeEventListener('timeupdate',look);open()}}
  v.addEventListener('timeupdate',look)
 }
}
// Последний кадр остаётся картинкой поверх ролика
function freeze(v){
 if(!live(v))return true
 if(v.readyState<2||v.seeking||!v.videoWidth)return false
 let c=one('canvas',card(v));if(!c){c=document.createElement('canvas');c.className='vstill';v.before(c)}
 c.width=Math.min(540,v.videoWidth);c.height=Math.round(c.width*v.videoHeight/v.videoWidth)
 try{const x=c.getContext('2d');x.drawImage(v,0,0,c.width,c.height);if(!x.getImageData(c.width>>1,c.height>>1,1,1).data[3])return false}catch{return false}
 card(v).classList.add('frozen');card(v).classList.remove('live');return true
}
const whole=v=>{const b=v.buffered;return b.length===1&&b.start(0)<.3&&b.end(0)>=v.duration-.3}
function release(v,force){
 if(!('loaded' in v.dataset)||!force&&whole(v))return
 const at=v.currentTime;if(!freeze(v))return
 if(v.began)v.back=at
 v.turn=(v.turn||0)+1;v.removeAttribute('src');delete v.dataset.loaded;v.load()
 loaded.splice(loaded.indexOf(v),1);if(ahead===v)ahead=null
}
function pause(v){if(v){v.pause();if(playing===v)playing=null}}
async function start(v,sound){
 if(playing&&playing!==v){const old=playing;pause(old);release(old)}
 if(ahead&&ahead!==v)release(ahead)
 if(ahead===v)ahead=null
 playing=v;delete v.dataset.stop
 // Со звуком первый раз играем с самого начала
 if(sound&&!v.began&&v.back==null){v.back=v.goal=0;if(v.readyState)v.currentTime=0}
 load(v);v.muted=!sound;if(!live(v))reveal(v)
 try{await v.play()}catch(e){
  if(e.name==='NotAllowedError'&&!sound){blocked=true;document.body.classList.add('manual')}
  if(playing===v&&v.paused)pause(v)
 }
 plan()
}
function focusVideo(){
 if(document.hidden)return
 plan()
 function visible(v){
  let r=v.getBoundingClientRect()
  if(!r.width||r.left< -2||r.right>innerWidth+2||v.closest('.track')&&!v.closest('.current')&&!(desktop.matches&&v.closest('#reels,.info')))return 0
  return Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/Math.min(innerHeight,r.height)
 }
 if(playing){
 if(document.fullscreenElement||playing.webkitDisplayingFullscreen||visible(playing)>.27)return
 const gone=playing;pause(gone);release(gone)
 }
 if(reduce.matches||blocked)return
 const v=autos.find(v=>(!v.closest(".track")||v.closest(".current"))&&!v.dataset.stop&&visible(v)>.57)
 if(v)start(v,false)
}

// Короткие ролики без звука крутятся сами. Каждый приезжает целиком, потом играет без остановок
const onscreen=new Set()
const wanted=v=>onscreen.has(v)&&v.closest('details').open&&!document.hidden&&!reduce.matches&&(!v.closest('.info')||desktop.matches||v.closest('.current'))
const bring=v=>v.whole||=fetch(media(v)).then(r=>r.ok?r.blob():Promise.reject()).then(b=>URL.createObjectURL(b)).catch(()=>{v.whole=null})
async function runLoop(v){
 const url=await bring(v);if(!url||!wanted(v)||!v.paused)return
 load(v,url);v.muted=v.loop=true;if(!live(v))reveal(v)
 v.play().catch(()=>{})
}
function updateLoops(){for(const v of loops)if(!wanted(v))v.paused||v.pause();else if(v.paused)runLoop(v);plan()}
const loopWatch=new IntersectionObserver(items=>{
 for(const it of items){if(it.isIntersecting&&it.intersectionRatio>.12)onscreen.add(it.target);else onscreen.delete(it.target)}
 updateLoops()
},{threshold:[0,.13,.55]})

// Safari иногда замирает после перемотки или в конце круга, хотя считает, что играет: подталкиваем
setInterval(()=>{
 for(const v of loaded){
  const t=v.currentTime,stuck=!v.paused&&!v.seeking&&v.readyState>2&&t===v.last
  v.last=t;if(!stuck){v.still=0;continue}
  if(++v.still<2)continue
  v.still=0
  if(v.loop&&t>length(v)-.2)v.currentTime=0
  else{v.pause();v.play().catch(()=>{})}
 }
},300)

// Следующий ролик подкачиваем заранее, по одному и только когда тому, что играет, хватает запаса
let planned=0
const enough=v=>{if(!v)return true;const t=v.currentTime,b=v.buffered,end=Math.min(t+10,length(v)-.3);for(let i=0;i<b.length;i++)if(b.start(i)<=t+.1&&b.end(i)>=end)return true;return false}
function plan(){if(!planned)planned=setTimeout(()=>{planned=0;next()},350)}
function next(){
 if(document.hidden||reduce.matches||navigator.connection?.saveData||!enough(playing)||ahead&&!enough(ahead)||next.busy)return
 const near=v=>{const r=v.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight*2.4}
 const beside=v=>{const t=v.closest('.track');if(!t)return true;const k=[...t.children],i=k.findIndex(e=>e.classList.contains('current')),n=k.findIndex(e=>e.contains(v));return n===i||n===i+1||desktop.matches&&!!v.closest('.info')}
 const v=[...films,...loops].find(v=>!('loaded' in v.dataset)&&!v.whole&&v.closest('details')?.open!==false&&near(v)&&beside(v))
 if(!v)return
 if(loops.includes(v)){next.busy=true;bring(v).then(url=>{next.busy=false;if(url)plan()});return}
 ahead=v;load(v)
}
films.forEach(v=>['progress','canplaythrough'].forEach(e=>v.addEventListener(e,plan)))

const icons={
 play:'M7 4L20 12 7 20Z',pause:'M6 4H10V20H6ZM14 4H18V20H14Z',
 audio:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15'}
function icon(b,key,label){
 if(b.dataset.key===key)return
 b.dataset.key=key;b.setAttribute('aria-label',label)
 b.innerHTML='<svg viewBox="0 0 24 24" fill="'+(['pause','play'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[key]+'"/></svg>'
}
films.forEach(v=>{
 const box=card(v)
 v.loop=box.hasAttribute('data-auto')
 const [play,sound,expand]=all('button',box),seek=one('input',box),clock=one('output',box)
 const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 let scrub=false
 const update=()=>{
 const on=live(v),t=on?v.currentTime:v.back||0,d=length(v),wide=box.clientWidth>=210
 if(!scrub)seek.value=d?t/d*1000:0
 seek.style.setProperty('--pos',seek.value/10+'%')
 clock.textContent=wide?time(t)+' / '+time(d):time(v.began?t:d)
 seek.setAttribute('aria-valuetext',time(t)+' / '+time(d))
 const run=on&&!v.paused
 icon(play,run?'pause':'play',run?'Пауза':'Воспроизвести')
 icon(sound,v.muted?'mute':'audio',v.muted?'Включить звук':'Выключить звук')
 box.classList.toggle('waiting',!v.began)
 }
 for(const e of ['open','loadedmetadata','timeupdate','play','pause','volumechange','ended','seeked','emptied'])v.addEventListener(e,update)
 const ask=()=>{box.classList.add('asked','ready');start(v,true)}
 const toggle=()=>{
  if(live(v)&&!v.paused){v.dataset.stop='1';pause(v)}
  else if(live(v))start(v,!v.muted)
  else ask()
 }
 play.onclick=v.onclick=toggle
 sound.onclick=()=>{if(live(v))v.muted=!v.muted;else ask()}
 seek.oninput=()=>{
 scrub=true
 const at=length(v)*seek.value/1000
 if(!live(v)){if(!('loaded' in v.dataset)){pause(v);v.dataset.stop='1'}v.back=v.goal=at;load(v);reveal(v)}
 if(v.readyState)v.currentTime=at
 update()
 }
 seek.onchange=seek.onpointercancel=seek.onblur=()=>{scrub=false}
 expand.onclick=async()=>{
 if(!live(v))ask()
 if(document.fullscreenElement)return document.exitFullscreen()
 try{if(box.requestFullscreen)await box.requestFullscreen();else v.webkitEnterFullscreen()}catch{v.webkitEnterFullscreen?.()}
 }
 v.addEventListener('ended',()=>{v.dataset.stop='1';pause(v)})
 new ResizeObserver(update).observe(box)
})

onCard=()=>{focusVideo();updateLoops()};sliders()
addEventListener('scroll',focusVideo,{passive:true});addEventListener('resize',focusVideo);document.addEventListener('visibilitychange',()=>document.hidden?pause(playing):focusVideo());addEventListener('pageshow',()=>{focusVideo();updateLoops()})

all('.tabs').forEach(t=>{let buttons=all(':scope>.switch>button',t),panels=all(':scope>.panel',t);buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach((el,k)=>el.setAttribute('aria-pressed',i===k));panels.forEach((p,k)=>p.hidden=k!==i);focusVideo()})})
all('details').forEach(d=>d.addEventListener('toggle',()=>{if(!d.open)all('video',d).forEach(pause);focusVideo()}))

all('.zoom:not([data-shot])').forEach(b=>b.onclick=()=>{let d=document.createElement('dialog');d.innerHTML='<img alt="" src="'+one('img',b).getAttribute('src')+'"><button aria-label="Закрыть">×</button>';document.body.append(d);d.showModal();d.onclick=()=>d.close();d.onclose=()=>d.remove()})

all('.places').forEach(e=>{e.textContent=places;e.closest('.availability').style.setProperty('--left',2*places+'%')})

reduce.addEventListener('change',()=>{if(reduce.matches&&playing?.muted)pause(playing);focusVideo()})

all('.wipe input').forEach(slider=>slider.oninput=()=>slider.parentElement.style.setProperty('--divide',slider.value+'%'))
all('.modes,.editUI').forEach(root=>{
 const buttons=all('.modeKeys button',root)
 const views=all('.view,.zoom',root),copies=all('.copyMode',root)
 buttons.forEach((b,i)=>b.onclick=async()=>{
 root.want=i;await ready(views[i]);if(root.want!==i)return
 buttons.forEach((other,k)=>{other.setAttribute('aria-pressed',i===k);if(views[k])views[k].hidden=k!==i;if(copies[k])copies[k].hidden=k!==i})
 root.dataset.mode=i;focusVideo()
 })
})
all('.editUI .zoom').forEach((b,i)=>b.setAttribute('aria-label','Увеличить — '+all('.editUI .modeKeys button')[i].textContent))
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
all('#reels article').forEach(item=>one('video',item).addEventListener('play',()=>{
 if(desktop.matches)all('#reels article').forEach(el=>el.classList.toggle('current',el===item))
}))
desktop.addEventListener('change',()=>{one('#reels .track')?.dispatchEvent(new Event('scroll'));focusVideo()})

const guides=all('.guide .modeKeys button'),shots=all('.guide .shot'),shotBox=one('.guide .shots')
const markStep=s=>guides.forEach((b,k)=>b.setAttribute('aria-pressed',k==s))
let wantShot=0
const showShot=async n=>{wantShot=n;await ready(shots[n]);if(wantShot!==n)return;shots.forEach((s,i)=>s.classList.toggle('on',i===n));markStep(shots[n].dataset.step)}
guides.forEach((b,i)=>b.onclick=()=>showShot(shots.findIndex(s=>s.dataset.step==i)))
const nextShot=()=>{showShot((shots.findIndex(s=>s.classList.contains('on'))+1)%shots.length)}
shotBox.onclick=nextShot;shotBox.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();nextShot()}}
const chatKeys=all('.tgChat .modeKeys button'),chatPlates=all('.tgChat .plate')
chatKeys.forEach((b,i)=>b.onclick=()=>chatKeys.forEach((btn,k)=>{btn.setAttribute('aria-pressed',i===k);chatPlates[k].hidden=k!==i}))
loops.forEach(v=>loopWatch.observe(v))
all('#quality details').forEach(el=>el.addEventListener('toggle',updateLoops))
one('#quality .info .track')?.addEventListener('scroll',updateLoops,{passive:true})
reduce.addEventListener('change',updateLoops)
desktop.addEventListener('change',updateLoops)
document.addEventListener('visibilitychange',updateLoops)

// Экраны, спрятанные под кнопками, едут, когда первому ролику хватает запаса или раздел уже близко, чтобы нажатие открывало готовую картинку
let hiddenPics=setInterval(()=>{
 if(!(playing&&live(playing)&&enough(playing))&&one('#kit').getBoundingClientRect().top>innerHeight*3&&performance.now()<15000)return
 clearInterval(hiddenPics);all('img[loading=lazy]').forEach(i=>i.loading='eager')
},400)
document.body.classList.add('whole')
focusVideo()
