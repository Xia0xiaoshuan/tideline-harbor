from pathlib import Path
from debug_sea import apply
from debug_fishing import apply as fishing

root = Path(__file__).resolve().parent.parent
source = next(root.glob('*V4*.html'))
game = fishing(apply(source.read_text(encoding='utf8')))
assert game.count('localStorage.tidelineV4') == 2
game = game.replace('localStorage.tidelineV4', 'localStorage.harborDebugV4')
game = game.replace('Date.now()', 'labNow()')
game = game.replace('<script>', '''<script>
const labRate=1;let labClock=Date.now()+(Number(localStorage.harborDebugClockOffset)||0),labPaused=false,labStep=0;
const labNow=()=>labClock;
''', 1)
anchor = 'let dt=Math.min(.05,elapsed);'
assert game.count(anchor) == 1
game = game.replace(anchor, '''elapsed=labPaused?labStep:elapsed*labRate;labStep=0;labClock+=elapsed*1000;
let dt=Math.min(.05*labRate,elapsed);''')
game = game.replace('localStorage.harborDebugV4=JSON.stringify(save)', 'localStorage.harborDebugClockOffset=labClock-Date.now();localStorage.harborDebugV4=JSON.stringify(save)')
game=game.replace('V4 · 订单与风暴','V5 · 潮汐鱼市').replace('>V4</small>','>V5</small>')
game=game.replace("if(!save.fish.length)cargo.textContent=", "if(!save.fish.length){cargo.textContent=").replace("逐尾出售或寄存。';","逐尾出售或寄存。';cargo.append(document.createElement('br'));button(cargo,'现售','sell',-1,true);button(cargo,'租柜寄存','store',-1,true)}")
game=game.replace("if(!save.cold.length)list.textContent=", "if(!save.cold.length){list.textContent=").replace("寄存后可继续出海。';","寄存后可继续出海。';list.append(document.createElement('br'));button(list,'取回船舱','take',-1,true);button(list,'出柜出售','cash',-1,true)}")
game=game.replace("button(row,'出柜净得", "button(row,'取回船舱 · '+fee+' 金','take',i,save.fish.length>=hold()||save.coins<fee);button(row,'出柜净得")
game=game.replace("b.onclick=()=>coldAction(action,i)", """b.title=!port()?'请先靠港':!locked?'':i<0?'暂无鱼获':action==='store'?'冷柜已满':save.fish.length>=hold()?'鱼舱已满':'余额不足';b.onclick=()=>{coldAction(action,i);lastColdView='';coldPanel()}""")
game=game.replace("if(action==='cash'){settleCold", """if(action==='take'){
  const f=save.cold[index];if(!f)return;
  if(now>=f.stored+lease){settleCold(index,f.stored+lease,true);return}
  if(save.fish.length>=hold()||save.coins<fee)return;
  const initial=freshness(f,now,true),{stored,offer,...fish}=f;
  save.fish.push({...fish,initial,caught:now,chill:chillRate()});save.cold.splice(index,1);
  save.coins-=fee;save.books.rent+=fee;save.coldReceipt='已取回 '+names[f.species]+' · 柜租 '+fee+' 金';persist();return
 }if(action==='cash'){settleCold""")
game = game.replace('</script>', '</script>' + (Path(__file__).with_name('debug-panel.html')).read_text(encoding='utf8'), 1)
(root/'潮线渔港-本地调试版.html').write_text(game,encoding='utf8')
