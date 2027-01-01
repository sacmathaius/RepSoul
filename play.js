'use strict'
const $=id=>document.getElementById(id),modal=$('modal')
const hero=Math.max(0,Math.min(5,Number(new URLSearchParams(location.search).get('hero'))||0))|0
const classes=['Warrior','Ninja','Knight','Viking','Samurai','Robot']
const faces=new Image(); faces.onload=portraits;faces.src='intro/players.png'
faces.onerror=portraits
function portraits(){
 document.querySelectorAll('.face').forEach(c=>{
 let i=+c.dataset.i,g=c.getContext('2d')
 if(!faces.naturalWidth){
  g.fillStyle='#303b5f';g.fillRect(0,0,152,164)
  g.fillStyle='#ffd06a';g.font='bold 80px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(classes[i][0],76,86)
  return
 }
 g.drawImage(faces,[74,244,419,64,244,419][i],i<3?345:592,i===0?134:152,164,0,0,152,164)
 })
}
let stage=0,choice='',page=0,timer=0,log=[],saved=true,tutorial=false,goal=3,crew=null,gifts=[]
const steps=[
 ['Chapter I · Winter Arc','The last spark','Alan has been away for seven days. His 24-day flame is fading. Tomorrow, one ember will be left for the guild.','Advance to day 8'],
 ['Day 8 · Alan’s sanctuary','A fallen ember','Alan’s flame has gone quiet. One guild member can claim his ember. His Souls and progress stay safe.','Claim Alan’s ember'],
 ['Glowing ember · Claimed','The ember is yours','Complete your next planned workout to activate the ember and reopen the Blacksmith.','Simulate workout'],
 ['Third workout · +100 Souls','The forge is burning','The Blacksmith is back. Your guild carries 50 bonus damage into June. Alan is ready to return.','Simulate Alan’s return'],
 ['Companion returned','The fire remembers','Alan’s comeback restores the Guild Hall. Jump to June to see how the whole guild fights the same king.','Jump to June'],
 ['June · Day 1 of 7','The final gate opens','Five seals have fallen. The ember deals 50 opening damage. Complete your share of the weekly plan to strike.','Complete my plan'],
 ['June · Day 3 of 7','The king staggers','You dealt 100 damage. Joel trains three days a week. Finishing his plan counts just as much as yours.','Complete Joel’s plan'],
 ['June · Day 7 of 7','One last strike','Joel dealt 100 damage. Alan stands beside you again. His final workout can finish the fight.','Complete Alan’s plan'],
 ['Chapter I · Complete','Emberhold stands','Six months ago, you fell alone. Today you returned with an army. The kingdom is restored.','Play again']
]
const routes={consume:['Consume','Take 50 extra Souls after your workout.'],offer:['Offer','Light the Shrine early for the entire guild.'],guard:['Guard','Earn 25 Souls when Alan returns. Both of you unlock Keepers of the Flame.']}
const icons=['M1 5h3v3h3V5h3v3h4V5h3v3h3V5h2v7h-2v10h-8v-7h-4v7H3V12H1Z','M9 2h6v6H9zM7 10h10v6H7zM1 6h5v5H1zm17 0h5v5h-5zM0 13h5v4h4v5H0zm24 0v9h-9v-5h4v-4z','M1 4l6 5 5-8 5 8 6-5-3 13H4zm3 15h16v3H4z']
const btn=(name,fn,minor=false)=>'<button class="'+(minor?'minor':'primary')+'" onclick="'+fn+'">'+name+'</button>'
const tag=t=>'<div class="tag">'+t+'</div>'
// Real game: each finished weekly goal is worth 100 damage, whatever the goal is.
const day=d=>d.toLocaleDateString('en-CA')
const monday=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return day(d)}
const weekDays=dates=>new Set(dates.filter(x=>x>=monday()&&x<=day(new Date()))).size
const team=()=>{
 const mine={nickname:'You',goal,days:weekDays(log.map(w=>w.date)),me:true}
 const list=crew?crew.map(m=>m.me?mine:{...m,days:weekDays(m.dates)}):[mine]
 return list.map(m=>({...m,dmg:Math.round(100*Math.min(m.days,m.goal)/m.goal)}))
}
// The Hollow King appears only in the last week of winter (the week of the March 20 equinox).
const kingWeek=()=>{
 const now=day(new Date())
 for(let y=new Date().getFullYear();;y++){
  const start=new Date(y,2,20);start.setDate(20-(start.getDay()+6)%7)
  const end=new Date(start);end.setDate(start.getDate()+6)
  if(now<=day(end))return {start,open:now>=day(start),days:Math.round((start-new Date(now+'T00:00'))/864e5)}
 }
}
const myName=()=>crew&&crew.find(m=>m.me)
const received=()=>{const m=myName();return m?gifts.filter(g=>g.receiver===m.id).map(g=>g.date):[]}
const given=()=>{const m=myName();return m?gifts.filter(g=>g.giver===m.id).length:0}
// Days in a row, up to today or yesterday, with a workout or a friend's ember.
const ember=()=>{
 const lit=new Set([...log.map(w=>w.date),...received()]),d=new Date();let n=0
 if(!lit.has(day(d)))d.setDate(d.getDate()-1)
 while(lit.has(day(d))){n++;d.setDate(d.getDate()-1)}
 return n
}
const litToday=()=>log.some(w=>w.date===day(new Date()))||received().includes(day(new Date()))
const maxHp=()=>team().length*100
const dealt=()=>team().reduce((n,m)=>n+m.dmg,0)
const done=()=>tutorial?stage===8:kingWeek().open&&dealt()>=maxHp()
const souls=()=>tutorial?storySouls():100*new Set(log.map(w=>w.date)).size-50*given()
const storySouls=()=>620+(stage>=3?100:0)+(choice==='consume'&&stage>=3?50:0)+(choice==='guard'&&stage>=4?25:0)+(stage===8?200:0)
const hp=()=>!tutorial?maxHp()-dealt():stage<5?350:Math.max(0,300-100*(stage-5))
const places=[
 ['Keep',50,24,()=>stage>=5,'Five monthly seals block the road. The final gate opens in June.','The guild faces the Hollow King together.'],
 ['Blacksmith',21,51,()=>stage>=3,'Finish your third workout to light the forge.','Your third workout brought the smith back.'],
 ['Guild Hall',79,51,()=>stage>=4,'Alan’s return will restore the hall. Your friends are already available under Guild.','Your companions have returned to the hall.'],
 ['Training',21,85,()=>true,'','Two workouts are complete at the start of this demo. The next one lights the forge.'],
 ['Shrine',80,84,()=>stage>=5||(choice==='offer'&&stage>=3),'Offer an ember for early access, or wait until June.','Your companions have etched their names in stone.']
]
const KEY='repsoul-v1'
const uid=()=>'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16))
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({stage,choice,log,goal}));saved=true}catch(e){saved=false}
}
function load(){
 try{
  const d=JSON.parse(localStorage.getItem(KEY))
  if(!d)return
  if(Array.isArray(d.log))log=d.log.filter(w=>w&&typeof w.name==='string').map(w=>({...w,id:w.id||uid()}))
  if([1,2,3,4,5,6,7].includes(d.goal))goal=d.goal
  const ok=Object.keys(routes).includes(d.choice)
  if(Number.isInteger(d.stage)&&d.stage>=0&&d.stage<steps.length&&(d.stage<2||ok)){stage=d.stage;choice=stage>=2?d.choice:''}
 }catch(e){saved=false}
}
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const field=(id,label,attrs)=>'<label class="field">'+label+'<input id="'+id+'" '+attrs+'></label>'
function logForm(){
 popup('Workout log','Log a workout','<form onsubmit="saveWorkout(event)">'+field('w-name','Exercise','required maxlength="60" pattern=".*\\S.*" placeholder="Search, e.g. bench press" autocomplete="off" oninput="suggest()"')+'<div id="w-list"></div><p id="w-info"></p>'+'<div class="fields">'+field('w-sets','Sets','type="number" inputmode="numeric" required min="1" max="99"')+field('w-reps','Reps','type="number" inputmode="numeric" required min="1" max="999"')+field('w-kg','Weight (kg)','type="number" inputmode="decimal" min="0" max="999" step="any"')+'</div><button class="primary">Save workout</button></form>')
}
// Every typed word must appear in the name; shorter names come first.
function suggest(){
 const words=$('w-name').value.toLowerCase().split(/\s+/).filter(Boolean)
 const hits=words.length?EXERCISES.filter(x=>words.every(w=>x[0].toLowerCase().includes(w))).sort((a,b)=>a[0].length-b[0].length).slice(0,5):[]
 $('w-list').innerHTML=hits.map(x=>'<button type="button" class="hit" onclick="pick('+EXERCISES.indexOf(x)+')">'+esc(x[0])+'<small>'+esc([x[1],x[2]].filter(Boolean).join(' · '))+'</small></button>').join('')
 lastTime()
}
function pick(i){$('w-name').value=EXERCISES[i][0];$('w-list').innerHTML='';lastTime()}
function lastTime(){
 const name=$('w-name').value.trim().toLowerCase(),past=log.filter(w=>w.name.toLowerCase()===name),w=past[past.length-1]
 const best=Math.max(0,...past.map(x=>x.kg||0))
 $('w-info').textContent=w?'Last time: '+w.sets+' × '+w.reps+(w.kg==null?'':' · '+w.kg+' kg')+(best?' · Best '+best+' kg':''):''
}
function saveWorkout(e){
 e.preventDefault()
 const first=!log.length
 const d=new Date()
 log.push({id:uid(),date:d.toLocaleDateString('en-CA'),name:$('w-name').value.trim(),sets:+$('w-sets').value,reps:+$('w-reps').value,kg:$('w-kg').value===''?null:+$('w-kg').value})
 save();if(typeof sync==='function')sync()
 render()
 if(first&&!tutorial)return popup('Chapter I complete','The flame is reignited','<p>1 / 1 workouts completed. Your village is unlocked.</p>'+btn('See your village','visit(0)'))
 showLog()
}
function showLog(){
 popup('Saved on this device','My workouts',(saved?'':'<p>This browser is blocking storage, so workouts will be lost on reload.</p>')+(log.length?log.map((w,i)=>'<div class="row quest"><span>'+esc(w.name)+'<small> '+esc(w.date)+' · '+esc(w.sets)+' × '+esc(w.reps)+(w.kg==null?'':' · '+esc(w.kg)+' kg')+'</small></span><button aria-label="Delete workout" class="close" onclick="removeWorkout('+i+')">×</button></div>').reverse().join(''):'<p>No workouts yet.</p>')+btn('Log a workout','logForm()'))
}
function removeWorkout(i){if(confirm('Delete this workout?')){const [w]=log.splice(i,1);save();render();if(typeof sync==='function')sync(w.id);showLog()}}
function popup(label,title,content){
 modal.innerHTML='<button aria-label="Close" class="close" onclick="modal.close()">×</button>'+tag(label)+'<h1 id="heading">'+title+'</h1>'+content
 if(!modal.open)modal.showModal()
}
function menu(){
 popup('Menu','RepSoul','<p>Train to damage the Hollow King. Your workouts are saved on this device and shared with your guild if you join one.</p>'+btn('My workouts','showLog()')+btn('Watch the opening','opening()',true)+(typeof online!=='undefined'&&online?btn('Friends guild','friends()',true):'')+(tutorial?btn('Back to my game','leaveStory()',true):btn('Play the story tutorial','startStory()',true))+(faces.naturalWidth?'<a class="minor" href="intro/">Play Chapter I intro</a>':''))
}
function ledger(){
 if(!tutorial)return popup('Personal rewards',souls()+' Souls','<p>100 Souls for each day you train.</p>')
 popup('Personal rewards',souls()+' Souls','<p>Starting balance · 620</p>'+ (stage>=3?'<p>Workout · +100</p>':'')+(stage>=3&&choice==='consume'?'<p>Consumed ember · +50</p>':'')+(stage>=4&&choice==='guard'?'<p>Guardian bonus · +25</p>':'')+(done()?'<p>Hollow King · +200</p>':'')+'<p>Personal Souls are separate from shared boss damage. Alan never loses any earned Souls.</p>')}
function locationInfo(i){
 const [name,x,y,test,cold,warm]=places[i]
 if(!tutorial)return popup(open(i)?'Restored':'Frozen',name,'<p>'+(open(i)?'Lit by your guild’s training this week.':'Deal more damage this week to light it.')+'</p>'+btn(i===0?'View boss':i===2?'View guild':'Back to map','visit('+(i===0?2:i===2?1:0)+')'))
 popup(test()?'Restored':'Frozen',name,'<p>'+(test()?warm:cold)+'</p>'+btn(i===0?'View boss':i===2?'View guild':'Back to map','visit('+(i===0?2:i===2?1:0)+')'))
}
function flame(){
 if(!tutorial)return popup('Campfire',litToday()?'Your ember is lit':'Your ember is waiting','<p>'+(litToday()?(received().includes(day(new Date()))?'A friend’s Souls are keeping it lit today.':'You trained today.'):'Train today, or a friend can share 50 Souls to keep it lit.')+' Ember streak: '+ember()+(ember()===1?' day.':' days.')+'</p>'+btn('Continue','modal.close()'))
 if(stage===1)return claim()
 popup('Alan’s campfire',stage===0?'A fading flame':stage<4?'One ember claimed':'Flame rekindled','<p>'+(stage===0?'Day 7 of inactivity. On day 8 a single glowing ember becomes available.':stage<4?'Your choice · '+routes[choice][0]+'. No other guild member can collect this ember.':'Alan has earned 50 comeback Souls. His best streak of 24 days is still in his history.')+'</p>'+btn('Continue','modal.close()'))
}
function claim(){
 if(stage!==1)return
 popup('Day 8 · One claim','Choose the ember’s fate','<p>Each path also adds 50 damage to the June battle after your workout.</p>'+Object.entries(routes).map(([k,[name,d]])=>'<button class="minor" style="text-align:left;padding:14px" onclick="take(\''+k+'\')">'+tag(name)+'<span style="display:block;line-height:1.45;margin-top:5px">'+d+'</span></button>').join(''))
}
function take(k){if(stage!==1)return;choice=k;stage=2;save();visit(0)}
function restart(){stage=0;choice='';save();visit(0)}
function visit(n){modal.close();page=n;render();window.scrollTo(0,0)}
function next(){
 if(stage===1)return claim()
 if(done())return restart()
 stage++;save();visit(stage>=5?2:0)}
function progress(name,value,amt,red=false){return '<div class="strip"><div class="row">'+tag(name)+'<small>'+value+'</small></div><div class="meter '+(red?'red':'')+'"><b style="width:'+amt+'%"></b></div></div>'}
// Your village lights up with your own week. Emberhold lights up with the guild's.
let view='forest'
const lit=i=>{const p=view==='port'?dealt()/maxHp():team().find(m=>m.me).dmg/100;return (view==='port'?dealt()>0:log.length>0)&&[p>=1,p>0,p>=2/3,true,p>=1/3][i]}
const open=i=>tutorial?places[i][3]():lit(i)
function realm(where){
 view=where||(tutorial?'port':'forest')
 const land=view
 let n=places.filter((a,i)=>open(i)).length+(tutorial?1:0)
 let src=land+'.webp'
 return '<div class="map '+(done()?'restored':'')+'"><img src="'+src+'" alt="Snowy fortress and five village landmarks"><img class="lit" src="'+src+'" alt="">'+places.map(([name,x,y],i)=>{const ok=()=>open(i);if(land==='port'){y=[26,46,46,74,74][i];x=[50,18,82,17,86][i]}return (ok()?'<img class="on" style="--x:'+x+'%;--y:'+(y-8)+'%" src="'+src+'" alt="">':'')+'<button class="pin '+(ok()?'active':'')+'" style="left:'+x+'%;top:'+y+'%" onclick="locationInfo('+i+')"><span>'+(ok()?'':'◇ ')+name+'</span></button>'}).join('')+'<canvas class="weather" width="480" height="480"></canvas><button aria-label="Campfire" class="fire '+(!tutorial?(litToday()?'':'dim'):stage===0?'dim':stage===1?'ember':'')+'" style="left:50%;top:'+(land==='port'?(tutorial&&stage===0?54:51):(tutorial&&stage===0?59:56))+'%" onclick="flame()"></button><div class="stamp">'+(land==='port'?'EMBERHOLD':'PINE VALE')+'</div></div>'+progress('Kingdom restored',Math.round(n/(tutorial?6:5)*100)+'% · '+n+'/'+(tutorial?6:5),n/(tutorial?6:5)*100)
}
function snow(){
 const c=document.querySelector('.weather');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const g=c.getContext('2d');let frame=0
 timer=setInterval(()=>{g.clearRect(0,0,480,480);g.fillStyle='#ffffffaa';for(let i=1;i<65;i++){let w=i%3+1;g.fillRect((i*137+frame*.4)%480,(i*i*79+frame*w*.44)%480,w,w)}frame++},55)
}
function guild(){
 if(!tutorial)return realm('port')+'<div style="padding:20px">'+tag(crew?'Your guild · '+crew.length:'Just you, for now')+'<h1>Emberhold</h1>'+team().map(m=>'<div class="row member"><div class="initial">'+esc([...m.nickname][0].toUpperCase())+'</div><span>'+esc(m.nickname)+'<small>'+m.days+' of '+m.goal+' days</small></span><b>'+m.dmg+' DMG</b></div>'+emberButton(m)).join('')+(online?btn(crew?'Invite friends':'Create a guild with friends','friends()',true):'')+'</div>'+progress('Guild damage',dealt()+' / '+maxHp(),dealt()/maxHp()*100)
 return '<div style="padding:20px">'+tag('Demo guild · 3 companions')+'<h1>Keepers of Emberhold</h1>'+[
 [hero,'You',classes[hero]+' · '+souls()+' Souls',stage>=6?100:0],
 [hero===4?1:4,'Alan',stage<4?(stage?'Away 8 days':'Away 7 days')+' · Best streak 24':'Back in training · +50 Souls',stage>=8?100:0],
 [hero===2?5:2,'Joel','Three sessions per week',stage>=7?100:0]
 ].map(([i,n,s,d])=>'<div class="row member"><canvas class="face" data-i="'+i+'" width="152" height="164"></canvas><span>'+n+'<small>'+s+'</small></span><b>'+d+' DMG</b></div>').join('')+'<p>Every completed weekly plan deals 100 damage. The ember adds one shared bonus.</p>'+tag(choice?'Ember · '+routes[choice][0]:'Ember · '+(stage?'Available':'Locked'))+(choice==='guard'&&stage>=4?'<p>★ Keepers of the Flame · You and Alan</p>':'')+'</div>'+progress('Guild damage',350-hp()+' / 350',(350-hp())/3.5)
}
function boss(){
 const k=kingWeek()
 if(!tutorial&&!k.open)return '<div class="king"><div class="kingbg"></div><canvas id="enemy" width="96" height="80"></canvas><div class="stamp">SEALED</div></div><div class="strip">'+tag('The Hollow King')+'<h2>'+k.days+(k.days===1?' day':' days')+' until he wakes</h2><small>He appears in the last week of winter, from '+k.start.toLocaleDateString('en-CA',{month:'long',day:'numeric'})+'.</small></div>'
 if(!tutorial)return '<div class="king '+(done()?'win':'')+'"><div class="kingbg"></div><canvas id="enemy" width="96" height="80"></canvas><div class="stamp">'+(done()?'DEFEATED':'FINAL WEEK')+'</div></div>'+progress('The Hollow King',hp()+' / '+maxHp()+' HP',hp()/maxHp()*100,true)+'<div class="strip"><small>Winter ends March 20. Reach your goals to defeat him.</small></div>'
 return '<div class="king '+(done()?'win':'')+'"><div class="kingbg"></div><canvas id="enemy" width="96" height="80"></canvas><div class="stamp">'+(stage<5?'SEALED · JUNE':done()?'DEFEATED':'GUILD RAID')+'</div></div>'+progress('The Hollow King',hp()+' / 350 HP',hp()/3.5,true)+'<div class="strip"><small>'+(stage<5?'◆ ◆ ◆ ◆ ◆  Five seals · Opens in June':'Ember −50  ·  Guild damage '+(350-hp()-50)+'')+'</small></div>'
}
function king(){
 const ctx=$('enemy').getContext('2d')
 function block(x,y,w,h,k){ctx.fillStyle=k;ctx.fillRect(x,y,w,h);ctx.fillRect(96-x-w,y,w,h)}
 const black='#090b1b',iron='#465374',trim='#ffb648',pale='#9aaacc'
 if(!done()){
 for(let j=0;j<36;j++){block(25-j*.45|0,44+j,24+j,1,black);block(25-j*.45|0,44+j,5,1,'#732f53')}
 block(31,22,17,29,black);block(33,27,15,8,iron)
 block(34,28,14,2,pale);block(35,35,3,11,iron)
 block(39,37,6,2,'#ff301b');block(41,38,4,1,'#fff9a3')
 block(46,32,2,15,iron);block(47,32,1,10,pale)
 for(let j=0;j<4;j++)block(38+j*3,46+j*2,3,6,iron)
 block(17,50,19,12,iron);block(23,46,9,6,iron);block(19,50,16,2,pale);block(21,55,12,3,black)
 block(16,60,23,4,black);block(21,62,14,2,trim)
 for(let j=0;j<6;j++)block(26+j*4,64+j*2,4,3,iron)
 block(45,57,3,8,trim);block(46,58,2,4,'#ff6640')
 }
 ctx.translate(0,done()?37:0)
 block(32,22,16,6,trim);block(33,23,15,2,'#ffdf88')
 for(let j=0;j<12;j++){block(29+(j>>2),11+j,2+(j>>1),1,trim);block(46-(j>>2),10+j,2+(j>>2),1,trim)}
 block(39,17,4,6,trim);block(46,22,2,4,'#f34636')
}
function emberButton(m){
 if(m.me||!crew)return ''
 const now=day(new Date())
 if(gifts.some(g=>g.receiver===m.id&&g.date===now))return '<small>Ember kept lit today</small>'
 return m.dates.includes(now)?'':btn('Share 50 Souls to keep '+esc(m.nickname)+'’s ember lit',"shareEmber('"+esc(m.id)+"')",true)
}
function today(){
 if(!log.length){
  $('panel').innerHTML=tag('Chapter I')+'<h1>The Awakening</h1><p>Among the ruins, a single ember remains. Weak. Forgotten. Almost extinguished.</p><p>But even the smallest flame can challenge the darkness. Rise, Fallen Soul. Your first battle awaits.</p><p>Complete your first workout to reignite the ancient flame.</p>'+tag('0 / 1 workouts completed')+btn('Begin your first battle','logForm()')
  return
 }
 const me=team().find(m=>m.me),left=Math.max(0,me.goal-me.days)
 $('panel').innerHTML=tag('This week · '+me.days+' of '+me.goal+' days · Ember '+ember())+'<h1>'+(done()?'The king has fallen':left===0?'Your goal is done':log.some(w=>w.date===day(new Date()))?'Today is done':received().includes(day(new Date()))?'A friend kept you lit':'Train today')+'</h1><p>'+(left?left+' more training '+(left===1?'day':'days')+' to reach your goal. Each day counts once.':'You reached your full goal this week.')+'</p>'+btn('Log a workout','logForm()')+'<label class="field">My weekly goal<select onchange="setGoal(this.value)">'+[1,2,3,4,5,6,7].map(n=>'<option value="'+n+'"'+(n===goal?' selected':'')+'>'+n+(n===1?' day':' days')+'</option>').join('')+'</select></label>'
}
function setGoal(v){goal=+v;save();render();if(typeof sync==='function')sync()}
function startStory(){tutorial=true;stage=0;choice='';visit(0)}
function leaveStory(){tutorial=false;visit(0)}
function render(){
 clearInterval(timer)
 $('wallet').textContent='◆ '+souls()+' Souls'
 $('hero').innerHTML=[realm,guild,boss][page]()
 $('nav').innerHTML=['Realm','Guild','Boss'].map((n,i)=>'<button aria-current="'+(i===page)+'" onclick="visit('+i+')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+n+'</button>').join('')
 if(!tutorial){if(page<2)snow();if(page===2)king();return today()}
 if(page===0)snow();if(page===1)portraits();if(page===2)king()
 let [label,title,copy,action]=steps[stage]
 if(stage===2)copy=routes[choice][1]+' Your third workout also restores the forge and banks 50 guild damage.'
 if(stage===3)copy=({guard:'You’re guarding Alan’s ember.',offer:'Your offering lit the Shrine.',consume:'The ember granted 50 extra Souls.'})[choice]+' The Blacksmith is back. You banked 50 guild damage for June.'
 if(stage===4&&choice==='guard')copy='Alan earned 50 Souls. You earned 25. You both unlocked Keepers of the Flame. The Guild Hall is lit.'
 if(done())copy+=' Victory reward · 200 Souls.'
 $('panel').innerHTML=tag(label)+'<h1>'+title+'</h1><p>'+copy+'</p>'+btn(action,'next()')+(done()&&page!==0?btn('See the restored kingdom','visit(0)',true):'')
 $('nav').innerHTML=['Realm','Guild','Boss'].map((n,i)=>'<button aria-current="'+(i===page)+'" onclick="visit('+i+')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+n+'</button>').join('')
}
load();render()
