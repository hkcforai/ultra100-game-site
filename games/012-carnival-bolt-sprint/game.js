const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay');
const startBtn=document.getElementById('startBtn');
const keys=new Set();
const hero={x:180,y:470,w:58,h:74,vx:0,vy:0,onGround:true};
let state={running:false,score:0,best:0,distance:0,speed:310,stars:0,obstacles:[],pickups:[],confetti:[]};

function resetGame(){state.running=true;state.score=0;state.distance=0;state.speed=310;state.stars=0;state.obstacles=[];state.pickups=[];state.confetti=[];hero.x=180;hero.y=470;hero.vx=0;hero.vy=0;hero.onGround=true;}
function show(title,text,btn='重新开始'){overlay.classList.remove('hidden');overlay.querySelector('h1').textContent=title;overlay.querySelector('p').innerHTML=text;startBtn.textContent=btn;}
function spawnObstacle(){const kind=['锤箱','弹簧盒','齿轮轮'][Math.floor(Math.random()*3)];const laneY=470;state.obstacles.push({x:1180,y:laneY,kind,w:kind==='齿轮轮'?66:58,h:kind==='锤箱'?92:64,spin:0});}
function spawnPickup(){state.pickups.push({x:1160,y:390+Math.random()*70,pulse:0});}
function burst(x,y,color,count){for(let i=0;i<count;i++)state.confetti.push({x,y,vx:(Math.random()-.5)*280,vy:(Math.random()-.8)*220,life:.4+Math.random()*.7,color,size:4+Math.random()*6});}

function startGame(){overlay.classList.add('hidden');resetGame();}
startBtn.addEventListener('click',startGame);
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','a','d','w',' '].includes(k)||e.key.startsWith('Arrow'))e.preventDefault();if(!e.repeat&&k===' '&&!state.running)startGame();if(!e.repeat&&(k==='arrowup'||k==='w')&&hero.onGround&&state.running){hero.vy=-540;hero.onGround=false;}keys.add(k==='arrowleft'?'arrowleft':k==='arrowright'?'arrowright':k==='arrowup'?'arrowup':k);});
document.addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k==='arrowleft'?'arrowleft':k==='arrowright'?'arrowright':k==='arrowup'?'arrowup':k);});

let obstacleTimer=0,pickupTimer=.9,last=performance.now();
function update(dt){
  state.confetti=state.confetti.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*400;return p.life>0;});
  if(!state.running)return;
  state.distance+=state.speed*dt*.1;state.score+=dt*(15+state.speed*.03+state.stars*.4);state.speed=Math.min(760,310+state.distance*1.8);
  hero.vx=0;if(keys.has('arrowleft')||keys.has('a'))hero.vx=-340;if(keys.has('arrowright')||keys.has('d'))hero.vx=340;hero.x=Math.max(90,Math.min(420,hero.x+hero.vx*dt));
  hero.vy+=dt*980;hero.y+=hero.vy*dt;if(hero.y>=470){hero.y=470;hero.vy=0;hero.onGround=true;}
  obstacleTimer-=dt;pickupTimer-=dt;if(obstacleTimer<=0){spawnObstacle();obstacleTimer=Math.max(.42,.95-state.distance*.001);}if(pickupTimer<=0){spawnPickup();pickupTimer=.9+Math.random()*.8;}
  state.obstacles=state.obstacles.filter(o=>{o.x-=state.speed*dt;o.spin+=dt*7;const hit=hero.x+hero.w/2>o.x-o.w/2&&hero.x-hero.w/2<o.x+o.w/2&&hero.y+hero.h/2>o.y-o.h/2&&hero.y-hero.h/2<o.y+o.h/2;if(hit){state.running=false;state.best=Math.max(state.best,Math.floor(state.score));burst(hero.x,hero.y,'#ff6ca8',34);show('玩具赛道翻车',`本次得分 <strong>${Math.floor(state.score)}</strong>，冲刺距离 <strong>${Math.floor(state.distance)} 米</strong>，收集星星 <strong>${state.stars}</strong>。再来一次，把赛道拧顺。`);return false;}return o.x>-120;});
  state.pickups=state.pickups.filter(p=>{p.x-=state.speed*dt;p.pulse+=dt*6;const dx=hero.x-p.x,dy=(hero.y-20)-p.y;if(dx*dx+dy*dy<34*34){state.stars+=1;state.score+=80;burst(p.x,p.y,'#ffd44d',14);return false;}return p.x>-50;});
}
function draw(){
  ctx.fillStyle='#8ad9ff';ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#fff1b8':'#ffb7d7';ctx.beginPath();ctx.arc(80+i*95,90+Math.sin(i+performance.now()*0.002)*18,34,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='#ffdf75';ctx.fillRect(0,520,canvas.width,120);
  for(let i=0;i<canvas.width;i+=70){ctx.fillStyle=i%140===0?'#ff8c42':'#7be495';ctx.fillRect(i,520,46,120);} 
  ctx.fillStyle='#5ec8f8';ctx.fillRect(70,420,420,16);ctx.fillStyle='#3ca6d6';ctx.fillRect(70,436,420,64);
  for(let i=0;i<8;i++){ctx.fillStyle=i%2?'#fff':'#ff5a92';ctx.fillRect(84+i*48,448,28,40);}
  state.pickups.forEach(p=>{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.pulse);ctx.fillStyle='#ffd44d';ctx.beginPath();for(let i=0;i<10;i++){const a=Math.PI/5*i,r=i%2?10:20;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.restore();});
  state.obstacles.forEach(o=>{ctx.save();ctx.translate(o.x,o.y);if(o.kind==='齿轮轮'){ctx.rotate(o.spin);ctx.fillStyle='#8b7aa8';for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.fillRect(20,-8,16,16);}ctx.beginPath();ctx.arc(0,0,28,0,Math.PI*2);ctx.fill();}else if(o.kind==='锤箱'){ctx.fillStyle='#ff7b54';ctx.fillRect(-26,-44,52,88);ctx.fillStyle='#7d4f50';ctx.fillRect(12,-60,12,42);}else{ctx.fillStyle='#8d7aff';ctx.fillRect(-28,-28,56,56);ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(18,0);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(0,18);ctx.stroke();}ctx.restore();});
  ctx.save();ctx.translate(hero.x,hero.y);ctx.fillStyle='#ff6ca8';ctx.fillRect(-24,-56,48,58);ctx.fillStyle='#7fe7ff';ctx.fillRect(-18,-18,36,24);ctx.fillStyle='#7f5f3f';ctx.fillRect(-30,6,60,14);ctx.fillStyle='#6b4f3b';ctx.beginPath();ctx.arc(-16,24,10,0,Math.PI*2);ctx.arc(16,24,10,0,Math.PI*2);ctx.fill();ctx.restore();
  state.confetti.forEach(p=>{ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);ctx.globalAlpha=1;});
  ctx.fillStyle='rgba(255,250,241,.88)';ctx.fillRect(20,18,390,86);ctx.strokeStyle='#ff8c42';ctx.lineWidth=4;ctx.strokeRect(20,18,390,86);ctx.fillStyle='#9e4260';ctx.font='900 24px Comic Sans MS';ctx.fillText(`得分 ${Math.floor(state.score)}`,38,52);ctx.fillText(`星星 ${state.stars}`,38,84);ctx.fillText(`速度 ${Math.floor(state.speed)}`,210,52);ctx.fillText(`距离 ${Math.floor(state.distance)} 米`,210,84);
  if(!state.running){ctx.fillStyle='#9e4260';ctx.font='700 18px Comic Sans MS';ctx.fillText('按空格也可开始 / 重开',760,44);}
}
function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}
show('嘉年华螺栓冲刺','按住左右移动，按上跳跃，收集发条星星，躲开会越来越快的玩具机关。按空格也可开局。','开始游戏');requestAnimationFrame(loop);
