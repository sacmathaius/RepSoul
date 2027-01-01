from playwright.sync_api import sync_playwright
import os,json
url=os.environ.get('APP','http://127.0.0.1:8134/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
 c.route('https://**/*',lambda r:r.abort())
 t=c.new_page();t.set_default_timeout(3500)
 errors=[]
 t.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 t.on('console',lambda e: print(e.text[:160]) if e.type=='error' else None)
 click=lambda s:t.locator(s).first.click()
 tap=lambda s:t.get_by_text(s,exact=True).first.click()
 ev=t.evaluate
 t.goto(url);click('#start');click('#chapter');click('#chapter');click('#skip');tap('Knight');click('#choose');click('#realm')
 t.fill('#alias','Test');t.select_option('#freq','5');t.select_option('#plan','PPL + Upper / Lower')
 rest=t.locator('input[name=rest]')
 for n in range(1,8):
  t.select_option('#freq',str(n))
  assert t.locator('input[name=rest]:disabled').count()==(7 if n==7 else 0)
  for i in range(7-n):rest.nth(i).check()
  assert t.locator('input[name=rest]:disabled').count()==n
  if n<7:click('#clearRest')
 t.select_option('#freq','5');rest.first.check();rest.last.check()
 t.select_option('#freq','6');tap('Enter the realm')
 assert ev("document.activeElement.id==='restHint' && $('alias').value==='Test'")
 assert 'Uncheck 1' in t.inner_text('#restHint')
 click('#clearRest');t.select_option('#freq','5');tap('Enter the realm')
 tap('Begin your first battle');t.fill('#w-name','Arnold');click('.hit')
 click('.unit');t.fill('[aria-label="lb 1"]','25');t.fill('[aria-label="reps 1"]','12');click('.set button')
 tap('+ Set');t.fill('[aria-label="lb 2"]','30');t.fill('[aria-label="reps 2"]','8');t.locator('.set button[aria-label="Complete set"]').last.click()
 t.reload();tap('Resume workout')
 assert ev('draft.items[0].rows[1].done')
 t.fill('#w-name','Hack Squat');click('.hit')
 t.locator('.base').last.fill('20');t.locator('article input[type=checkbox]').last.check()
 t.locator('.set').last.locator('input').first.fill('45');t.locator('.set').last.locator('input').last.fill('10');t.locator('.set').last.locator('button').first.click()
 for width in (320,360,393,430):
  t.set_viewport_size({'width':width,'height':800})
  assert ev('modal.scrollWidth<=modal.clientWidth+1'),width
 tap('Finish workout');assert ev('log.length===2&&log[1].kg===110&&trained()===1&&log[0].unit==="lb"')
 tap('Weekly report');tap('Edit');t.fill('#date',ev('shift(nowDay(),-1)'));tap('Finish workout')
 assert ev('log.length===2&&log[0].date===shift(nowDay(),-1)')
 tap('Return to village');click('#logo');tap('Backup & account')
 with t.expect_download() as dl:tap('Export JSON')
 data=json.load(open(dl.value.path()));assert 'access_token' not in json.dumps(data)
 t.set_input_files('#import',dl.value.path());tap('Merge history');t.wait_for_load_state()
 assert ev('log.length===2')
 ev('navigator.serviceWorker.ready.then(()=>true)')
 c.set_offline(True);t.reload();tap('History');assert ev('log.length===2');click('.close');tap('Boss');tap('Guild')
 ev("""() => {
 const d=nowDay()
 const q=log[0]
 if(publishRow(q).name!=='Training'||publishRow(q).details)throw Error('privacy')
 if(season('2027-06-21').title!=='The Hollow King')throw Error('June')
 if(season('2027-03-20').title==='The Hollow King')throw Error('March')
 if(nowDay(new Date(2027,0,3,1))!=='2027-01-02')throw Error('day reset')
 profile.rest=[]
 log=[{...q,date:shift(d,-3)}];if(ember()!==1)throw Error('freeze')
 log=[{...q,date:shift(d,-4)}];if(ember()!==0)throw Error('break')
 breaks[shift(d,-2)]='Holiday';if(ember()!==1)throw Error('holiday')
 }""")
 c.set_offline(False)
 ev("""() => {localStorage.setItem('repsoul-v1',JSON.stringify({goal:3,log:[{id:uid(),name:'Legacy',date:nowDay(),reps:8,sets:3,kg:20}]}))}""")
 t.reload();click('.close');tap('History');tap('Edit')
 assert ev('draft.items[0].rows.length===3')
 tap('Finish workout');assert ev('log[0].kg===20&&log[0].sets===3')
 assert not errors,errors
 print('Opening, setup, exercise search, sets, recovery, load, widths, history, backup and offline passed')
 b.close()
