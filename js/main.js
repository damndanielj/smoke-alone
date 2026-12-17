$('radio').onclick=()=>{
  station=(station+1)%3;audioInit();
  $('radio').textContent=ST[station]?'♪ Radio: '+ST[station].name:'♪ Radio: spenta';
};

/* ---------- input ---------- */
cv.addEventListener('pointerdown',ev=>{
  if(!st.playing)return;
  const r=cv.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*W,y=(ev.clientY-r.top)/r.height*H;
  if(Math.abs(x-bin.x)<14&&y>bin.y-28&&y<bin.y+8){goBin();return}   // tocco sul cestino
  const b=benches.find(b=>x>=b.x-6&&x<=b.x+b.w+6&&y>=b.y-34&&y<=b.y+24);
  if(b){
    /* posto più vicino al tocco tra quelli liberi */
    const want=clamp(Math.floor((x-b.x)/(b.w/3)),0,2);
    const free=[0,1,2].filter(i=>!b.seats[i]||b.seats[i]===player).sort((p,q)=>Math.abs(p-want)-Math.abs(q-want));
    if(!free.length){$('hint').textContent='Panchina piena, prova un\'altra.';return}
    const i=free[0];
    if(player.seat&&player.seat.b===b&&player.seat.i===i)return;
    goSeat(player,b,i);player.sitT=Date.now();rete.muovi();
    return;
  }
  stand(player);player.pending=null;
  const inGap=x>=GAP.x0&&x<=GAP.x1;
  if(inGap&&y<44){player.tx=clamp(x,GAP.x0+14,GAP.x1-14);player.ty=-34}        // esci da sopra
  else if(inGap&&y>H-24){player.tx=clamp(x,GAP.x0+14,GAP.x1-14);player.ty=H+34} // esci da sotto
  else{player.tx=clamp(x,24,336);player.ty=clamp(y,60,480)}
  rete.muovi();   // online: si manda solo il punto di arrivo
});
$('again').onclick=()=>{audioInit();startSession();setTimeout(()=>sfx('light'),150)};
$('gotit').onclick=()=>{$('howto').hidden=true;try{localStorage.setItem('smokealone.comefunziona','1')}catch(e){}};
$('stop').onclick=()=>{$('end').hidden=true;$('bye').hidden=false};
$('back').onclick=()=>{$('bye').hidden=true;audioInit();startSession();setTimeout(()=>sfx('light'),150)};
$('edit').onclick=()=>{$('bye').hidden=true;$('start').hidden=false};
$('stub').onclick=endSession;

/* suoni retro su tutti i pulsanti (le reazioni hanno già il loro) */
document.addEventListener('pointerdown',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.closest('#rx')&&!b.classList.contains('wide'))return;
  sfx(b.classList.contains('go')||b.classList.contains('wide')?'ok':'tap');
},true);
$('mute').onclick=()=>{
  audioInit();setMuted(!muted);
  $('mute').textContent='Suoni: '+(muted?'no':'sì');$('mute').setAttribute('aria-pressed',muted);
};

/* schermata di caricamento: il primo tocco accende l'audio e la musica */
function leaveIntro(){
  const l=$('load');if(l.classList.contains('out'))return;
  audioInit();sfx('light');
  l.classList.add('out');setTimeout(()=>{l.hidden=true;intro.stop()},400);
}
$('load').addEventListener('click',leaveIntro);
$('load').addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' ')leaveIntro()});
$('online').textContent=npcs.length+1;
$('picked').textContent=st.picked;

/* ---------- ciclo ---------- */
let last=performance.now();
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;update(dt);
  ctx.setTransform(S,0,0,S,0,0);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(ground,0,0);
  lamps.forEach(glow);
  for(const b of butts){
    R(b.x,b.y,4,2,'#d9d3c3');R(b.x+4,b.y,2,2,'#c98a4a');R(b.x,b.y+2,6,1,'rgba(0,0,0,.35)');
    if((t/1000+(b.x*7+b.y)%10/5)%2.2<.18){R(b.x+2,b.y-5,1,3,'#f9c846');R(b.x+1,b.y-4,3,1,'#f9c846')}   // luccichio
  }
  const list=[];
  trees.forEach(o=>list.push({k:o.y+4,f:()=>drawTree(o)}));
  lamps.forEach(o=>list.push({k:o.y,f:()=>drawLamp(o)}));
  benches.forEach(o=>list.push({k:o.y+8,f:()=>drawBench(o)}));
  list.push({k:bin.y,f:drawBin});
  all().forEach(o=>list.push({k:o.seat?o.seat.b.y+8.5:o.y,f:()=>drawChar(o)}));
  list.sort((a,b)=>a.k-b.k).forEach(o=>o.f());
  for(const p of smoke)R(p.x,p.y,p.s,p.s,'rgba(226,232,240,'+p.a.toFixed(2)+')');
  all().forEach(label);
  ctx.font='8px Silkscreen, monospace';ctx.textAlign='center';
  for(const p of pops){ctx.fillStyle='rgba(249,200,70,'+Math.min(1,p.t*2).toFixed(2)+')';ctx.fillText(p.text||'+1',Math.round(p.x),Math.round(p.y))}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
