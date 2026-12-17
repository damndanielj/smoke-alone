/* ---------- logo in pixel art, dalla guida ----------
   Lettere disegnate a blocchi (ogni "#" è un quadrato di 2x2 pixel),
   colorate a fasce: arancione chiaro in alto, scuro in basso, con bordo e ombra.
   A destra: panchina con sigaretta e fumo, lampione con la luna come luce. */
const GLYPH={
S:['.#####','##....','.####.','....##','....##','#####.'],
M:['##...##','###.###','##.#.##','##...##','##...##','##...##'],
O:['.####.','##..##','##..##','##..##','##..##','.####.'],
K:['##..##','##.##.','####..','##.##.','##..##','##..##'],
E:['######','##....','#####.','##....','##....','######'],
A:['.####.','##..##','##..##','######','##..##','##..##'],
L:['##....','##....','##....','##....','##....','######'],
N:['##..##','###.##','######','##.###','##..##','##..##'],
};
function makeLogo(){
  const CELL=2,lines=['SMOKE','ALONE'];
  const lineW=t=>[...t].reduce((n,ch)=>n+GLYPH[ch][0].length+1,-1)*CELL;
  const tw=Math.max(...lines.map(lineW)),w=tw+52,h=44;
  /* 1. maschera della scritta */
  const mask=new Uint8Array(w*h);
  lines.forEach((t,li)=>{
    let x=3;const y0=li?24:6;
    for(const ch of t){
      GLYPH[ch].forEach((row,ry)=>{for(let rx=0;rx<row.length;rx++)if(row[rx]==='#')
        for(let a=0;a<CELL;a++)for(let b=0;b<CELL;b++)mask[(y0+ry*CELL+b)*w+x+rx*CELL+a]=1});
      x+=(GLYPH[ch][0].length+1)*CELL;
    }
  });
  const on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&mask[y*w+x]===1;
  /* 2. ombra, bordo, lettere */
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d'),px=(x,y,col)=>{g.fillStyle=col;g.fillRect(x,y,1,1)};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!on(x,y)&&on(x-1,y-2))px(x,y,'#0b0d12');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!on(x,y)){
    let near=false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(on(x+dx,y+dy))near=true;
    if(near)px(x,y,'#151922');
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on(x,y)){
    const f=(y-(y<22?6:24))/11;
    px(x,y,!on(x,y-1)?'#ffd08a':f<.4?'#ff9a4a':f<.75?'#ff7034':'#d9551f');
  }
  /* 3. illustrazione */
  const x0=tw+8,r=(x,y,ww,hh,col)=>{g.fillStyle=col;g.fillRect(x0+x,y,ww,hh)};
  r(38,4,3,39,'#151922');r(39,5,1,37,'#4a5068');r(35,41,9,2,'#151922');          // palo
  r(26,3,14,2,'#151922');r(27,4,12,1,'#4a5068');                                  // braccio
  r(26,5,1,2,'#151922');                                                          // gancio
  for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){                                   // luna = luce del lampione
    const inside=x*x+y*y<=36,bite=(x-3)**2+(y+2)**2<=30;
    if(inside&&!bite)r(26+x,13+y,1,1,y<-2?'#fff1c4':'#f9c846');
  }
  r(2,25,28,3,'#8a5a34');r(2,25,28,1,'#b07a48');r(2,29,28,3,'#8a5a34');r(2,29,28,1,'#b07a48'); // schienale
  r(0,34,32,3,'#8a5a34');r(0,34,32,1,'#b07a48');r(0,37,32,1,'#5e3a1e');           // seduta
  r(3,24,2,19,'#151922');r(27,24,2,19,'#151922');                                 // gambe
  r(8,33,2,1,'#c98a4a');r(10,33,5,1,'#f4f1e8');r(15,33,1,1,'#ff7034');             // sigaretta
  [[16,31],[17,29],[17,27],[16,25],[15,23],[15,21],[16,19],[17,17]]
    .forEach(([x,y],i)=>r(x,y,1,2,'rgba(226,232,240,'+(.8-i*.08).toFixed(2)+')')); // fumo
  return c;
}
/* lo ingrandisco di un numero intero di pixel del telefono, così resta nitido */
function showLogo(){
  try{
    const c=makeLogo(),url=c.toDataURL(),dpr=window.devicePixelRatio||1;
    document.querySelectorAll('.logo-img').forEach(i=>{
      const max=Math.min(innerWidth*(i.classList.contains('small')?.66:.86),i.classList.contains('small')?260:380);
      const k=Math.max(1,Math.floor(max*dpr/c.width));
      i.src=url;i.style.width=(c.width*k/dpr)+'px';i.hidden=false;
    });
  }catch(e){}
}
showLogo();
