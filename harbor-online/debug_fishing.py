"""Fishing, chart and daylight experiments for the local build."""
from pathlib import Path
import base64
import re

def apply(game):
    root=Path(__file__).parent
    start=game.index('const names=')
    end=game.index('\n',start)
    game=game[:start]+(root/'debug-fishing.js').read_text('utf-8-sig')+game[end:]
    assets=''
    for path in sorted((root/'fishing-art').glob('*.png')):
        data=base64.b64encode(path.read_bytes()).decode()
        assets+=f"{{const im=new Image();im.src='data:image/{path.suffix[1:]};base64,{data}';sprites['{path.stem}']=im;"
        if path.suffix=='.png':
            assets+=f"sprites['ui/{path.stem}']=im;for(const pose of ['swim1','swim2','swim3','leap'])sprites['fish/{path.stem}-'+pose]=im;"
        assets+='}\n'
    for path in sorted((root/'light-art').glob('*.png')):
        data=base64.b64encode(path.read_bytes()).decode()
        assets+=f"{{const im=new Image();im.src='data:image/png;base64,{data}';sprites['{path.stem}']=im;}}\n"
    game=game.replace('const welcome=el(',assets+'const welcome=el(')

    game=game.replace("['mackerel','bream','marlin'][","fishKeys[").replace(",['mackerel','bream','marlin']);",",fishKeys);")
    game=game.replace('id===3?', 'id===-1?').replace('quote(3)','quote(-1)').replace('82)*3','82)*names.length')
    game=game.replace('save.orderNo%(save.boat>1?3:2)','[0,3,1,5,4,2][save.orderNo%([3,5,6][save.boat-1])]')
    game=game.replace('[1,1.7,4][species]','fishGuide[species][6]').replace('species*.4','fishGuide[species][7]*.4').replace('15+species*3','15+fishGuide[species][7]*3')
    game=game.replace('const spot=nearest();if(Math.hypot(spot[0]-x,spot[1]-z)>30)return say(\'靠近有海鸟和水花的鱼群。\');','const spot=nearest();')
    a=game.index('activeSpot=shoals.indexOf(spot);');b=game.index("mode='等漂'",a)
    game=game[:a]+"""activeSpot=shoals.indexOf(spot);speed=0;
 const school=signalLive()&&Math.hypot(x-fishSignal.X,z-fishSignal.Z)<34;
 castLabel=school?'珍稀鱼群':Math.hypot(x-spot[0],z-spot[1])<45?spots[activeSpot]:port()?'港湾':'自由水域';
 primeHook=Math.random()<(school?.83:weather===3?.15:.025);
 species=school?fishSignal.i:pickSpecies(range(),clockHour());
 biteDelay=1.2+Math.random()*1.5+weather*.2;"""+game[b:]
    game=game.replace("chime(430,710);mode='搏鱼'","hookPulse=t;rodLoad=rodSpeed=0;chime(430,710);mode='搏鱼'")
    game=game.replace('landing(dt);const fishing','fishFeedback(dt);landing(dt);const fishing')
    a=game.index(" const backdrop=sprites['water-stage']");b=game.index(' const reeling=',a)
    game=game[:a]+""" g.save();
 const pulse=Math.exp(-Math.max(0,t-hookPulse)*10),kick=Math.sin((t-hookPulse)*68)*pulse;
 g.translate(240+kick*3+lateral*rodLoad*3,135+kick*4+rodLoad*2);
 g.scale(1.045+rodLoad*.035,1.045+rodLoad*.035);g.translate(-240,-135);
 skyArt(yaw,horizon);drawSea(false,true,horizon,245,Math.cos(yaw),Math.sin(yaw));
 const light=sunParams();g.fillStyle='rgba(16,29,52,'+(light.night*.68)+')';g.fillRect(0,horizon,480,270-horizon);
 sunPath(horizon,yaw,252);
"""+game[b:]
    game=game.replace('action*31+(reeling','action*31+rodLoad*12+(reeling').replace(" el('strain').firstElementChild.style.background"," g.restore();\n el('strain').firstElementChild.style.background").replace("spots[activeSpot]+'　·　闭港 '","castLabel+'　·　'+clockLabel()+'　·　闭港 '")
    game=game.replace('if(t>=nextSchool){rareSite=Math.floor(Math.random()*shoals.length);nextSchool=t+24+Math.random()*16}','updateSignal();')
    game=game.replace("'珍稀鱼讯 · '+(spots[rareSite]||'搜索中')","signalText()").replace('const conditions=[skies[weather]','const conditions=[clockLabel(),skies[weather]')
    game=game.replace('*210','*280').replace('/210','/280').replace('range()>420?3:range()>210','range()>560?3:range()>280').replace('[209,419,629]','[279,559,839]').replace('150+X*.19','150+X*.14').replace('133-Z*.19','133-Z*.14').replace('r*.19,0','r*.14,0')
    game=game.replace('[-241,335,2]]','[-241,335,2],[265,530,2],[-350,648,2]]').replace("'双礁深槽'];","'双礁深槽','夕照台地','北雾海沟'];").replace('45+i*22','40+i*18')
    game=game.replace(" ctx.fillStyle='#ffe39a';ctx.fillText('港'"," drawSignal(ctx,ax,az);ctx.fillStyle='#ffe39a';ctx.fillText('港'")
    a=game.index('if(!top){box(360,28');b=game.index('const objects=',a)
    section=game[a:b];section=section[section.index('drawSea(top'):].replace('drawSea(top,helm,H,cy,co,si);','drawSea(top,helm,H,cy,co,si);if(!top)sunPath(H,viewYaw,265);')
    game=game[:a]+'if(!top)skyArt(viewYaw,H);\n'+section+game[b:]
    a=game.index('shoals.forEach(([X,Z],i)=>{\n const count');b=game.index(' const a=t*.44+i',a)
    game=game[:a]+"[[-21,46],[53,100],[-120,230],[200,560],[-310,630]].forEach(([X,Z],i)=>{\n"+game[b:]
    a=game.index('if(!top){\n  for(let i=0;i<7');b=game.index('if(helm)drawBowWash()',a)
    game=game[:a]+game[b:]
    game=game.replace('出港找海鸥','选择水域').replace('海鸥盘旋处的水面有鱼影，靠近后松开 W','任何可航水域都能抛竿，按 M 查看鱼群预警。松开 W').replace('海鸥盘旋的正下方有鱼群：靠近后松油门','任何水域都能垂钓：先松油门').replace('驶到盘旋的海鸥下方，减速后按空格钓鱼','在任意水域减速后按空格钓鱼，按 M 查看珍稀鱼群')
    game=game.replace("+(i===rareSite?' ★':'')","").replace('5.8-species*.4','5.8-fishGuide[species][7]*.4').replace('species*1.45','fishGuide[species][7]*1.45')
    game=game.replace("fishFeedback(dt);landing(dt);","if(mode==='等漂'&&t-hook>=biteDelay&&bitePulseHook!==hook){bitePulseHook=hook;hookPulse=t;chime(270,410)}fishFeedback(dt);landing(dt);")
    game=game.replace("hookPulse=-100,","hookPulse=-100,bitePulseHook=-100,")
    game=game.replace("if(!top)sunPath(H,viewYaw,265);","const night=sunParams().night;if(night){g.fillStyle='rgba(8,22,47,'+night*.55+')';g.fillRect(0,top?0:H,480,270)}if(!top)sunPath(H,viewYaw,265);")
    guide='<details><summary>鱼情手册 · 活跃时段与航区</summary><p>距离为离港距离。活跃时段内更容易咬钩，航海图上的预警圈会提前 7 秒出现。</p><ul>'+''.join('<li>'+name+' · '+habitat+' · '+hours+'</li>' for name,habitat,hours in [
        ('银鳞鲭','0–330 m 浅湾','05–12 时'),('赤背鲷','70–520 m 礁坡','10–18 时'),('星纹旗鱼','480–839 m 深槽','12–20 时'),('花身鲈','0–280 m 港岸','16–次日 07 时'),('黄鳍金枪鱼','240–839 m 外海','04–11 时'),('银带鱼','120–839 m 沙洲','18–次日 06 时')])+'</ul></details>'
    game=game.replace('<button id="guideBack"',guide+'<button id="guideBack"')
    game=game.replace("clockLabel()+'　·　闭港 '+Math.ceil(voyage??0)+' 秒'", "clockLabel()+(voyage===null?'　·　港内':'　·　闭港 '+Math.ceil(voyage)+' 秒')")
    game=game.replace("welcome.style.backgroundImage='url('+sprites['water-stage'].src+')';","")
    game=game.replace('function drawSea(top,helm,H,cy,co,si){','function drawSea(top,helm,H,cy,co,si){seaSunDrawn=false;')
    game=game.replace("const c=document.querySelector('canvas'),g=c.getContext('2d'),keys=", "const c=document.querySelector('canvas');let g=c.getContext('2d');const keys=")
    game=game.replace('<button id="chartButton">','<button id="openRail">船舷钓鱼</button> <button id="chartButton">')
    game=game.replace('<script>',(root/'rail-page.html').read_text('utf-8-sig')+'<script>',1)
    game=game.replace("function leaveStation(){", (root/'rail-page.js').read_text('utf-8-sig')+"\nfunction leaveStation(){railRoute(false);")
    game=game.replace("function rescue(reason){","function rescue(reason){railRoute(false);")
    game=game.replace("if(mode!=='航行'||chartOpen||catchUntil>t||repairing())throttle=0","if(atRail||mode!=='航行'||chartOpen||catchUntil>t||repairing())throttle=0")
    game=game.replace("if(!e.repeat&&k==='c'","if(!atRail&&!e.repeat&&k==='c'").replace("if(!e.repeat&&e.key.toLowerCase()==='m')","if(!atRail&&!e.repeat&&e.key.toLowerCase()==='m')")
    game=game.replace("el('angler').hidden=!fishing;el('chartButton').disabled=fishing;if(fishing)fishingPage();","if(fishing&&!atRail)railRoute(true);el('angler').hidden=!atRail;el('chartButton').disabled=atRail;if(atRail)paintRail();")
    a=game.index(' skyArt(yaw,horizon);drawSea(');b=game.index(' const reeling=',a)
    game=game[:a]+' skyArt(yaw,horizon);railWater(horizon);\n'+game[b:]
    game=game.replace('rodLoad=rodSpeed=0;chime','slackTime=rodSide=rodLoad=rodSpeed=0;chime')
    game=game.replace('const aligned=1-Math.min(2,Math.abs(rodSide-lateral)*1.6);','const aligned=followQuality();')
    a=game.index(' tension=clamp(tension+dt*');b=game.index(' if(tension>=100',a)
    game=game[:a]+""" const mismatch=1-aligned;
 const surge=rush?11+seaState*3+(primeHook?4:0):0;
 const diveLoad=Math.max(0,diveRate)*(reel?2.4:.65);
 const load=(reel?5:-20)+surge+mismatch*(rush?46:35)+diveLoad;
 tension=clamp(tension+dt*load,0,105);
 slackTime=clamp(slackTime+dt*(tension<16?1:-2),0,2);
 const recovery=(rush?1.7:3.6+save.rod)*aligned*aligned;
 line+=dt*(Math.max(0,diveRate)*.62+(rush?1.5:0)+mismatch*4+(reel?-recovery:.45));
"""+game[b:]
    a=game.index(":rush?(pullSide()",game.index("el('instruction').textContent=caught"))
    b=game.index(';',a)
    game=game[:a]+':followHint()'+game[b:]
    game=game.replace("if(tension>=100||line>42)", "if(slackTime>=2){mode='航行';say('鱼线松了太久，鱼已脱钩。')}else if(tension>=100||line>42)")
    return game
