/* ---------- schermata "Crea il tuo personaggio" ---------- */
const HATS=[['berretto','Berretto'],['cappellino','Cappellino'],['cappuccio','Cappuccio'],['nessuno','Nessuno']];

/* parole vietate nei nickname. La stessa lista è in supabase/setup.sql:
   quella decide davvero, questa serve solo ad avvisare subito. */
const VIETATE=['cazzo','merda','troia','puttan','stronz','vaffanc','fanculo','coglion','minchi','zoccol',
  'bastard','porcodio','dioporco','diocan','madonnaputt','culo','tette','suca','pompin','mignott','frocio',
  'froci','ricchion','negro','negri','nazi','hitler','fuck','shit','bitch','cunt','nigga','nigger','faggot',
  'whore','slut','pussy','porn','sex','dick','penis','vagin','admin','ospite','smokealone','moderator'];
const norm=t=>t.toLowerCase().replace(/[013457]/g,c=>'oieast'['013457'.indexOf(c)]).replace(/(.)\1+/g,'$1');
function nickVietato(n){
  const a=norm(n),b=norm(n.replace(/[0-9]/g,''));
  return VIETATE.some(v=>{v=norm(v);return a.includes(v)||b.includes(v)});
}

/* le scelte vengono ricordate dal telefono (localStorage) */
const look=(function(){
  let d={};try{d=JSON.parse(localStorage.getItem('smokealone.personaggio')||'{}')||{}}catch(e){}
  return{
    nick:typeof d.nick==='string'&&/^[a-z0-9]{2,10}$/.test(d.nick)?d.nick:'',
    hat:HATS.some(h=>h[0]===d.hat)?d.hat:'berretto',
    cap:CAPS.includes(d.cap)?d.cap:CAPS[0],
    shirt:SHIRTS.includes(d.shirt)?d.shirt:SHIRTS[0],
    skin:SKINS.includes(d.skin)?d.skin:SKINS[0],
    adult:d.adult===true,
  };
})();
function saveLook(){try{localStorage.setItem('smokealone.personaggio',JSON.stringify(look))}catch(e){}}
const nickOk=()=>/^[a-z0-9]{2,10}$/.test(look.nick)&&!nickVietato(look.nick);
/* il PIN serve solo online, e non sul telefono dove il personaggio è già tuo */
let chiediPin=false;
const pinServe=()=>rete.configurata&&(chiediPin||!(rete.locale()&&rete.locale().nick===look.nick));
const pinOk=()=>!pinServe()||/^[0-9]{4}$/.test($('pin').value);
function changed(){
  player.hat=look.hat;player.cap=look.cap;player.shirt=look.shirt;player.skin=look.skin;player.name=look.nick;
  $('rowCap').classList.toggle('off',look.hat==='cappuccio'||look.hat==='nessuno');
  $('rowPin').hidden=!pinServe();
  $('enter').disabled=!(look.adult&&nickOk()&&pinOk());
  $('nickNote').classList.toggle('bad',!nickOk());
  $('nickNote').textContent=look.nick&&nickVietato(look.nick)?'Questo nickname non si può usare.':'Solo lettere e numeri, da 2 a 10.';
  saveLook();prev.hop();
}
function pressOnly(box,b){[...box.children].forEach(k=>k.setAttribute('aria-pressed',k===b))}
function colorRow(id,list,key,name){
  const box=$(id);
  list.forEach((c,n)=>{
    const b=document.createElement('button');b.type='button';b.style.background=c;
    b.setAttribute('aria-label',name+' '+(n+1));b.setAttribute('aria-pressed',look[key]===c);
    b.dataset.v=c;b.onclick=()=>{look[key]=c;pressOnly(box,b);changed()};box.appendChild(b);
  });
}
(function(){
  const box=$('optHat');
  HATS.forEach(([v,l])=>{
    const b=document.createElement('button');b.type='button';b.textContent=l;b.setAttribute('aria-pressed',look.hat===v);
    b.dataset.v=v;b.onclick=()=>{look.hat=v;pressOnly(box,b);changed()};box.appendChild(b);
  });
})();
colorRow('swCap',CAPS,'cap','colore cappello');
colorRow('swShirt',SHIRTS,'shirt','colore giacca');
colorRow('swSkin',SKINS,'skin','carnagione');
$('nick').value=look.nick;
$('nick').addEventListener('input',()=>{
  const v=$('nick').value.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,10);
  if(v!==$('nick').value)$('nick').value=v;
  look.nick=v;changed();
});
$('adult').checked=look.adult;
$('adult').addEventListener('change',()=>{look.adult=$('adult').checked;sfx('tap');changed()});
$('nick').addEventListener('input',()=>{chiediPin=false;$('enterNote').hidden=true;changed()});
$('pin').addEventListener('input',()=>{
  const v=$('pin').value.replace(/[^0-9]/g,'').slice(0,4);if(v!==$('pin').value)$('pin').value=v;
  $('enterNote').hidden=true;changed();
});
/* dopo aver ripreso il personaggio da un altro telefono, mostra le scelte salvate */
function segnaScelte(){
  [['optHat','hat'],['swCap','cap'],['swShirt','shirt'],['swSkin','skin']].forEach(([id,k])=>
    [...$(id).children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===look[k])));
}
const ERRORI={
  nick_non_valido:'Il nickname deve avere da 2 a 10 lettere o numeri.',
  nick_vietato:'Questo nickname non si può usare.',
  nick_preso:'Qualcuno ha appena preso questo nickname. Scegline un altro.',
  pin_non_valido:'Il PIN deve avere 4 cifre.',
  serve_pin:'Questo nickname esiste già. Se è tuo, scrivi il PIN.',
};
function errore(d){
  if(d.errore==='pin_sbagliato')return'Questo nickname è già di qualcuno. Se è tuo, il PIN è sbagliato: '+d.rimasti+(d.rimasti===1?' tentativo':' tentativi')+', poi si blocca per 15 minuti.';
  if(d.errore==='bloccato')return'Troppi PIN sbagliati. Riprova tra '+d.minuti+(d.minuti===1?' minuto.':' minuti.');
  return ERRORI[d.errore]||'Qualcosa non va. Riprova.';
}
function entraInPiazza(){changed();audioInit();startSession();setTimeout(()=>sfx('light'),150)}
$('enter').onclick=async()=>{
  if(!(look.adult&&nickOk()&&pinOk()))return;
  audioInit();
  if(!rete.configurata){entraInPiazza();return}          // modalità prova
  const btn=$('enter');btn.disabled=true;btn.textContent='Entro...';
  const d=await rete.entra(look,pinServe()?$('pin').value:null);
  btn.textContent='Entra in piazza';
  if(d.errore==='rete'){               // Supabase non risponde: si gioca lo stesso, offline
    entraInPiazza();$('hint').textContent='La piazza online non risponde: sei in modalità prova.';return;
  }
  if(d.errore){
    if(d.errore==='serve_pin'||d.errore==='pin_sbagliato')chiediPin=true;
    $('enterNote').textContent=errore(d);$('enterNote').hidden=false;
    $('pin').value='';changed();sfx('end');return;
  }
  $('pin').value='';chiediPin=false;$('enterNote').hidden=true;
  if(d.stato==='ripreso'&&d.aspetto){       // stesso personaggio, altro telefono
    const a=d.aspetto;
    look.hat=HATS.some(h=>h[0]===a.hat)?a.hat:look.hat;
    look.cap=CAPS.includes(a.cap)?a.cap:look.cap;
    look.shirt=SHIRTS.includes(a.shirt)?a.shirt:look.shirt;
    look.skin=SKINS.includes(a.skin)?a.skin:look.skin;
    segnaScelte();
  }
  entraInPiazza();
  if(d.stato==='ripreso')pops.push({x:player.x,y:player.y-40,t:2.6,text:'Bentornato, '+look.nick+'!'});
};

/* ---------- anteprima: l'omino entra, si siede, fuma, si alza ed esce ---------- */
const prev=(function(){
  const c=$('prevCv'),g=c.getContext('2d'),w=96,h=58;c.width=w;c.height=h;
  const r=(x,y,ww,hh,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),ww,hh)};
  /* sfondo: pavimento, lampione con la sua luce */
  const bg=document.createElement('canvas');bg.width=w;bg.height=h;
  (function(){
    const b=bg.getContext('2d'),q=(x,y,ww,hh,col)=>{b.fillStyle=col;b.fillRect(x,y,ww,hh)};
    q(0,0,w,h,'#1f2330');
    for(let j=0;j<h/8+1;j++)for(let i=-1;i<w/12+1;i++){
      const x=i*12+(j%2?6:0),y=j*8,col=['#2a2f3d','#2e3342','#31364a'][Math.floor(hash(i+3,j+7)*3)];
      q(x,y,11,7,col);q(x,y,11,1,shade(col,1.12));q(x,y+6,11,1,shade(col,.86));
    }
    const gl=b.createRadialGradient(16,30,2,16,30,40);gl.addColorStop(0,'rgba(249,200,70,.28)');gl.addColorStop(1,'rgba(249,200,70,0)');
    b.fillStyle=gl;b.fillRect(0,0,w,h);
    q(15,10,3,40,'#151922');q(16,10,1,40,'#2e3342');q(12,48,9,3,'#151922');
    q(12,2,9,2,'#151922');q(13,4,7,6,'#f9c846');q(14,5,3,2,'#fff1c4');q(13,10,7,1,'#151922');
  })();
  const BX=46,BY=36,SEAT=BX+16,FEET=54;
  function bench(){
    r(BX+3,BY-16,3,30,'#151922');r(BX+37,BY-16,3,30,'#151922');
    for(const[y,hh]of[[BY-15,4],[BY-9,4],[BY,5]]){r(BX,y,43,hh,'#8a5a34');r(BX,y,43,1,'#b07a48');r(BX,y+hh,43,1,'#5e3a1e')}
    r(BX+1,BY+6,41,1,'#151922');
  }
  const puffs=[];let t=0,last=null,hopT=0,nextPuff=0;
  /* durate delle fasi (secondi) */
  const IN=(SEAT+12)/24,SIT=5,OUT=(w+12-SEAT)/24,LOOP=IN+SIT+OUT+.6;
  function step(now){
    requestAnimationFrame(step);
    if(last===null)last=now;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if($('start').hidden)return;
    t=(t+dt)%LOOP;hopT=Math.max(0,hopT-dt);
    let x,pose,top;
    if(t<IN){x=-12+t*24;pose=Math.floor(t*6)%2?'passoA':'passoB';top=FEET-32}
    else if(t<IN+SIT){x=SEAT;pose='seduto';top=BY-25}
    else{const k=t-IN-SIT;x=SEAT+k*24;pose=k<OUT?(Math.floor(k*6)%2?'passoA':'passoB'):'fermo';top=FEET-32}
    if(hopT>0)top-=Math.round(Math.sin(hopT/.25*Math.PI)*2);
    g.drawImage(bg,0,0);bench();
    if(pose!=='seduto')r(x-8,FEET-1,16,3,'rgba(0,0,0,.3)');
    g.drawImage(spriteFor(player,pose),Math.round(x)-11,top);
    const lit=Math.sin(now/180)>.6;r(Math.round(x)+10,top+23,1,1,lit?'#f9c846':'#ff7034');
    if(pose==='seduto'&&t>=nextPuff){nextPuff=t+.7;puffs.push({x:x+10,y:top+21,a:.8,s:1,d:Math.random()*6})}
    if(t<nextPuff-1)nextPuff=0;
    for(const p of puffs){p.y-=9*dt;p.x+=Math.sin(p.y/5+p.d)*5*dt;p.a-=dt*.35;if(p.a<.5)p.s=2}
    for(let i=puffs.length-1;i>=0;i--)if(puffs[i].a<=0)puffs.splice(i,1);
    for(const p of puffs)r(p.x,p.y,p.s,p.s,'rgba(226,232,240,'+p.a.toFixed(2)+')');
  }
  /* ingrandito di un numero intero di pixel dello schermo, per restare nitido */
  function size(){const dpr=window.devicePixelRatio||1,k=Math.max(1,Math.floor(Math.min(innerWidth*.8,330)*dpr/w));c.style.width=(w*k/dpr)+'px'}
  size();addEventListener('resize',size);
  requestAnimationFrame(step);
  return{hop(){hopT=.25}};
})();
changed();
