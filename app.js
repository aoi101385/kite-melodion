'use strict'
const $=id=>document.getElementById(id)
let data,events=[],total,t,run=false,last,ctx,beat,current,score=0,finished=false,voice
const held=new Map(),keys={},pos={},white=[57,59,60,62,64,65,67,69,71,72,74,76,77],black=[58,61,63,66,68,70,73,75]
const name=n=>['ど','ど','れ','れ','み','ふぁ','ふぁ','そ','そ','ら','し','し'][n%12]
const pitch=n=>'<em class="'+(n<60?'low':n>=72?'high':'mid')+'">'+name(n)+'</em>'
const show=n=>(n<60?'ひくい ':n>=72?'たかい ':'')+name(n)+(black.includes(n)?'（くろ）':'')
const sec=()=>60/Math.min(200,Math.max(40,+$('bpm').value||100))*100/parseInt($('speed').value)
function sound(){
 try{
 if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();ctx.onstatechange=status}
 ctx.resume().then(status).catch(error);status()
 }catch(e){error(e)}
}
function status(){$('audio').textContent='おと '+ctx.state+(ctx.state==='running'?' ✓':' ・ おとテストを おしてね')}
function error(e){$('audio').textContent='音声エラー '+e.message}
function tone(hz,len=30,click=false){
 if(!ctx)return ()=>{}
 const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime
 o.frequency.value=hz;o.type=click?'sine':'triangle';o.connect(g);g.connect(ctx.destination)
 g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.16,a+.008);g.gain.setTargetAtTime(0,a+len,.012)
 o.start();o.stop(a+len+.08)
 return ()=>{let b=ctx.currentTime;g.gain.cancelScheduledValues(b);g.gain.setTargetAtTime(0,b,.008);o.stop(b+.05)}
}
const play=(n,d)=>tone(440*2**((n-69)/12),d)
$('test').onclick=()=>{sound();play(69,.55)}
function star(s){$('stars').textContent='⭐ '+ ++score}
function release(id){
 const h=held.get(id);if(!h)return
 h.stop();h.el.classList.remove('down');held.delete(id)
}
function press(e,n){
 e.preventDefault();sound()
 let el=e.currentTarget;el.setPointerCapture(e.pointerId);el.classList.add('down')
 let h={el,stop:n?play(n):tone(520,.08)};held.set(e.pointerId,h)
 if(!run||t<0)return
 let x=events.filter(x=>x.n&&!x.hit&&x.n===n&&Math.abs(x.at-t)<=Math.min(.36,.24/sec())).sort((a,b)=>Math.abs(a.at-t)-Math.abs(b.at-t))[0]
 if(!x)return
 x.hit=true;if(n)h.e=x;star('ぴったり！')
}
function bind(el,n){
 el.onpointerdown=e=>press(e,n)
 el.onlostpointercapture=el.onpointerup=el.onpointercancel=e=>release(e.pointerId)
 el.oncontextmenu=e=>e.preventDefault()
}
for(const n of [...white,...black]){
 let b=document.createElement('button'),dark=black.includes(n)
 pos[n]=(white.filter(v=>v<n).length+(dark?0:.5))*100/white.length
 if(dark){b.className='black';b.style.left=pos[n]-2.7+'%';b.style.width='5.4%'}
 else $('road').append(document.createElement('i'))
 b.innerHTML='<span>'+(dark?'くろ<br>':'')+pitch(n)+'</span>';b.ariaLabel=show(n);keys[n]=b;$('keys').append(b);bind(b,n)
}
function pause(){
 document.body.classList.remove("live");run=false;voice?.();voice=null;for(let id of held.keys())release(id)
 $('go').textContent='▶ つづき';current=null
}
function reset(){
 pause();events=[];total=0;t=-4;beat=-5;finished=false;score=0
 $('stars').textContent='⭐ 0';$('go').textContent='▶ スタート'
 for(let part of $('part').value)data[part].forEach(([n,d,f],i)=>{
 if(part==='E'&&(i===5||i===11))d=+$('beats').value-1
 if(part==='E'&&i===20)d=+$('endnote').value
 events.push({n,d,f,at:total,part});total+=d
 })
 $('road').querySelectorAll('b').forEach(b=>b.remove())
 frame()
}
const digits=document.querySelectorAll('#rightHand g')
let previousHint=''
function point(f,label){
 if(previousHint===label+f)return
 previousHint=label+f
 digits.forEach((g,i)=>g.classList.toggle('active',i+1===f))
 $('hint').textContent=label
 $('finger').textContent=f?f+'　'+['','おやゆび','ひとさしゆび','なかゆび','くすりゆび','こゆび'][f]:''
}
const tickBox=$('tick'),metroButton=$('metro')
function syncTick(){
 metroButton.setAttribute('aria-pressed',String(tickBox.checked))
 metroButton.textContent='カチカチ '+(tickBox.checked?'ON':'OFF')
 try{localStorage.setItem('kiteTick',String(tickBox.checked))}catch{}
}
try{tickBox.checked=localStorage.getItem('kiteTick')!=='false'}catch{}
syncTick()
tickBox.onchange=syncTick
metroButton.onclick=()=>{tickBox.checked=!tickBox.checked;syncTick()}
const modelBox=$('model'),exampleButton=$('example')
function syncModel(){
 const on=modelBox.checked
 exampleButton.setAttribute('aria-pressed',String(on))
 exampleButton.textContent='おてほん '+(on?'ON':'OFF')
 if(!on){voice?.();voice=null}
 else if(run&&current?.n&&!voice)voice=play(current.n,Math.max(.01,(current.at+current.d-t)*sec()*.98))
 try{localStorage.setItem('kiteModel',String(on))}catch{}
}
try{modelBox.checked=localStorage.getItem('kiteModel')!=='false'}catch{}
syncModel()
modelBox.onchange=syncModel
exampleButton.onclick=()=>{modelBox.checked=!modelBox.checked;syncModel()}
let lineStart=null
function sing(x){
 const idx=x?events.indexOf(x):events.length-1
 const start=Math.floor(idx/6)*6
 if(lineStart!==events[start]){
  lineStart=events[start]
  $('lyrics').replaceChildren(...events.slice(start,start+8).map(v=>{
   const word=document.createElement('span')
   word.innerHTML=v.n?pitch(v.n)+(v.d>=1.5?'ー':''):'おやすみ'
   if(!v.n)word.className='rest'
   word.setAttribute('aria-label',v.n?show(v.n):'おやすみ')
   word.dataset.note=black.includes(v.n)?'くろ':''
   return word
  }))
 }
 Array.from($('lyrics').children).forEach((word,j)=>{
  const v=events[start+j]
  const state=!x||v.at+v.d<=t?'past':t>=v.at?'now':'future'
  if(word.dataset.state!==state)word.dataset.state=state
  if(state==='now')word.style.setProperty('--fill',Math.min(100,(t-v.at)*100/v.d)+'%')
 })
}
function frame(){
 let now=performance.now()
 if(run)t+=(now-last)/1000/sec()
 last=now
 if(t>=total){
 if($('loop').checked){reset();start();return}
 $('road').style.removeProperty('--spark');pause();sing(null);finished=true;star('さいごまで できた！');$('cue').textContent='はなまる！';$('go').textContent='▶ もういちど';$('bar').value=1
 Object.values(keys).forEach(b=>b.classList.remove('on'));point(0,'できた！');$('road').querySelectorAll('b').forEach(b=>b.remove());return
 }
 let x=events.find(v=>v.at+v.d>t),pre=t<0
 sing(x)
 if(run&&beat!==Math.floor(t)){
 beat=Math.floor(t);if($('tick').checked)tone(beat%4===0?1250:820,.045,true)
 }
 if(run&&!pre&&x!==current){
 voice?.();voice=null;if($('model').checked&&x.n)voice=play(x.n,(x.at+x.d-t)*sec()*.98)
 current=x
 }
 let next=events.find(v=>v.at>t&&v.n)
 let guide=pre||!x.n?next:x

 $('cue').innerHTML=pre?(run?Math.ceil(-t):'ようい！'):!x.n?'おやすみ '+Math.ceil(x.at+x.d-t):pitch(x.n)+(black.includes(x.n)?'（くろ）':'')
 point(guide?.f||0,!guide?'おやすみ':pre||!x.n?'つぎの ゆび':'みぎて')
 $('bar').value=Math.max(0,t/total)
 $('road').style.setProperty('--spark',!pre&&x.n?(pos[x.n])+'%':'-30%')
 for(let n in keys)keys[n].classList.toggle('on',!pre&&x.n===+n)
 const view=!run&&t===-4?-.45:t;for(let v of events){
 if(!v.n)continue
 if(v.at-view>4.01||v.at+v.d<=t){v.block?.remove();v.block=null;continue}
 if(!v.block){
 let b=v.block=document.createElement('b');$('road').append(b)
 let dark=black.includes(v.n),w=dark?5.4:7
 b.className=dark?'dark':''
 b.style.width=w+'%';b.style.left=(pos[v.n])-w/2+'%'
 b.style.height=v.d*25+'%';b.innerHTML=pitch(v.n)
 }
 v.block.classList.toggle('glow',v===x&&!pre)
 v.block.style.bottom=(v.at-view)*25+'%'
 }
}
function start(){sound();if(finished)reset();last=performance.now();document.body.classList.add("live");run=true;$('go').textContent='Ⅱ とめる';frame()}
$('go').onclick=()=>run?pause():start()
$('reset').onclick=reset
document.onvisibilitychange=()=>{if(document.hidden&&run)pause()}
function animate(){if(run)frame();requestAnimationFrame(animate)}
$('settings').onclick=()=>{if(run)pause();$('panel').showModal()}
$('closePanel').onclick=()=>$('panel').close()
for(let k of ['part','speed','beats','endnote','bpm']){
 try{const v=localStorage.getItem('kite-'+k);if(v)$(k).value=v}catch{}
 $(k).onchange=()=>{reset();try{localStorage.setItem('kite-'+k,$(k).value)}catch{}}
}
try{$('loop').checked=localStorage.getItem('kite-loop')==='true'}catch{}
$('loop').onchange=()=>{try{localStorage.setItem('kite-loop',$('loop').checked)}catch{}}
// drop the plain score copy saved by the old file-loading version
try{localStorage.removeItem('kiteMusic')}catch{}
// the score is published encrypted; the passphrase is asked once and kept on this device
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function decrypt(pass){
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(LOCKED.salt),iterations:LOCKED.iter},base,{name:'AES-GCM',length:256},false,['decrypt'])
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(LOCKED.iv)},key,bytes(LOCKED.data))))
}
async function open_(pass){
 data=await decrypt(pass)
 try{localStorage.setItem('kite-pass',pass)}catch{}
 $('lock').close();reset()
}
$('lock').oncancel=e=>e.preventDefault()
$('unlock').onsubmit=async e=>{
 e.preventDefault();$('lockMsg').textContent='ひらいています…'
 try{await open_($('pass').value.trim().toLowerCase())}
 catch{$('lockMsg').textContent='あいことばが ちがいます'}
}
$('lock').showModal()
let saved='';try{saved=localStorage.getItem('kite-pass')||''}catch{}
if(saved)open_(saved).catch(()=>$('lockMsg').textContent='あいことばを もういちど いれてください')
animate()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='オフライン準備完了').catch(()=>$('offline').textContent='オンラインで利用してください')

