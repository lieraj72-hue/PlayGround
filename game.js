const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
let W=1280,H=720,scale=1,dpr=1,playing=false,paused=false,last=0;
const keys={};let joystick={x:0,y:0};
const player={x:205,y:400,r:12,speed:145,hp:100,food:100,water:100,inv:[],facing:1};
let resources=[],enemies=[],zone='north',day=1,minute=480,objective=0,won=false;
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(r.width*dpr);canvas.height=Math.floor(r.height*dpr);W=r.width;H=r.height;ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);
const mapRects=[
 {x:0,y:0,w:.42,h:1,c:'#566258'}, {x:.58,y:0,w:.42,h:1,c:'#5b5961'},
 {x:.42,y:0,w:.16,h:1,c:'#252a27'}
];
const decor=[];
function rng(){let x=0;for(let i=0;i<resources.length;i++)x+=resources[i].type.length;return x}
function reset(){
 player.x=W*.18;player.y=H*.58;player.hp=100;player.food=100;player.water=100;player.inv=[];objective=0;day=1;minute=480;zone='north';resources=[];enemies=[];won=false;
 const spots=[[.08,.25],[.18,.18],[.26,.38],[.68,.2],[.74,.42],[.86,.27],[.82,.72],[.64,.64],[.28,.76],[.12,.68],[.92,.65],[.72,.82]];
 spots.forEach((p,i)=>resources.push({x:p[0]*1280,y:p[1]*720,type:i%3===0?'Comida':i%3===1?'Agua':'Chatarra',collected:false,respawn:0}));
 enemies=[{x:.65*1280,y:.42*720,r:13,patrol:.12*1280,base:.65*1280,dir:1},{x:.78*1280,y:.75*720,r:13,patrol:.18*1280,base:.78*1280,dir:-1},{x:.88*1280,y:.52*720,r:13,patrol:.1*1280,base:.88*1280,dir:1}];
 updateHud(); }
function sx(v){return v/1280*W}function sy(v){return v/720*H}
function draw(){
 ctx.clearRect(0,0,W,H);
 // world base
 ctx.fillStyle='#59675d';ctx.fillRect(0,0,W*.42,H);ctx.fillStyle='#68616a';ctx.fillRect(W*.58,0,W*.42,H);ctx.fillStyle='#252927';ctx.fillRect(W*.42,0,W*.16,H);
 // ground texture
 for(let i=0;i<75;i++){let x=((i*137)%1280)/1280*W,y=((i*83+31)%720)/720*H;ctx.fillStyle=i%2?'rgba(20,30,24,.12)':'rgba(220,210,180,.06)';ctx.fillRect(x,y,2+(i%4),2+(i%3))}
 // north/south zone signs
 ctx.fillStyle='rgba(10,15,12,.7)';ctx.fillRect(18,108,150,38);ctx.fillRect(W-168,108,150,38);ctx.fillStyle='#cbd0bc';ctx.font='600 12px Barlow Condensed';ctx.fillText('ASENTAMIENTO VARÓN',29,132);ctx.fillStyle='#d9cbd8';ctx.fillText('ASENTAMIENTO MUJER',W-157,132);
 // fence / divide
 ctx.fillStyle='#151a17';ctx.fillRect(W*.42-4,0,W*.16+8,H);
 ctx.strokeStyle='#8c8b7a';ctx.lineWidth=2;ctx.setLineDash([10,7]);ctx.beginPath();ctx.moveTo(W*.42,0);ctx.lineTo(W*.42,H);ctx.moveTo(W*.58,0);ctx.lineTo(W*.58,H);ctx.stroke();ctx.setLineDash([]);
 // gate
 ctx.fillStyle='#3b4038';ctx.fillRect(W*.495-28,H*.42,56,H*.18);ctx.strokeStyle='#8c907f';ctx.strokeRect(W*.495-28,H*.42,56,H*.18);
 ctx.fillStyle='#bbb39d';ctx.font='700 11px Barlow Condensed';ctx.fillText('PUERTA CERRADA',W*.495-42,H*.38);
 // structures
 drawBuilding(sx(95),sy(130),sx(160),sy(95),'N-07','#343d35');drawBuilding(sx(965),sy(155),sx(180),sy(100),'M-12','#49454a');drawBuilding(sx(995),sy(565),sx(150),sy(75),'INVERNADERO','#3e4941');
 // resources
 resources.forEach(r=>{if(r.collected)return;let x=sx(r.x),y=sy(r.y);ctx.save();ctx.translate(x,y);ctx.fillStyle=r.type==='Agua'?'#78adb1':r.type==='Comida'?'#c3ae67':'#a8a99e';ctx.beginPath();ctx.arc(0,0,8,0,7);ctx.fill();ctx.strokeStyle='#222';ctx.stroke();ctx.fillStyle='#111';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(r.type==='Agua'?'~':r.type==='Comida'?'!':'■',0,4);ctx.restore()});
 // enemies
 enemies.forEach(e=>{let x=sx(e.x),y=sy(e.y);ctx.fillStyle='#4a2e2a';ctx.beginPath();ctx.arc(x,y,sy(e.r),0,7);ctx.fill();ctx.fillStyle='#b0aa9a';ctx.fillRect(x-5,y-17,10,13);ctx.fillStyle='#d59b69';ctx.fillRect(x-4,y-19,8,6)});
 // player
 let x=sx(player.x),y=sy(player.y);ctx.save();ctx.translate(x,y);ctx.fillStyle='#d0aa72';ctx.fillRect(-6,-15,12,8);ctx.fillStyle='#313e35';ctx.fillRect(-9,-7,18,22);ctx.fillStyle='#1a211d';ctx.fillRect(-8,14,7,12);ctx.fillRect(2,14,7,12);ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(player.facing>0?8:-8,-3);ctx.lineTo(player.facing>0?18:-18,4);ctx.stroke();ctx.restore();
 // darkness at edges
 let grad=ctx.createRadialGradient(W*.5,H*.5,H*.15,W*.5,H*.5,W*.75);grad.addColorStop(.55,'rgba(0,0,0,0)');grad.addColorStop(1,'rgba(0,0,0,.38)');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
}
function drawBuilding(x,y,w,h,label,color){ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x+8,y+8,w,h);ctx.fillStyle=color;ctx.fillRect(x,y,w,h);ctx.strokeStyle='#777c70';ctx.strokeRect(x,y,w,h);ctx.fillStyle='#aaa';ctx.font='600 10px Barlow Condensed';ctx.fillText(label,x+10,y+h-10)}
function update(dt){if(!playing||paused)return;
 let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0)+joystick.x,dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)+joystick.y;let l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
 player.x=Math.max(15,Math.min(1265,player.x+dx*player.speed*dt));player.y=Math.max(110,Math.min(705,player.y+dy*player.speed*dt));if(Math.abs(dx)>0)player.facing=dx>0?1:-1;
 player.food=Math.max(0,player.food-dt*.45);player.water=Math.max(0,player.water-dt*.6);if(player.food<=0||player.water<=0)player.hp=Math.max(0,player.hp-dt*2);
 minute+=dt*2.2;if(minute>=1440){minute-=1440;day++}
 // crossing logic
 if(player.x>W/1280*530&&player.x<W/1280*750){/* border */}
 zone=player.x<1280*.42?'north':player.x>1280*.58?'south':'neutral';
 // enemy patrol and damage
 enemies.forEach(e=>{e.x=e.base+Math.sin(performance.now()/2200+e.base)*e.patrol;let dxp=(e.x-player.x),dyp=(e.y-player.y),dist=Math.hypot(dxp,dyp);if(dist<34)player.hp=Math.max(0,player.hp-dt*12)});
 if(player.hp<=0)end(false,'SUPERVIVENCIA FALLIDA','Tu cuerpo no resistió la zona dividida.');
 // resource prompt
 let near=null;resources.forEach(r=>{if(r.collected)return;if(Math.hypot(sx(r.x)-sx(player.x),sy(r.y)-sy(player.y))<36)near=r});
 let prompt=$('prompt');if(near){prompt.classList.remove('hidden');prompt.textContent='[ E ] RECOGER '+near.type}else prompt.classList.add('hidden');
 updateHud(); }
function collect(){let near=null;resources.forEach(r=>{if(!r.collected&&Math.hypot(r.x-player.x,r.y-player.y)<45)near=r});if(!near)return;if(player.inv.length>=8){$('prompt').textContent='MOCHILA LLENA';return}near.collected=true;player.inv.push(near.type);objective++;if(objective>=3){objective=3;setTimeout(()=>end(true,'MISIÓN COMPLETADA','Conseguiste los suministros necesarios para activar el refugio antes del anochecer.'),300)}updateHud()}
function useItem(){if(!player.inv.length)return;let i=player.inv.length-1,type=player.inv[i];if(type==='Comida')player.food=Math.min(100,player.food+30);if(type==='Agua')player.water=Math.min(100,player.water+35);if(type==='Chatarra')player.hp=Math.min(100,player.hp+8);player.inv.pop();updateHud()}
function updateHud(){
 $('hp-bar').style.width=player.hp+'%';$('food-bar').style.width=player.food+'%';$('water-bar').style.width=player.water+'%';$('hp-text').textContent=Math.ceil(player.hp);$('food-text').textContent=Math.ceil(player.food);$('water-text').textContent=Math.ceil(player.water);
 $('objective-bar').style.width=(objective/3*100)+'%';$('objective-text').textContent=objective>=3?'Refugio abastecido':'Recolecta 3 suministros ('+objective+'/3)';$('bag-count').textContent=player.inv.length+'/8';$('day').textContent=String(day).padStart(2,'0');let h=Math.floor(minute/60)%24,m=Math.floor(minute%60);$('time').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
 let slots=$('slots');slots.innerHTML='';for(let i=0;i<8;i++){let d=document.createElement('div');d.className='slot';if(player.inv[i]){let type=player.inv[i];d.innerHTML=(type==='Comida'?'▦':type==='Agua'?'~':'⬡')+'<small>'+type+'</small>'}slots.appendChild(d)}
 let north=player.x<1280*.42;$('zone-name').textContent=north?'ASENTAMIENTO VARÓN':'ASENTAMIENTO MUJER';$('portrait').style.borderColor=north?'#aeb09f':'#c0aabd'}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}
function start(){reset();$('title-screen').classList.add('hidden');$('end-screen').classList.add('hidden');$('pause-screen').classList.add('hidden');$('hud').classList.remove('hidden');if(matchMedia('(pointer:coarse)').matches)$('mobile-controls').classList.remove('hidden');playing=true;paused=false}
function end(win,title,copy){playing=false;won=win;$('end-eyebrow').textContent=win?'MISIÓN COMPLETADA':'PARTIDA TERMINADA';$('end-title').textContent=title;$('end-copy').textContent=copy;$('end-screen').classList.remove('hidden')}
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key==='e'||e.key==='E')collect();if(e.key==='q'||e.key==='Q')useItem();if(e.key==='Escape'&&playing)togglePause()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
$('start-btn').onclick=start;$('again-btn').onclick=start;$('restart-btn').onclick=start;$('resume-btn').onclick=togglePause;$('pause-btn').onclick=togglePause;
function togglePause(){if(!playing)return;paused=!paused;$('pause-screen').classList.toggle('hidden',!paused)}
// touch joystick
const joy=$('joystick'),stick=$('stick');let joyId=null;function joyMove(e){let t=[...e.touches].find(x=>x.identifier===joyId)||e.touches[0];if(!t)return;let r=joy.getBoundingRect();let dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2);let m=Math.min(38,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);joystick.x=Math.cos(a)*m/38;joystick.y=Math.sin(a)*m/38;stick.style.transform=`translate(${Math.cos(a)*m}px,${Math.sin(a)*m}px)`}
joy.addEventListener('touchstart',e=>{joyId=e.touches[0].identifier;joyMove(e)},{passive:false});joy.addEventListener('touchmove',e=>{e.preventDefault();joyMove(e)},{passive:false});joy.addEventListener('touchend',()=>{joyId=null;joystick.x=joystick.y=0;stick.style.transform=''});
$('action-btn').addEventListener('touchstart',e=>{e.preventRepeat;collect()}, {passive:false});
resize();reset();draw();requestAnimationFrame(loop);
