const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay');
const startBtn=document.getElementById('startBtn');

const trackYs=[150,250,350,450];
const colors=['#f25f5c','#4ad66d','#58a6ff','#ffbf3a'];
const colorNames=['赤红','荧绿','电蓝','熔金'];
const switches=[{x:280,state:0},{x:430,state:0},{x:580,state:0},{x:730,state:0}];
let level=1,running=false,state;

function makeTrain(i){
  const color=i%4;
  return {x:-120-i*180,y:trackYs[Math.floor(Math.random()*4)],target:color,color,speed:80+level*12,done:false,wrong:false};
}
function resetLevel(){
  state={trains:Array.from({length:5+level},(_,i)=>makeTrain(i)),score:0,cleared:0,accidents:0,message:'',flash:0};
  switches.forEach((s,idx)=>s.state=idx);
}
function startGame(){level=1;running=true;resetLevel();overlay.classList.add('hidden');}
function show(title,text,btn='重新开始'){overlay.classList.remove('hidden');overlay.querySelector('h1').textContent=title;overlay.querySelector('p').innerHTML=text;startBtn.textContent=btn;}
function setSwitch(index){if(!running)return;switches[index].state=(switches[index].state+1)%4;}

document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(['1','2','3','4','q','w','e','r',' '].includes(k)) e.preventDefault();
  if(!e.repeat&&k===' '&&!running) startGame();
  if(e.repeat) return;
  if(k==='1'||k==='q') setSwitch(0);
  if(k==='2'||k==='w') setSwitch(1);
  if(k==='3'||k==='e') setSwitch(2);
  if(k==='4'||k==='r') setSwitch(3);
});
startBtn.addEventListener('click',startGame);

function routeY(train){
  let lane=Math.round((train.y-150)/100);
  switches.forEach(sw=>{if(train.x>sw.x-20) lane=sw.state;});
  return trackYs[Math.max(0,Math.min(3,lane))];
}
function update(dt){
  if(!state) resetLevel();
  state.flash=Math.max(0,state.flash-dt*2);
  if(!running) return;
  for(const train of state.trains){
    if(train.done||train.wrong) continue;
    train.y += (routeY(train)-train.y)*dt*7;
    train.x += train.speed*dt;
    if(train.x>980){
      const lane=Math.round((train.y-150)/100);
      if(lane===train.target){
        train.done=true; state.cleared+=1; state.score+=100+level*20;
      }else{
        train.wrong=true; state.accidents+=1; state.flash=1;
      }
    }
  }
  if(state.accidents>0){running=false;show('调度事故',`有列车被导入了错误接收轨。你停在第 <strong>${level}</strong> 关。先看颜色，再切道岔。`);return;}
  if(state.cleared===state.trains.length){
    if(level>=8){running=false;show('钢轨全线畅通','8 关调度全部零事故完成。整座厂房的重载轨道已经听你指挥。','再调一次');return;}
    level+=1;resetLevel();
  }
}
function drawTrack(y,index){
  ctx.strokeStyle='#969ba1';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(40,y);ctx.lineTo(1030,y);ctx.stroke();
  for(let x=40;x<1030;x+=36){ctx.strokeStyle='rgba(40,40,40,.6)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x,y+12);ctx.stroke();}
  ctx.fillStyle=colors[index];ctx.fillRect(988,y-24,60,48);
  ctx.fillStyle='#111';ctx.font='700 16px Arial';ctx.fillText(colorNames[index],992,y+5);
}
function draw(){
  ctx.fillStyle='#1b1f22';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#2a2f34';ctx.fillRect(0,96,canvas.width,470);
  for(let i=0;i<4;i++) drawTrack(trackYs[i],i);
  switches.forEach((sw,idx)=>{
    ctx.fillStyle='#ffbf3a';ctx.fillRect(sw.x-16,88,32,40);
    ctx.fillStyle='#23262a';ctx.fillRect(sw.x-5,88,10,28);
    ctx.strokeStyle=colors[sw.state];ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(sw.x,128);ctx.lineTo(sw.x+55,trackYs[sw.state]);ctx.stroke();
    ctx.fillStyle='#f6ead0';ctx.font='900 18px Arial';ctx.fillText(String(idx+1),sw.x-5,116);
  });
  state?.trains?.forEach(train=>{
    if(train.done) return;
    ctx.fillStyle=colors[train.color];ctx.fillRect(train.x-44,train.y-18,88,36);
    ctx.fillStyle='#25282b';ctx.fillRect(train.x+18,train.y-14,22,28);
    ctx.fillStyle='#111';ctx.beginPath();ctx.arc(train.x-24,train.y+22,10,0,Math.PI*2);ctx.arc(train.x+24,train.y+22,10,0,Math.PI*2);ctx.fill();
  });
  ctx.fillStyle='#111315';ctx.fillRect(20,16,1060,60);
  ctx.strokeStyle='#5b6166';ctx.strokeRect(20,16,1060,60);
  ctx.fillStyle='#f8f1d1';ctx.font='900 24px Arial';ctx.fillText(`第 ${level} 关`,36,54);ctx.fillText(`完成 ${state?.cleared??0}/${state?.trains?.length??0}`,180,54);ctx.fillText(`得分 ${state?.score??0}`,390,54);ctx.fillText('按 1/2/3/4 或 Q/W/E/R 切换道岔',690,54);
  if(state?.flash>0){ctx.fillStyle=`rgba(255,70,70,${state.flash*.35})`;ctx.fillRect(0,0,canvas.width,canvas.height);}
}
let last=performance.now();function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}
resetLevel();show('合金轨道切换','用 1/2/3/4 或 Q/W/E/R 切换四个道岔，让每列车进入对应颜色的接收轨。按空格也可开局。','开始游戏');requestAnimationFrame(loop);
