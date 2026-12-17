/* ---------- omini nello stile della guida (22 pixel di larghezza) ----------
   Ogni omino è una griglia di lettere: ogni lettera è un colore.
   O contorno · H cappello · h ombra cappello · k luce cappello · C capelli
   S pelle · s ombra pelle · E occhi · J felpa · j ombra felpa · l luce felpa · d laccetti
   P jeans · p ombra jeans · B scarpe · b suola
   Così cappello, felpa e carnagione cambiano colore in diretta. */
const HEAD={
  berretto:[
'........OOOOOO........',
'......OOkkkkHHOO......',
'.....OkkHHHHHHHHO.....',
'....OkHHHHHHHHHHhO....',
'....OHHHHHHHHHHhhO....',
'...OhHhHhHhHhHhHhhO...',
'...OhHhHhHhHhHhHhhO...',
'...OOhhhhhhhhhhhhOO...'],
  cappellino:[
'......................',
'.......OOOOOOOO.......',
'.....OOkkHHHHHHOO.....',
'....OkkHHHHHHHHHhO....',
'....OkHHHHHHHHHHhO....',
'....OHHHHHHHHHHHhO....',
'..OOhhhhhhhhhhhhhhOO..',
'..OOOOOOOOOOOOOOOOOO..'],
  cappuccio:[
'.......OOOOOOOO.......',
'.....OOlJJJJJJJOO.....',
'....OlJJJJJJJJJJjO....',
'...OlJJJJJJJJJJJjjO...',
'...OlJjjjjjjjjjjJjO...',
'...OJjjjjjjjjjjjjjO...',
'...OJSSSSSSSSSSssjO...',
'...OJSSSSSSSSSSssjO...'],
  nessuno:[
'......................',
'.......OOOOOOOO.......',
'.....OOCCCCCCCCOO.....',
'....OCCCCCCCCCCCCO....',
'....OCCCCCCCCCCCCO....',
'....OCCCCCCCCCCCCO....',
'....OCSSSCCSSSSCCO....',
'....OSSSSSSSSSSssO....'],
};
const FACE=[
'....OSSSSSSSSSSssO....',
'....OSSSSSSSSSSssO....',
'....OSSSESSSSESssO....',
'....OSSSESSSSESssO....',
'....OSSSSSSSSSSssO....',
'....OSSSSSssSSSssO....',
'.....OSSSSSSSSssO.....',
'......OOsSSSSsOO......'];
const BODY=[
'....OOJJJdJJdJJJOO....',
'...OlJJJJdJJdJJJjjO...',
'..OlJJJJJdJJdJJJJjjO..',
'..OlJJJJJjJJjJJJJjjO..',
'..OlJJJJJjJJjJJJJjjO..',
'..OljJJJJjJJjJJJJjjO..',
'..OlJjjjjjjjjjjjJjjO..',
'..OSJJJJJJJJJJJJJjSO..',
'..OSOjjjjjjjjjjjjOSO..',
'...OO.OPPPPPPPPO.OO...'];
const LEGS={
  fermo:[
'......OPPPPPPPPO......',
'......OPPpOOPPpO......',
'......OPPpOOPPpO......',
'......OPPpOOPPpO......',
'.....OBBBBOOBBBBO.....',
'.....ObbbbOObbbbO.....',
'......OOOO..OOOO......'],
  passoA:[
'......OPPPPPPPPO......',
'......OPPpOOPPpO......',
'......OPPpOOPPpO......',
'.....OBBBBOOPPpO......',
'.....ObbbbOOBBBBO.....',
'......OOOO.ObbbbO.....',
'............OOOO......'],
  passoB:[
'......OPPPPPPPPO......',
'......OPPpOOPPpO......',
'......OPPpOOPPpO......',
'......OPPpOOBBBBO.....',
'.....OBBBBOObbbbO.....',
'.....ObbbbO.OOOO......',
'......OOOO............'],
  seduto:[
'.....OPPPPPPPPPPO.....',
'.....OPPPpOOPPPpO.....',
'.....OPPPpOOPPPpO.....',
'.....OBBBBOOBBBBO.....',
'.....ObbbbOObbbbO.....',
'......OOOO..OOOO......'],
};
const HAIR='#3a2a22';
const spriteCache={};
/* restituisce l'omino già disegnato (lo prepara una volta sola per ogni combinazione) */
function spriteFor(e,pose){
  const key=[e.hat,e.cap,e.shirt,e.skin,e.long?1:0,pose].join('|');
  if(spriteCache[key])return spriteCache[key];
  let face=FACE;
  if(e.hat==='cappuccio')face=FACE.map((r,i)=>i<7?r.slice(0,3)+'OJ'+r.slice(5,17)+'jO'+r.slice(19):r);
  const rows=[...(HEAD[e.hat]||HEAD.berretto),...face,...BODY,...LEGS[pose]];
  const pal={O:'#151922',H:e.cap,h:shade(e.cap,.72),k:shade(e.cap,1.25),C:HAIR,
    S:e.skin,s:shade(e.skin,.85),E:'#151922',J:e.shirt,j:shade(e.shirt,.72),l:shade(e.shirt,1.22),d:'#e2e8f0',
    P:'#3b4a6b',p:'#2c3852',B:'#4a5068',b:'#e2e8f0'};
  const c=document.createElement('canvas');c.width=22;c.height=rows.length;
  const g=c.getContext('2d');
  rows.forEach((r,y)=>{for(let x=0;x<22;x++){const k=r[x];if(k!=='.'){g.fillStyle=pal[k];g.fillRect(x,y,1,1)}}});
  if(e.long)for(let y=8;y<21;y++){ // capelli lunghi (solo per i personaggi della piazza)
    g.fillStyle=pal.O;g.fillRect(3,y,1,1);g.fillRect(18,y,1,1);
    g.fillStyle=y<20?HAIR:pal.O;g.fillRect(4,y,1,1);g.fillRect(17,y,1,1);
  }
  g.fillStyle='#f4f1e8';g.fillRect(19,23,2,1);g.fillStyle='#ff7034';g.fillRect(21,23,1,1); // sigaretta
  return spriteCache[key]=c;
}
