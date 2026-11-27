const harborQueue=[];
let harborBusy=false,harborStopped=false,harborLast=JSON.stringify(initialSave);
const harborBar=document.createElement('aside');
harborBar.style.cssText='background:#183c41;color:#f1d395;padding:9px;text-align:center;font:14px system-ui';
document.body.prepend(harborBar);
const harborStatus=document.createElement('span'),harborHome=document.createElement('a');
harborHome.href='/';harborHome.style.color='#9ee0cf';harborHome.textContent='　返回船长大厅';
harborBar.append(harborStatus,harborHome);
function harborNote(msg){harborStatus.textContent=captain+' · '+msg}
harborNote('云存档已载入');
function queueSave(state){
 const snapshot=JSON.stringify(state);
 if(snapshot===harborLast||harborStopped)return;
 harborLast=snapshot;harborQueue.push(snapshot);flushHarbor();
}
async function flushHarbor(){
 if(harborBusy||harborStopped)return;
 harborBusy=true;
 try{
  while(harborQueue.length){
   harborNote('正在保存');
   const response=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({captain,revision,state:JSON.parse(harborQueue[0])})});
   if(response.status===409||response.status===401){harborStopped=true;harborNote('同步暂停，请重新登录并载入最新进度');return}
   if(response.status===413){
    harborQueue.shift();harborNote('存档过大，请在船坞清除导入的涂装后再保存');
    if(!harborQueue.length)return;
    continue;
   }
   if(!response.ok)throw Error();
   revision=await response.json();harborQueue.shift();
  }
  harborNote('云存档已保存');
 }catch{harborNote('连接中断，正在重试');setTimeout(flushHarbor,3000)}finally{harborBusy=false}
}
window.addEventListener('beforeunload',e=>{if(harborQueue.length){e.preventDefault();e.returnValue=''}});
