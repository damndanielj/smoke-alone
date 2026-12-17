/* ---------- logica ---------- */
function move(e,dt){
  if(e.tx===null)return;
  const sp=92*dt;e.step+=dt;
  const foot=Math.floor(e.step*6);if(e.me&&foot!==e.foot){e.foot=foot;sfx('step')}  // passi
  const dx=e.tx-e.x,dy=e.ty-e.y;
  if(Math.abs(dx)>.5)e.x+=Math.sign(dx)*Math.min(Math.abs(dx),sp);
  else if(Math.abs(dy)>.5)e.y+=Math.sign(dy)*Math.min(Math.abs(dy),sp);
  else{
    e.tx=e.ty=null;
    if(e.pending){const{b,i}=e.pending,occ=b.seats[i];
      if(occ&&rete.on&&!e.finto&&(occ.finto||(e.sitT||0)<(occ.sitT||0)))rete.scaccia(occ);   // online: chi ha scelto prima tiene il posto
      if(!b.seats[i]){sit(e,b,i);if(e.me)sfx('sit')}else{e.pending=null;if(e.me){$('hint').textContent='Posto occupato, prova un altro.';rete.muovi()}}}
  }
  /* la piazza è un giro continuo: esci da sopra e rientri da sotto, e viceversa */
  if(e.ty!==null&&e.ty<0&&e.y<=-30){e.y=H+34;e.ty=H-44}
  else if(e.ty!==null&&e.ty>H&&e.y>=H+30){e.y=-34;e.ty=64}
  if(e.me){pickUp(e);if(st.carry&&nearBin(e,16))throwAway()}
}
const nearBin=(e,d)=>!e.seat&&Math.abs(e.x-bin.x)<d+6&&Math.abs(e.y-bin.y)<d;
function throwAway(){
  const n=st.carry;st.carry=0;st.picked+=n;savePicked();sfx('bin');
  pops.push({x:bin.x,y:bin.y-28,t:1.4,text:'+'+n+' nel cestino'});
}
function goBin(){stand(player);player.pending=null;player.tx=bin.x-20;player.ty=bin.y+2;rete.muovi()}  // si ferma di fianco
/* ---------- mozziconi da raccogliere ---------- */
const pops=[];
function pickUp(e){
  for(let i=butts.length-1;i>=0;i--){
    const b=butts[i];
    if(Math.abs(b.x+3-e.x)<9&&Math.abs(b.y-e.y)<7){butts.splice(i,1);st.carry++;sfx('pick');pops.push({x:b.x+3,y:b.y-8,t:1});if(rete.on&&b.id)rete.raccogli(b.id)}
  }
}
function savePicked(){$('picked').textContent=st.picked;try{localStorage.setItem('smokealone.raccolti',st.picked)}catch(e){}}
function dropButt(x,y){butts.push({x:Math.round(x),y:Math.round(y)});if(butts.length>50)butts.shift()}
const neighbors=()=>player.seat?player.seat.b.seats.filter(s=>s&&s!==player):[];
const neighbor=()=>neighbors()[0]||null;
const freeSeat=b=>b.seats.findIndex(s=>!s);

/* ---------- conversazioni (i testi sono in dialoghi.js) ---------- */
const pick=a=>a[Math.floor(Math.random()*a.length)];
const pickI=a=>Math.floor(Math.random()*a.length);
const findQ=id=>[...DOMANDE,...SEGUITI].find(d=>d.id===id);
const conv={asked:null,quiet:0,wait:10,offer:null};
const later=(ms,fn)=>setTimeout(fn,ms);
const stillWith=n=>neighbors().includes(n);
const talkTime=t=>(2.4+t.length*.07)*1000;  // quanto resta il fumetto
function refresh(){st.key=''}
function newOffer(){
  const old=conv.offer?conv.offer.qs:[];
  const qs=[...DOMANDE].filter(q=>!old.includes(q)).sort(()=>Math.random()-.5).slice(0,3);
  conv.offer={qs,rx:[...REAZIONI].sort(()=>Math.random()-.5).slice(0,2)};
}
/* tu fai una domanda: risponde uno dei vicini, a volte ti chiede "e tu?" */
function playerAsks(q){
  const v=pickI(q.varianti);say(player,q.varianti[v]);sfx('rx');st.rx++;conv.quiet=0;
  if(rete.on&&neighbors().some(n=>n.remote)){rete.dici({k:'q',q:q.id,v});newOffer();return}   // persone vere: rispondono loro
  const ns=neighbors();if(!ns.length)return;
  const n=pick(ns);
  later(1500,()=>{
    if(!stillWith(n))return;
    const t=pick(pick(q.risposte).npc);say(n,t);sfx('re');
    if(Math.random()<.5)later(talkTime(t)*.8,()=>{if(stillWith(n)&&!conv.asked)npcAsks(n,q,'e tu?')});
  });
  newOffer();
}
/* un vicino ti fa una domanda: nel pannello compaiono le risposte */
function npcAsks(n,q,text){
  say(n,text||pick(q.varianti));sfx('re');
  conv.asked={by:n,q,t:20};conv.quiet=0;refresh();
}
function playerAnswers(r){
  const{by:n,q}=conv.asked;conv.asked=null;
  const v=pickI(r.io),t=r.io[v];say(player,t);sfx('rx');st.rx++;conv.quiet=0;
  if(n.remote){rete.dici({k:'a',q:q.id,r:q.risposte.indexOf(r),v,a:n.pid});return}
  later(1700,()=>{
    if(!stillWith(n))return;
    if(/e tu\?$/.test(t)){say(n,pick(pick(q.risposte).npc));sfx('re');return}
    if(q.seguito&&Math.random()<.6)npcAsks(n,findQ(q.seguito));
    else if(Math.random()<.7){say(n,pick(q.commenti||COMMENTI));sfx('re')}
  });
}
function playerReacts(x){
  const v=pickI(x.io);say(player,x.io[v]);sfx('rx');st.rx++;conv.quiet=0;
  if(rete.on&&neighbors().some(n=>n.remote)){rete.dici({k:'x',x:REAZIONI.indexOf(x),v});newOffer();return}
  const ns=neighbors();
  if(ns.length&&Math.random()<.75){const n=pick(ns);later(1200,()=>{if(stillWith(n)){say(n,pick(x.npc));sfx('re')}})}
  newOffer();
}
/* due personaggi chiacchierano tra loro */
function npcChat(a,b,silent){
  const q=pick(DOMANDE);say(a,pick(q.varianti));if(!silent)sfx('re');
  later(1700,()=>{if(a.seat&&b.seat&&a.seat.b===b.seat.b){say(b,pick(pick(q.risposte).npc));if(!silent)sfx('re')}});
}
function update(dt){
  for(const e of all()){
    move(e,dt);
    e.puff-=dt;
    if(e.puff<=0){e.puff=.7+Math.random()*1.6;smoke.push({x:e.x+10,y:charTop(e)+21,a:.7,s:2,d:Math.random()*6})}
    if(e.bubble&&(e.bubble.t-=dt)<=0)e.bubble=null;
  }
  for(const p of smoke){p.y-=14*dt;p.x+=Math.sin(p.y/8+p.d)*8*dt;p.a-=dt*.4;if(p.a<.4)p.s=3}
  for(let i=smoke.length-1;i>=0;i--)if(smoke[i].a<=0)smoke.splice(i,1);
  for(const p of pops){p.y-=16*dt;p.t-=dt}
  for(let i=pops.length-1;i>=0;i--)if(pops[i].t<=0)pops.splice(i,1);
  if(!st.playing)return;
  rete.tick();
  if(conv.asked){conv.asked.t-=dt;if(conv.asked.t<=0||!stillWith(conv.asked.by)){conv.asked=null;refresh()}}
  finti(dt);
  st.cig-=dt/600;   // la sigaretta dura 10 minuti
  $('paper').style.width=Math.max(0,st.cig*80)+'%';
  const s=Math.floor((performance.now()-st.t0)/1000);$('time').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  if(st.cig<=0)endSession();
  const key=st.carry+'|'+(player.seat?benches.indexOf(player.seat.b)+'-':'x-')+neighbors().map(n=>n.name).join(',')+st.signed+signs.length;
  if(key!==st.key){st.key=key;renderPanel()}
}
/* modalità prova: i personaggi finti chiacchierano, arrivano, lasciano mozziconi */
function finti(dt){
  /* chiacchiere sulle altre panchine */
  st.chat-=dt;
  if(st.chat<=0){
    st.chat=7+Math.random()*5;
    const fake=s=>s&&s.finto&&!s.leaving;
    const bs=benches.filter(b=>b!==(player.seat&&player.seat.b)&&b.seats.filter(fake).length>=2);
    if(bs.length){const occ=pick(bs).seats.filter(fake).sort(()=>Math.random()-.5);npcChat(occ[0],occ[1],true)}
  }
  /* sulla tua panchina: se c'è silenzio, qualcuno ti fa una domanda (o la fa a un altro) */
  const ns=neighbors();
  if(ns.length&&!conv.asked&&!ns.some(n=>n.remote||n.leaving)){   // solo tra finti: con le persone vere parlano loro
    conv.quiet+=dt;
    if(conv.quiet>conv.wait){
      conv.quiet=0;conv.wait=8+Math.random()*7;
      if(ns.length>=2&&Math.random()<.35){const o=[...ns].sort(()=>Math.random()-.5);npcChat(o[0],o[1])}
      else npcAsks(pick(ns),pick(DOMANDE));
    }
  }
  /* nessuno fuma da solo: se ti siedi da solo, qualcuno arriva */
  if(player.seat&&!neighbor()){
    st.alone+=dt;
    if(st.alone>3&&npcs.includes(wanderer)&&!wanderer.leaving&&!wanderer.seat&&!wanderer.pending){const b=player.seat.b,i=freeSeat(b);if(i>=0)goSeat(wanderer,b,i)}
  }else st.alone=0;
  /* ogni tanto qualcuno finisce la sigaretta e lascia un mozzicone */
  st.drop-=dt;
  if(st.drop<=0&&!rete.on){   // online i mozziconi sono solo quelli veri, salvati
    st.drop=18+Math.random()*20;
    const sd=npcs.filter(n=>n.seat);
    if(sd.length){const n=sd[Math.floor(Math.random()*sd.length)];dropButt(n.x-4+Math.random()*8,n.seat.b.y+18+Math.random()*10)}
  }
}
function renderPanel(){
  const rx=$('rx'),hint=$('hint'),ns=neighbors();rx.innerHTML='';
  const btn=(label,fn,cls)=>{const b=document.createElement('button');b.textContent=label;if(cls)b.className=cls;b.onclick=()=>{fn();refresh()};rx.appendChild(b)};
  if(!player.seat){
    if(st.carry){
      hint.textContent='Hai '+st.carry+(st.carry>1?' mozziconi in mano. Buttali':' mozzicone in mano. Buttalo')+' nel cestino accanto al lampione.';
      btn('Vai al cestino',goBin,'wide');
    }else hint.textContent='Raccogli i mozziconi a terra e buttali nel cestino. Oppure tocca una panchina per sederti.';
    return;
  }
  if(conv.asked){
    hint.textContent=conv.asked.by.name+' ti chiede: '+conv.asked.q.tasto.toLowerCase();
    conv.asked.q.risposte.forEach(r=>btn(r.tasto,()=>playerAnswers(r)));
    btn('Lascia stare',()=>{conv.asked=null},'wide ghost');
    return;
  }
  const mural=player.seat.b.mural,names=ns.map(n=>n.name).join(' e ');
  if(mural&&!st.signed)btn('Firma la panchina',()=>{if(rete.on)rete.firma();else signs.push(player.name);st.signed=true},'wide');
  if(mural)hint.textContent='Panchina murales. Firme: '+signs.slice(-6).join(' · ');
  else hint.textContent=ns.length?'Sei con '+names+'. Fai una domanda.':rete.on?'Nessuno su questa panchina, per ora. Chi si siede qui vedrà le tue frasi.':'Nessuno qui, per ora. Arriverà qualcuno.';
  if(!ns.length)return;
  if(!conv.offer)newOffer();
  conv.offer.qs.forEach(q=>btn(q.tasto,()=>playerAsks(q)));
  if(!(mural&&!st.signed)){conv.offer.rx.forEach(x=>btn(x.tasto,()=>playerReacts(x)));btn('Altre domande',newOffer,'ghost')}
}
function endSession(){
  if(!st.playing)return;st.playing=false;sfx('end');
  /* vicino al cestino il mozzicone finisce dentro, altrimenti resta a terra */
  const inBin=nearBin(player,30);
  const bx=player.x+6,by=player.seat?player.seat.b.y+20:player.y+4;
  if(inBin){st.picked++;savePicked()}else if(rete.on)rete.lascia(bx,by);else dropButt(bx,by);
  rete.esci();
  $('endNote').textContent=inBin?'Hai buttato il mozzicone nel cestino. Grazie!':'Hai lasciato un mozzicone in piazza.';
  const s=Math.floor((performance.now()-st.t0)/1000);
  $('stats').textContent='Sessione: '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' · frasi dette: '+st.rx;
  $('end').hidden=false;
}
function startSession(){
  stand(player);player.x=180;player.y=276;player.tx=player.ty=null;player.pending=null;player.bubble=null;
  st.playing=true;st.cig=1;st.rx=0;st.alone=0;st.key='';st.t0=performance.now();
  conv.asked=null;conv.quiet=0;conv.offer=null;
  let seen=false;try{seen=!!localStorage.getItem('smokealone.comefunziona')}catch(e){}
  if(!seen)$('howto').hidden=false;
  if(rete.on)rete.inPiazza();
  $('start').hidden=true;$('end').hidden=true;$('bye').hidden=true;
}

