const canvas=document.getElementById("game");
const ctx=canvas.getContext("2d");
const overlay=document.getElementById("overlay");
const startBtn=document.getElementById("startBtn");
const keys=new Set();
const levels=Array.from({length:8},(_,i)=>({size:5+i%3,passengers:2+Math.floor(i/2),time:34-i,blockers:3+i*2}));
let level=0,running=false,gridSize=5,cell=88,state,taxi,totalScore=0;

function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function randInt(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function gridToWorld(x,y){const startX=550-gridSize*cell/2+cell/2,startY=330-gridSize*cell/2+cell/2;return {x:startX+x*cell,y:startY+y*cell};}
function randomFree(used){let p;do{p=`${randInt(0,gridSize-1)}-${randInt(0,gridSize-1)}`;}while(used.has(p));used.add(p);const [x,y]=p.split('-').map(Number);return {x,y};}
function buildLevel(){
  const cfg=levels[level];gridSize=cfg.size;cell=Math.floor(420/gridSize);const used=new Set();
  taxi={x:0,y:gridSize-1,pixel:gridToWorld(0,gridSize-1)};used.add(`0-${gridSize-1}`);
  state={time:cfg.time,score:0,deliveries:0,target:cfg.passengers,passenger:null,destination:null,blockers:new Set(),hint:"先接人"};
  while(state.blockers.size<cfg.blockers){const p=randomFree(used);if((p.x===0&&p.y===gridSize-1)||(p.x===gridSize-1&&p.y===0))continue;state.blockers.add(`${p.x}-${p.y}`);}spawnPassenger();
}
function spawnPassenger(){const used=new Set(state.blockers);used.add(`${taxi.x}-${taxi.y}`);const p=randomFree(used);const d=randomFree(used);state.passenger=p;state.destination=d;state.hint='乘客上车';}
function startGame(){level=0;totalScore=0;running=true;overlay.classList.add('hidden');buildLevel();}
function nextLevel(){if(level===levels.length-1){running=false;show('夜班全胜',`你连跑了 <strong>8</strong> 个午夜班次，最终得分 <strong>${state.scoreTotal}</strong>。`, '再跑一轮');return;}level+=1;buildLevel();}
function show(title,text,btn='重新开始'){overlay.classList.remove('hidden');overlay.querySelector('h1').textContent=title;overlay.querySelector('p').innerHTML=text;startBtn.textContent=btn;}
function move(dx,dy){if(!running)return;const nx=clamp(taxi.x+dx,0,gridSize-1),ny=clamp(taxi.y+dy,0,gridSize-1);if(state.blockers.has(`${nx}-${ny}`))return;taxi.x=nx;taxi.y=ny;const target=gridToWorld(nx,ny);taxi.pixel=target;if(state.passenger&&nx===state.passenger.x&&ny===state.passenger.y){state.passenger=null;state.hint='送去终点';state.score+=80+Math.ceil(state.time*3);}else if(!state.passenger&&nx===state.destination.x&&ny===state.destination.y){state.deliveries+=1;state.score+=140+Math.ceil(state.time*4);if(state.deliveries>=state.target){state.scoreTotal=(state.scoreTotal||0)+state.score;nextLevel();return;}spawnPassenger();}}
startBtn.addEventListener('click',()=>{overlay.classList.add('hidden');startGame();});
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(k)||e.key.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;if(k===' '&&!running){startGame();return;}if(k==='arrowup'||k==='w')move(0,-1);if(k==='arrowdown'||k==='s')move(0,1);if(k==='arrowleft'||k==='a')move(-1,0);if(k==='arrowright'||k==='d')move(1,0);keys.add(k);});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
function update(dt){if(!running)return;state.time-=dt;if(state.time<=0){running=false;show('午夜超时',`第 <strong>${level+1}</strong> 夜没能在规定时间内完成接送。已完成 <strong>${state.deliveries}</strong> / ${state.target} 单。`);}}
function draw(){ctx.fillStyle='#0e0d14';ctx.fillRect(0,0,1100,640);for(let i=0;i<90;i++){ctx.fillStyle=`rgba(255,${180+i%50},90,${0.03+(i%5)*0.01})`;ctx.fillRect((i*83)%1100,430+(i*37)%210,50,2);}ctx.fillStyle='#17131e';ctx.fillRect(230,80,640,480);ctx.strokeStyle='#6f5832';ctx.lineWidth=6;ctx.strokeRect(230,80,640,480);
  const startX=550-gridSize*cell/2,startY=320-gridSize*cell/2;
  for(let y=0;y<gridSize;y++)for(let x=0;x<gridSize;x++){
    const wx=startX+x*cell,wy=startY+y*cell;ctx.fillStyle=(x+y)%2?'#201824':'#18131d';ctx.fillRect(wx,wy,cell-4,cell-4);if(state?.blockers.has(`${x}-${y}`)){ctx.fillStyle='#5d2c2c';ctx.fillRect(wx+14,wy+14,cell-32,cell-32);ctx.strokeStyle='#b85f5f';ctx.beginPath();ctx.moveTo(wx+18,wy+18);ctx.lineTo(wx+cell-22,wy+cell-22);ctx.moveTo(wx+cell-22,wy+18);ctx.lineTo(wx+18,wy+cell-22);ctx.stroke();}}
  if(state){
    if(state.destination){const p=gridToWorld(state.destination.x,state.destination.y);ctx.fillStyle='#d3b25c';ctx.fillRect(p.x-26,p.y-26,52,52);ctx.fillStyle='#fff3cb';ctx.fillRect(p.x-10,p.y-10,20,20);}    
    if(state.passenger){const p=gridToWorld(state.passenger.x,state.passenger.y);ctx.fillStyle='#86d5ff';ctx.beginPath();ctx.arc(p.x,p.y,18,0,Math.PI*2);ctx.fill();ctx.fillStyle='#143247';ctx.fillRect(p.x-8,p.y+18,16,22);}    
    const tp=gridToWorld(taxi.x,taxi.y);ctx.fillStyle='#f4c15f';ctx.fillRect(tp.x-26,tp.y-18,52,36);ctx.fillStyle='#111';ctx.fillRect(tp.x-12,tp.y-10,24,14);ctx.beginPath();ctx.arc(tp.x-16,tp.y+20,8,0,Math.PI*2);ctx.arc(tp.x+16,tp.y+20,8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(19,15,24,.88)';ctx.fillRect(24,18,380,98);ctx.strokeStyle='#8f6b3b';ctx.strokeRect(24,18,380,98);ctx.fillStyle='#ffd27a';ctx.font='900 24px Segoe UI';ctx.fillText(`第 ${level+1} 夜`,42,52);ctx.fillText(`剩余 ${state.time.toFixed(1)} 秒`,42,86);ctx.fillStyle='#f8e3c0';ctx.font='700 20px Segoe UI';ctx.fillText(`订单 ${state.deliveries}/${state.target}`,210,52);ctx.fillText(`本关分 ${state.score}`,210,86);ctx.fillText(state.hint,840,48);ctx.fillStyle='#b8a58b';ctx.font='600 16px Segoe UI';ctx.fillText('空格可开局/重开',850,76);
  }}
let last=performance.now();function loop(now){const dt=Math.min(0.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop);}show('午夜路网接客','你是午夜值班出租车。使用 <strong>方向键</strong> 或 <strong>WASD</strong> 在路网格子中移动，先接上闪烁乘客，再把他送到金色终点。每关都有时间限制与更多封路，连续完成 8 夜班。');requestAnimationFrame(loop);