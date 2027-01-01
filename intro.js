'use strict'
// Opening: title, then the story, one tap per screen. Shown once; replay it from the menu.
const SEEN='repsoul-opening'
const pages=[
 ['There was once a kingdom built not by kings, but by those who refused to surrender.','Its walls were forged through discipline.','Its fires were sustained by perseverance.'],
 ['But as the years passed, its people grew weary.','One by one, the flames disappeared.','The kingdom fell.'],
 ['And the world forgot what it meant to fight.','Until now.'],
 ['Welcome back, Fallen Soul.','Your strength has not abandoned you.','It awaits your return.']
]
let introOpen=false,waiting=[]
const afterIntro=fn=>introOpen?waiting.push(fn):fn()
function opening(){
 if(introOpen)return
 introOpen=true;if(modal.open)modal.close()
 const el=document.createElement('button');el.id='intro';let n=-1,fade
 el.innerHTML='<span class="title">REPSOUL</span>'
 const next=()=>{
  clearTimeout(fade);n++
  if(n<pages.length){el.innerHTML='<span class="story">'+pages[n].map((l,i)=>'<span style="animation-delay:'+i*.8+'s">'+l+'</span>').join('')+'</span><small>Tap to continue</small>';return}
  el.remove();introOpen=false
  try{localStorage.setItem(SEEN,'1')}catch(e){}
  waiting.splice(0).forEach(f=>f())
 }
 el.onclick=next;document.body.append(el);el.focus();fade=setTimeout(next,3500)
}
try{if(!localStorage.getItem(SEEN))opening()}catch(e){opening()}
