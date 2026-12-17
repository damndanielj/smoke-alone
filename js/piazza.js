/* La piazza è disegnata a 360x504 pixel e ingrandita 2 volte sul canvas. */
const W=360,H=504,S=2;
const cv=document.getElementById('cv');cv.width=W*S;cv.height=H*S;
const ctx=cv.getContext('2d');
const $=id=>document.getElementById(id);
const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295}
function shade(hex,f){const n=parseInt(hex.slice(1),16);const c=[n>>16,(n>>8)&255,n&255].map(v=>clamp(Math.round(v*f),0,255));return'rgb('+c.join(',')+')'}

/* passaggi nella siepe, in alto e in basso: si esce da uno e si rientra dall'altro */
const GAP={x0:140,x1:220};

/* ---------- terreno, disegnato una volta ---------- */
const ground=document.createElement('canvas');ground.width=W;ground.height=H;
(function(){
  const g=ground.getContext('2d');
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  r(0,0,W,H,'#1f2330');
  const dark=['#2a2f3d','#2e3342','#31364a'],light=['#3a4054','#3f455a','#363c50'];
  for(let j=0;j<H/8+1;j++)for(let i=-1;i<W/12+1;i++){
    const x=i*12+(j%2?6:0),y=j*8;
    const d=Math.hypot(x+6-180,(y+4-224)*1.15);
    const c=(d<92?light:dark)[Math.floor(hash(i,j)*3)];
    r(x,y,11,7,c);r(x,y,11,1,shade(c,1.12));r(x,y+6,11,1,shade(c,.86));
    if(hash(i+50,j)>.88)r(x+3+Math.floor(hash(i,j+9)*5),y+3,3,1,'#1f2330');
  }
  /* siepi */
  const hedge=(x,y,w,h)=>{
    r(x,y,w,h,'#173326');
    for(let k=0;k<w*h/16;k++){
      const px=x+Math.floor(hash(k+x*3,y+11)*(w-2)),py=y+Math.floor(hash(k+7,y+x+5)*(h-2));
      r(px,py,2,2,hash(k,x+9)>.5?'#245a3c':'#2f7a50');
    }
  };
  hedge(0,0,GAP.x0,32);hedge(GAP.x1,0,W-GAP.x1,32);
  r(12,32,GAP.x0-12,3,'#0f2219');r(GAP.x1,32,W-GAP.x1-12,3,'#0f2219');
  hedge(0,0,12,H);hedge(W-12,0,12,H);
  hedge(0,H-16,GAP.x0,16);hedge(GAP.x1,H-16,W-GAP.x1,16);
  /* zerbini nei due passaggi */
  const mat=y=>{r(GAP.x0+8,y,GAP.x1-GAP.x0-16,14,'#252a37');for(let i=0;i<10;i++)r(GAP.x0+15+i*5.4|0,y+3,3,8,'#3f455a')};
  mat(4);mat(H-15);
})();

/* ---------- oggetti ---------- */
const lamps=[{x:180,y:224},{x:28,y:72},{x:332,y:72},{x:28,y:452},{x:332,y:452}];
const trees=[{x:112,y:68},{x:248,y:68},{x:32,y:224},{x:328,y:224}];
const benches=[{x:44,y:120},{x:252,y:120},{x:44,y:312},{x:252,y:312},{x:148,y:412,mural:true}]
  .map(b=>({...b,w:64,seats:[null,null,null]}));
const seatX=(b,i)=>b.x+11+i*21;
const bin={x:206,y:240};  // il cestino, accanto al lampione centrale
const butts=[[60,150],[104,146],[280,346],[200,248],[168,446],[300,154],[80,344]].map(([x,y])=>({x,y}));
const signs=['kira','tommi','sbuffo','lella'];
const CAPS=['#8a5ad6','#ff7034','#e5484d','#f2c94c','#4aa3df','#e2e8f0'];
const SHIRTS=['#d9dde6','#ff7034','#3b6fd4','#2f9e77','#8a5ad6','#2a2f3d'];
const SKINS=['#f0c8a0','#d9a577','#a8744e','#7a4f33'];

function mk(name,look,x,y){return{name,hat:'berretto',...look,x,y,tx:null,ty:null,seat:null,pending:null,puff:Math.random()*1.5,bubble:null,step:0}}
/* gli abitanti della piazza, come nella guida */
const npcs=[
  mk('luna',{hat:'cappellino',cap:'#e5484d',shirt:'#8a5ad6',skin:SKINS[0],long:true},0,0),
  mk('il_gio',{hat:'cappellino',cap:'#3f9e5a',shirt:'#e8662b',skin:SKINS[2]},0,0),
  mk('marti',{hat:'cappellino',cap:'#f2c94c',shirt:'#3b6fd4',skin:SKINS[1]},0,0),
  mk('zaza',{hat:'berretto',cap:'#e2e8f0',shirt:'#8a5ad6',skin:SKINS[3]},0,0),
  mk('ale_px',{hat:'cappellino',cap:'#4aa3df',shirt:'#2f9e77',skin:SKINS[1]},296,262)];
function sit(e,b,i){b.seats[i]=e;e.seat={b,i};e.x=seatX(b,i);e.y=b.y+6;e.tx=e.ty=null;e.pending=null}
sit(npcs[0],benches[0],0);sit(npcs[1],benches[1],0);sit(npcs[2],benches[1],1);sit(npcs[3],benches[3],2);
const wanderer=npcs[4];
const player=mk('ospite',{hat:'berretto',cap:CAPS[0],shirt:SHIRTS[0],skin:SKINS[0]},180,276);player.me=true;
const all=()=>[...npcs,player];
let picked0=0;try{picked0=+localStorage.getItem('smokealone.raccolti')||0}catch(e){}
const st={playing:false,cig:1,t0:0,rx:0,alone:0,key:'',signed:false,chat:4,drop:12,picked:picked0,carry:0};

function stand(e){if(!e.seat)return;const{b,i}=e.seat;b.seats[i]=null;e.seat=null;e.y=b.y+24}
function goSeat(e,b,i){stand(e);e.pending={b,i};e.tx=seatX(b,i);e.ty=b.y+24}
function say(e,text){e.bubble={text,t:2.4+text.length*.07,at:performance.now()}}
/* va a capo nel fumetto: righe di massimo 140 pixel */
function wrap(text,max){const out=[];let line='';for(const w of text.split(' ')){const t=line?line+' '+w:w;if(line&&ctx.measureText(t).width>max){out.push(line);line=w}else line=t}out.push(line);return out}

/* ---------- disegno ---------- */
function drawBench(b){
  const{x,y,w}=b;
  R(x+4,y-16,3,30,'#151922');R(x+w-7,y-16,3,30,'#151922');
  const slat=(yy,h,c0,c1,c2)=>{R(x,yy,w,h,c0);R(x,yy,w,1,c1);R(x,yy+h,w,1,c2)};
  if(b.mural){
    const c=['#e5484d','#f2c94c','#4aa3df','#6fcf97','#8a5ad6','#ff7034'];
    for(let i=0;i<w;i+=8){R(x+i,y-15,8,4,c[(i/8)%6]);R(x+i,y-9,8,4,c[(i/8+3)%6])}
    R(x,y-15,w,1,'rgba(255,255,255,.3)');R(x,y-9,w,1,'rgba(255,255,255,.3)');
    R(x,y-11,w,1,'#151922');R(x,y-5,w,1,'#151922');
    slat(y,5,'#d9d3c3','#f1eee4','#a9a396');
    for(let i=0;i<w-4;i+=5)R(x+2+i,y+2+(i%2),3,1,c[(i/5+2)%6]);
  }else{
    slat(y-15,4,'#8a5a34','#b07a48','#5e3a1e');slat(y-9,4,'#8a5a34','#b07a48','#5e3a1e');
    slat(y,5,'#8a5a34','#b07a48','#5e3a1e');
  }
  R(x+1,y+6,w-2,1,'#151922');
}
function blob(cx,cy,rx,ry,c){for(let dy=-ry;dy<=ry;dy++){const w=Math.round(rx*Math.sqrt(1-(dy/ry)**2));R(cx-w,cy+dy,w*2+1,1,c)}}
function drawTree(t){
  R(t.x-11,t.y+4,22,3,'rgba(0,0,0,.25)');
  R(t.x-3,t.y-8,6,14,'#4a3424');R(t.x-3,t.y-8,2,14,'#5e4430');
  blob(t.x,t.y-22,22,16,'#0f2a1d');blob(t.x,t.y-22,21,15,'#1f5a3b');
  blob(t.x-5,t.y-27,13,9,'#2a6e48');blob(t.x-8,t.y-30,6,3,'#3a8a5c');
  for(let k=0;k<9;k++)R(t.x-16+Math.floor(hash(t.x,k)*30),t.y-34+Math.floor(hash(k,t.y)*22),2,2,'#2f7a50');
}
function drawLamp(l){
  R(l.x-1,l.y-36,3,36,'#151922');R(l.x,l.y-36,1,36,'#2e3342');R(l.x-3,l.y-2,7,3,'#151922');
  R(l.x-4,l.y-45,9,2,'#151922');R(l.x-3,l.y-43,7,6,'#f9c846');R(l.x-2,l.y-42,3,2,'#fff1c4');R(l.x-3,l.y-37,7,1,'#151922');
}
function glow(l){
  const g=ctx.createRadialGradient(l.x,l.y-14,4,l.x,l.y-14,84);
  g.addColorStop(0,'rgba(249,200,70,.26)');g.addColorStop(1,'rgba(249,200,70,0)');
  ctx.fillStyle=g;ctx.fillRect(l.x-84,l.y-98,168,168);
}
function drawBin(){
  const x=bin.x-8,y=bin.y-22;
  R(x-1,bin.y-1,18,3,'rgba(0,0,0,.3)');
  R(x,y+4,16,18,'#151922');R(x+1,y+5,14,16,'#3f6b4f');
  R(x+1,y+5,3,16,'#5a8a6a');R(x+12,y+5,3,16,'#2e5039');
  R(x+1,y+9,14,1,'#2e5039');R(x+1,y+16,14,1,'#2e5039');
  R(x-1,y,18,5,'#151922');R(x,y+1,16,3,'#9aa0b8');R(x,y+1,16,1,'#c9cfdf');
  R(x+5,y+2,6,1,'#151922');
}
const charTop=e=>e.seat?e.seat.b.y-25:Math.round(e.y)-32;
function drawChar(e){
  const seated=!!e.seat,walk=e.tx!==null;
  const pose=seated?'seduto':walk?(Math.floor(e.step*6)%2?'passoA':'passoB'):'fermo';
  const x=Math.round(e.x)-11,top=charTop(e);
  if(!seated)R(x+3,Math.round(e.y)-1,16,3,'rgba(0,0,0,.3)');
  ctx.drawImage(spriteFor(e,pose),x,top);
  R(x+21,top+23,1,1,e.puff<.25?'#f9c846':'#ff7034');
}
function label(e){
  ctx.font='8px Silkscreen, monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  let top=charTop(e)-2,stackTop=top;
  if(e.seat){const b=e.seat.b,occ=b.seats.map((s,i)=>s?i:-1).filter(i=>i>=0);top-=occ.indexOf(e.seat.i)*11;stackTop-=(occ.length-1)*11}
  const cx=Math.round(e.x),w=Math.ceil(ctx.measureText(e.name).width),x=clamp(cx,w/2+3,W-w/2-3);
  R(x-w/2-2,top-10,w+4,10,'rgba(21,25,34,.7)');
  ctx.fillStyle=e.me?'#f9c846':'#f1eee4';ctx.fillText(e.name,Math.round(x),top-2);
  /* un solo fumetto per panchina: l'ultima frase detta, sopra tutti i nomi */
  if(e.bubble&&!(e.seat&&e.seat.b.seats.some(o=>o&&o!==e&&o.bubble&&o.bubble.at>e.bubble.at))){
    const lines=wrap(e.bubble.text,140),bw=Math.ceil(Math.max(...lines.map(l=>ctx.measureText(l).width)))+8;
    const bh=lines.length*10+3,bx=clamp(cx,bw/2+2,W-bw/2-2),by=stackTop-12;
    R(bx-bw/2,by-bh,bw,bh,'#f1eee4');R(cx-1,by,3,2,'#f1eee4');
    ctx.fillStyle='#151922';lines.forEach((l,i)=>ctx.fillText(l,Math.round(bx),by-bh+10+i*10));
  }
}
const smoke=[];
