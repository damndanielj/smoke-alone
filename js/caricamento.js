/* ---------- schermata di caricamento: un accendino accende la sigaretta ---------- */
/* Disegnata su un piccolo canvas di 64x40 pixel, ingrandito dal CSS. */
const intro=(function(){
  const c=$('introCv'),g=c.getContext('2d'),w=64,h=40;
  c.width=w;c.height=h;
  const r=(x,y,ww,hh,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),ww,hh)};
  const ease=k=>1-Math.pow(1-clamp(k,0,1),3);
  const puffs=[];
  let t=0,lastT=null,nextPuff=0,run=true,ready=false;

  function draw(){
    r(0,0,w,h,'#151922');
    /* sigaretta: filtro, cartina, punta */
    r(11,27,36,1,'#0d0c14');
    r(10,22,8,4,'#c98a4a');r(10,22,8,1,'#e0a564');
    r(12,24,1,1,'#a86e36');r(15,23,1,1,'#a86e36');r(13,25,1,1,'#a86e36');r(16,25,1,1,'#a86e36');
    r(18,22,26,4,'#f4f1e8');r(18,25,26,1,'#cfc9ba');r(18,22,1,4,'#d9d3c3');
    const lit=clamp((t-1.0)/0.4,0,1);
    if(lit<=0)r(44,22,2,4,'#e9e4d6');
    else{
      const f=Math.sin(t*9)>0;
      r(44,22,2,4,f?'#ff7034':'#e5484d');r(45,23,1,2,f?'#f9c846':'#ff7034');
    }
    /* accendino: arriva, scatta, accende, se ne va */
    let lx=42,ly=28;
    if(t<0.7)lx=66-24*ease(t/0.7);
    else if(t>1.6)ly=28+40*ease((t-1.6)/0.6);
    if(ly<h){
      r(lx,ly,7,12,'#4aa3df');r(lx,ly,1,12,'#7cc0ec');r(lx+6,ly,1,12,'#2f7fb4');r(lx+1,ly+4,5,1,'#2f7fb4');
      r(lx,ly-2,7,2,'#9a97b3');r(lx+5,ly-3,2,1,'#6e6c85');
    }
    if(t>0.7&&t<0.9)for(let i=0;i<3;i++)r(lx+2+Math.random()*4,ly-4-Math.random()*3,1,1,'#f9c846');
    if(t>=0.9&&t<1.6){
      const fh=4+Math.floor(Math.random()*2);
      r(lx+2,ly-2-fh,3,fh,'#ff7034');r(lx+3,ly-1-fh,1,fh-1,'#f9c846');r(lx+3,ly-3-fh,1,1,'#ff7034');
    }
    /* fumo */
    for(const p of puffs)r(p.x,p.y,p.s,p.s,'rgba(215,215,235,'+p.a.toFixed(2)+')');
  }

  function step(now){
    if(!run)return;
    if(lastT===null)lastT=now;
    const dt=Math.min(.05,(now-lastT)/1000);lastT=now;t+=dt;
    if(t>1.4&&t>=nextPuff){nextPuff=t+.35;puffs.push({x:46,y:21,a:.8,s:1,d:Math.random()*6})}
    for(const p of puffs){p.y-=8*dt;p.x+=Math.sin(p.y/4+p.d)*5*dt;p.a-=dt*.35;if(p.a<.5)p.s=2}
    for(let i=puffs.length-1;i>=0;i--)if(puffs[i].a<=0||puffs[i].y<0)puffs.splice(i,1);
    if(!ready&&t>2.3){ready=true;$('tap').hidden=false}
    draw();requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  return{stop(){run=false}};
})();
