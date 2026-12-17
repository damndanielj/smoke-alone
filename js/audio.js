/* ---------- audio: radio a 8 bit generata, niente file ---------- */
let ac=null,master,lp,nextT=0,beat=0,station=0,muted=false;
const ST=[
  {name:'Notte',bpm:74,ch:[[57,60,64,67],[53,57,60,64],[48,52,55,59],[55,59,62,65]]},
  {name:'Bar',bpm:104,ch:[[50,53,57,60],[55,59,62,65],[48,52,55,59],[57,60,64,67]]},
  null
];
const hz=m=>440*Math.pow(2,(m-69)/12);
function tone(type,f,t,d,g,dest){
  const o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.value=f;
  v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(v);v.connect(dest);o.start(t);o.stop(t+d+.03);
}
/* iPhone: senza questo l'audio web tace quando il telefono è in silenzioso.
   Un file audio "vuoto" che gira in sottofondo dice al telefono che questa pagina suona musica. */
function silentWav(){
  const n=4000,b=new ArrayBuffer(44+n),v=new DataView(b);
  const w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);
  for(let i=0;i<n;i++)v.setUint8(44+i,128);
  return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));
}
let keepAlive=null;
function unlockIOS(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{if(!keepAlive){keepAlive=new Audio(silentWav());keepAlive.loop=true;keepAlive.setAttribute('playsinline','')}
    if(keepAlive.paused)keepAlive.play().catch(()=>{})}catch(e){}
}
function audioInit(){
  unlockIOS();
  try{
    if(!ac){
      const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
      ac=new A();master=ac.createGain();master.gain.value=muted?0:.5;master.connect(ac.destination);
      lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1300;lp.connect(master);
      nextT=ac.currentTime+.1;setInterval(sched,100);
    }
    if(ac.state==='suspended')ac.resume();
  }catch(e){ac=null}
}
function sched(){
  if(!ac||ac.state!=='running')return;
  const s=ST[station];if(!s){nextT=ac.currentTime+.1;return}
  if(nextT<ac.currentTime)nextT=ac.currentTime+.05;
  const sd=60/s.bpm/2;
  while(nextT<ac.currentTime+.3){
    const c=s.ch[Math.floor(beat/8)%4],i=beat%8;
    if(i===0||i===5)tone('triangle',hz(c[0]-12),nextT,sd*2.4,.45,lp);
    if(i===0)for(const n of c)tone('sine',hz(n),nextT,sd*7.5,.05,lp);
    tone('square',hz(c[[0,1,2,3,2,1,2,3][i]]+12),nextT,sd*.9,.05,lp);
    beat++;nextT+=sd;
  }
}
function setMuted(m){muted=m;if(master)master.gain.value=m?0:.5}
/* effetti sonori: funzionano anche a radio spenta, tacciono solo col muto */
function sfx(k){
  if(!ac||muted)return;
  const t=ac.currentTime;
  if(k==='rx'){tone('square',880,t,.07,.08,master);tone('square',1320,t+.07,.09,.08,master)}
  if(k==='re'){tone('square',660,t,.07,.07,master);tone('square',990,t+.07,.09,.07,master)}
  if(k==='sit')tone('triangle',110,t,.18,.5,master);
  if(k==='light'){tone('square',2400,t,.03,.06,master);tone('square',1800,t+.09,.03,.06,master);tone('sawtooth',300,t+.14,.25,.05,master)}
  if(k==='tap')tone('square',[988,1175,1319][Math.floor(Math.random()*3)],t,.05,.06,master);
  if(k==='ok'){tone('square',784,t,.06,.07,master);tone('square',1175,t+.06,.1,.07,master)}
  if(k==='pick')[660,880,1320].forEach((f,i)=>tone('square',f,t+i*.05,.06,.06,master));
  if(k==='step'){const lo=(beat+Math.floor(t*6))%2;tone('triangle',lo?140:118,t,.05,.22,master);tone('square',lo?2200:1900,t,.012,.015,master)}
  if(k==='bin'){tone('triangle',196,t,.12,.45,master);tone('square',1046,t+.08,.05,.05,master);tone('square',1568,t+.14,.08,.05,master)}
  if(k==='end')[523,392,330,262].forEach((f,i)=>tone('triangle',f,t+i*.14,.2,.25,master));
}
