'use strict'
// Friends guild. Does nothing until config.js is filled in.
const online=!!(SUPABASE_URL&&SUPABASE_KEY),AUTH='repsoul-auth',GONE='repsoul-deleted'
const base=SUPABASE_URL.replace(/\/+$/,'')
const invite=new URLSearchParams(location.search).get('join')||''
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
let session=read(AUTH,null),gone=read(GONE,[])

async function call(path,{method='GET',body,token,prefer}={}){
 const headers={apikey:SUPABASE_KEY,'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 if(prefer)headers.Prefer=prefer
 const r=await fetch(base+path,{method,headers,body:body&&JSON.stringify(body)})
 const t=await r.text(),d=t?JSON.parse(t):null
 if(!r.ok){const e=new Error(d&&(d.message||d.msg||d.error_description)||'Server error '+r.status);e.status=r.status;throw e}
 return d
}
function keep(d){session={access:d.access_token,refresh:d.refresh_token,until:Date.now()+(d.expires_in-60)*1000};write(AUTH,session)}
async function token(){
 if(!session)keep(await call('/auth/v1/signup',{method:'POST',body:{}}))
 else if(Date.now()>session.until)keep(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh}}))
 return session.access
}
const api=async(path,o={})=>call('/rest/v1/'+path,{...o,token:await token()})
const myId=()=>JSON.parse(atob(session.access.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub
const me=async()=>(await api('members?select=nickname,guild_id,goal&user_id=eq.'+await token().then(myId)))[0]

async function push(){
 await api('members?user_id=eq.'+myId(),{method:'PATCH',body:{goal}})
 for(const id of [...gone]){await api('workouts?id=eq.'+id,{method:'DELETE'});gone=gone.filter(x=>x!==id);write(GONE,gone)}
 if(log.length)await api('workouts?on_conflict=user_id,id',{method:'POST',prefer:'resolution=ignore-duplicates',body:log.map(w=>({id:w.id,date:w.date,name:w.name,sets:w.sets,reps:w.reps,kg:w.kg}))})
}
// Called after a workout is saved or deleted. Failures are retried the next time the guild is opened.
async function sync(deleted){
 if(!online||!session)return
 if(deleted){gone.push(deleted);write(GONE,gone)}
 try{if(await me()){await push();await loadCrew()}}catch(e){}
}
async function loadCrew(){
 const [people,work,shared]=await Promise.all([api('members?select=user_id,nickname,goal&order=nickname'),api('workouts?select=user_id,date&date=gte.'+monday()+'&limit=1000'),api('gifts?select=giver,receiver,date&order=date.desc&limit=1000')])
 gifts=shared
 crew=people.length?people.map(p=>({id:p.user_id,nickname:p.nickname,goal:p.goal,me:p.user_id===myId(),dates:work.filter(w=>w.user_id===p.user_id).map(w=>w.date)})):null
 if(!tutorial)render()
}
// Fetch friends' progress on open and whenever you come back to the app.
async function refresh(){
 if(!online||!session)return
 try{if(await me()){await push();await loadCrew()}else{crew=null;render()}}catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
const failed=e=>popup('Friends guild','Something went wrong','<p>'+esc(e.message)+'</p>'+btn('Try again','friends()'))
async function friends(){
 popup('Friends guild','Loading…','')
 try{
  const mine=session&&await me()
  if(!mine)return popup('Friends guild',invite?'You’re invited':'Start a guild','<p>Guild members can see your nickname and your logged workouts, including earlier ones.</p><form onsubmit="enter(event)">'+field('nick','Nickname','required maxlength="24" pattern=".*\\S.*"')+'<button class="primary">'+(invite?'Join guild':'Create guild')+'</button></form>')
  await push();await loadCrew()
  const [guild,people,work]=await Promise.all([api('guilds?select=code'),api('members?select=user_id,nickname&order=nickname'),api('workouts?select=user_id,date,name,sets,reps,kg&order=date.desc&limit=200')])
  const link=location.origin+location.pathname+'?join='+guild[0].code
  popup('Friends guild','Your guild',people.map(p=>{
   const w=work.filter(x=>x.user_id===p.user_id)
   return '<div class="quest"><b>'+esc(p.nickname)+'</b>'+(w.length?w.slice(0,3).map(x=>'<small style="display:block">'+esc(x.date)+' · '+esc(x.name)+' '+esc(x.sets)+' × '+esc(x.reps)+(x.kg==null?'':' · '+esc(x.kg)+' kg')+'</small>').join(''):'<small style="display:block">No workouts yet</small>')+'</div>'
  }).join('')+field('invite','Invite link','readonly value="'+esc(link)+'"')+btn('Share invite link','share()')+btn('Refresh','friends()',true)+btn('Leave guild','leave()',true))
 }catch(e){failed(e)}
}
async function shareEmber(friend){
 try{
  await push()
  await api('rpc/share_ember',{method:'POST',body:{friend,day:day(new Date())}})
  await loadCrew()
 }catch(e){popup('Share an ember','Not shared','<p>'+esc(e.message)+'</p>')}
}
async function enter(ev){
 ev.preventDefault()
 const nick=$('nick').value.trim()
 ev.target.querySelector('button').disabled=true
 try{
  await api('rpc/'+(invite?'join_guild':'create_guild'),{method:'POST',body:invite?{invite,nick}:{nick}})
  history.replaceState(null,'',location.pathname)
  friends()
 }catch(e){failed(e)}
}
async function share(){
 const url=$('invite').value
 try{
  if(navigator.share)return await navigator.share({title:'Join my RepSoul guild',url})
  await navigator.clipboard.writeText(url);alert('Link copied')
 }catch(e){$('invite').select()}
}
async function leave(){
 if(!confirm('Leave this guild? Your shared workouts are removed from it. They stay on this device.'))return
 try{await api('members?user_id=eq.'+myId(),{method:'DELETE'});crew=null;render();friends()}catch(e){failed(e)}
}
if(online&&invite)afterIntro(friends)
else refresh()
