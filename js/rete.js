/* =====================================================================
   PIAZZA ONLINE (Supabase)
   Se js/config.js è vuoto, o Supabase non risponde, si gioca in
   "modalità prova" con i personaggi finti, come nella Tappa 1.

   Come viaggiano le informazioni:
   - PRESENZA (Presence) sul canale "piazza:N": chi c'è, dove va, dove
     siede. Si manda solo il punto di arrivo, mai i singoli passi, e al
     massimo una volta ogni 6,5 secondi (limite del piano gratuito).
   - MESSAGGI (Broadcast) sul canale "panchina:N:B": le frasi
     preimpostate, solo a chi è sulla stessa panchina. Viaggiano come
     numeri (domanda, risposta, variante), mai come testo libero.
   - DATABASE: mozziconi e firme salvati, con gli aggiornamenti in
     tempo reale (Postgres Changes).
   ===================================================================== */
const rete=(function(){
  const C=window.CONFIG||{};
  const configurata=!!(C.SUPABASE_URL&&C.SUPABASE_KEY&&window.supabase&&supabase.createClient);
  const sb=configurata?supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY):null;
  const MAX=C.PERSONE_PER_PIAZZA||20,PIAZZE=C.PIAZZE||5,PAUSA=6500;
  const r={configurata,on:false,dentro:false,pid:null,stanza:0,gente:new Map()};
  let room=null,bench=null,benchN=null,db=null,lastTrack=0,trackTimer=null,ver=0,giro=0;
  const nomi=new Map(),chiedere=new Set();let chiediTimer=null;
  /* i personaggi finti fanno compagnia quando la piazza è vuota */
  const FINTI=[...npcs];FINTI.forEach(n=>n.finto=true);
  let prossimo=0;

  /* profilo ricordato su questo telefono: solo id e nickname, mai il PIN */
  r.locale=function(){try{const d=JSON.parse(localStorage.getItem('smokealone.profilo')||'null');return d&&d.id&&d.nick?d:null}catch(e){return null}};
  const salvaLocale=d=>{try{localStorage.setItem('smokealone.profilo',JSON.stringify({id:d.id,nick:d.nick}))}catch(e){}};
  const entro=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('tempo')),ms))]);

  /* ---------- entrare: crea o riprende il personaggio ---------- */
  r.entra=async function(look,pin){
    if(!configurata)return{offline:true};
    try{
      const{data:s}=await entro(sb.auth.getSession(),8000);
      if(!s||!s.session){const{error}=await entro(sb.auth.signInAnonymously(),8000);if(error)throw error}
      const{data,error}=await entro(sb.rpc('entra',{p_nick:look.nick,p_pin:pin||null,
        p_aspetto:{hat:look.hat,cap:look.cap,shirt:look.shirt,skin:look.skin}}),8000);
      if(error)throw error;
      if(data.errore)return data;
      r.pid=data.id;salvaLocale(data);r.on=true;
      return data;
    }catch(e){console.warn('Supabase:',e);return{errore:'rete'}}
  };

  /* ---------- entrare in piazza (a ogni sigaretta) ---------- */
  r.inPiazza=async function(){
    if(!r.on||r.dentro)return;
    r.dentro=true;const mio=++giro;
    try{
      await sb.realtime.setAuth();
      await caricaTerra();
      if(mio!==giro)return;
      db=sb.channel('db')
        .on('postgres_changes',{event:'INSERT',schema:'public',table:'mozziconi'},p=>nuovoMozzicone(p.new))
        .on('postgres_changes',{event:'DELETE',schema:'public',table:'mozziconi'},p=>{const i=butts.findIndex(b=>b.id===p.old.id);if(i>=0)butts.splice(i,1)})
        .on('postgres_changes',{event:'INSERT',schema:'public',table:'firme'},p=>{signs.push(p.new.nick);if(signs.length>30)signs.shift();refresh()})
        .subscribe();
      for(let n=1;n<=PIAZZE;n++){
        const ch=await apri(n);
        if(mio!==giro){sb.removeChannel(ch);return}
        if(ch){room=ch;r.stanza=n;break}
      }
      if(!room){r.dentro=false;$('hint').textContent='Le piazze sono tutte piene. Riprova tra poco.';return}
      invia();sync();
    }catch(e){console.warn('Supabase:',e);$('hint').textContent='La piazza online non risponde. Riprova tra poco.'}
  };
  /* apre il canale di una piazza: se è piena lo richiude */
  function apri(n){
    return new Promise(res=>{
      const ch=sb.channel('piazza:'+n,{config:{private:true,presence:{key:r.pid}}});
      let fatto=false;
      const fine=()=>{
        if(fatto)return;fatto=true;
        const altri=Object.keys(ch.presenceState()).filter(k=>k!==r.pid).length;
        if(altri>=MAX){sb.removeChannel(ch);res(null)}else res(ch);
      };
      ch.on('presence',{event:'sync'},()=>{if(fatto&&ch===room)sync();else fine()})
        .subscribe(s=>{
          if(s==='SUBSCRIBED')setTimeout(fine,1500);           // se la piazza è vuota il "sync" può non arrivare
          if((s==='CHANNEL_ERROR'||s==='TIMED_OUT')&&!fatto){fatto=true;sb.removeChannel(ch);res(null)}
        });
    });
  }
  async function caricaTerra(){
    const[m,f]=await Promise.all([
      sb.from('mozziconi').select('id,x,y').order('id',{ascending:false}).limit(50),
      sb.from('firme').select('nick').order('id',{ascending:false}).limit(30)]);
    if(m.data){butts.length=0;m.data.reverse().forEach(nuovoMozzicone)}
    if(f.data){signs.length=0;f.data.reverse().forEach(x=>signs.push(x.nick))}
  }
  function nuovoMozzicone(b){
    if(!b||butts.some(x=>x.id===b.id))return;
    butts.push({id:b.id,x:b.x,y:b.y});if(butts.length>50)butts.shift();
  }

  /* ---------- uscire (fine sigaretta) ---------- */
  r.esci=function(){
    giro++;clearTimeout(trackTimer);
    for(const ch of [bench,room,db])if(ch)sb.removeChannel(ch);
    bench=room=db=null;benchN=null;r.dentro=false;
    for(const e of [...r.gente.values()])togli(e);
  };

  /* ---------- presenza: dove sono io ---------- */
  function stato(){
    const p=player,c=p.seat||p.pending,l={hat:p.hat,cap:p.cap,shirt:p.shirt,skin:p.skin};
    if(c)return{s:[benches.indexOf(c.b),c.i],t:p.sitT||0,l,v:++ver};
    return{x:Math.round(p.tx!==null?p.tx:p.x),y:Math.round(p.ty!==null?p.ty:p.y),l,v:++ver};
  }
  function invia(){lastTrack=Date.now();if(room)room.track(stato()).catch(()=>{})}
  /* da chiamare ogni volta che cambio destinazione: parte subito, o appena possibile */
  r.muovi=function(){
    if(!room)return;
    clearTimeout(trackTimer);
    const wait=lastTrack+PAUSA-Date.now();
    if(wait<=0)invia();else trackTimer=setTimeout(invia,wait);
  };

  /* ---------- presenza: dove sono gli altri ---------- */
  function sync(){
    if(!room)return;
    const state=room.presenceState(),visti=new Set();
    for(const[key,metas]of Object.entries(state)){
      if(key===r.pid||!metas.length)continue;
      visti.add(key);
      const m=metas[metas.length-1];
      let e=r.gente.get(key);
      if(!e){const info=nomi.get(key);if(!info){chiedi(key);continue}e=crea(key,info,m)}
      applica(e,m);
    }
    for(const[key,e]of r.gente)if(!visti.has(key))togli(e);
    conta();refresh();
  }
  /* nickname dal database (non dal messaggio: così nessuno può spacciarsi per un nickname non filtrato) */
  function chiedi(key){
    chiedere.add(key);clearTimeout(chiediTimer);
    chiediTimer=setTimeout(async()=>{
      const ids=[...chiedere];chiedere.clear();
      const{data}=await sb.rpc('chi_sono',{p_ids:ids});
      (data||[]).forEach(d=>nomi.set(d.id,d.nick));
      sync();
    },120);
  }
  const lista=(v,l)=>l.includes(v)?v:l[0];
  function aspetto(e,l){
    if(!l)return;
    e.hat=HATS.some(h=>h[0]===l.hat)?l.hat:'berretto';
    e.cap=lista(l.cap,CAPS);e.shirt=lista(l.shirt,SHIRTS);e.skin=lista(l.skin,SKINS);
  }
  function crea(key,nick,m){
    const e=mk(nick,{},180,H-44);e.pid=key;e.remote=true;e.v=-1;e.nuovo=true;
    npcs.push(e);r.gente.set(key,e);return e;
  }
  function applica(e,m){
    aspetto(e,m.l);
    if(m.v===e.v)return;e.v=m.v;
    const nuovo=e.nuovo;e.nuovo=false;
    if(m.s){
      const b=benches[m.s[0]],i=m.s[1];if(!b||!(i>=0&&i<3))return;
      e.sitT=m.t||0;
      if(e.seat&&e.seat.b===b&&e.seat.i===i)return;
      const occ=b.seats[i];
      if(occ&&occ!==e&&(occ.finto||(occ.sitT||0)>e.sitT))scaccia(occ);   // chi si è seduto prima tiene il posto (i finti lo cedono sempre)
      if(nuovo&&!b.seats[i]){stand(e);sit(e,b,i)}else goSeat(e,b,i);
    }else{
      stand(e);e.pending=null;
      const x=clamp(m.x|0,0,W),y=clamp(m.y|0,-40,H+40);
      if(nuovo){e.x=clamp(x,24,336);e.y=clamp(y,60,480);e.tx=e.ty=null}else{e.tx=x;e.ty=y}
    }
  }
  function togli(e){
    stand(e);e.pending=null;
    const i=npcs.indexOf(e);if(i>=0)npcs.splice(i,1);
    if(e.pid)r.gente.delete(e.pid);
  }
  /* due persone sullo stesso posto: chi è arrivato dopo si alza */
  function scaccia(e){
    if(e.finto){vai(e);return}
    stand(e);e.pending=null;
    if(e.me){$('hint').textContent='Qualcuno si era già seduto lì. Scegli un altro posto.';r.muovi();refresh()}
  }
  r.scaccia=scaccia;
  function conta(){if(room)$('online').textContent=r.gente.size+1}

  /* ---------- personaggi finti: 5 a piazza vuota, 2 in meno per ogni persona vera ---------- */
  function vai(n){   // esce dal passaggio in alto
    stand(n);n.pending=null;n.leaving=true;n.tx=clamp(n.x,GAP.x0+14,GAP.x1-14);n.ty=-20;
  }
  function arriva(n){   // entra dal passaggio in basso e cerca un posto libero dove non ci sono persone vere
    n.leaving=false;n.bubble=null;n.x=180;n.y=H+34;npcs.push(n);
    const posti=[];
    benches.forEach(b=>{if(!b.seats.some(s=>s&&(s.remote||s.me)))b.seats.forEach((s,i)=>{if(!s)posti.push([b,i])})});
    if(n===wanderer||!posti.length){n.tx=296;n.ty=262;return}
    const[b,i]=posti[Math.floor(Math.random()*posti.length)];goSeat(n,b,i);
  }
  function riempi(){
    const now=performance.now();
    for(const n of [...npcs])if(n.leaving&&n.tx===null&&n.y<0)togli(n);     // uscito: sparisce
    for(const n of npcs)if(n.finto&&!n.leaving&&n.seat&&n.seat.b.seats.some(s=>s&&s.remote))vai(n);   // lascia la panchina alle persone vere
    if(now<prossimo)return;
    const target=Math.max(0,FINTI.length-2*r.gente.size);
    const attivi=npcs.filter(n=>n.finto&&!n.leaving);
    const mia=player.seat&&player.seat.b;
    if(attivi.length>target){vai(attivi.find(n=>!n.seat||n.seat.b!==mia)||attivi[0]);prossimo=now+1500}
    else if(attivi.length<target){const n=FINTI.find(f=>!npcs.includes(f));if(n){arriva(n);prossimo=now+4000}}
  }

  /* ---------- panchina: le frasi ---------- */
  r.tick=function(){
    if(r.on)riempi();
    if(!r.dentro||!room)return;
    const want=player.seat?benches.indexOf(player.seat.b):null;
    if(want===benchN)return;
    if(bench)sb.removeChannel(bench);
    bench=null;benchN=want;
    if(want===null)return;
    bench=sb.channel('panchina:'+r.stanza+':'+want,{config:{private:true}})
      .on('broadcast',{event:'d'},({payload})=>ricevi(payload))
      .subscribe();
  };
  r.dici=function(m){if(bench)bench.send({type:'broadcast',event:'d',payload:{...m,da:r.pid}}).catch(()=>{})};
  function ricevi(m){
    if(!m)return;
    const e=r.gente.get(m.da);if(!e||!stillWith(e))return;
    const now=performance.now();if(e.ultimo&&now-e.ultimo<700)return;e.ultimo=now;  // niente raffiche
    if(m.k==='q'){
      const q=findQ(m.q),t=q&&q.varianti[m.v];if(!t)return;
      say(e,t);sfx('re');
      if(!conv.asked){conv.asked={by:e,q,t:20};conv.quiet=0;refresh()}
    }else if(m.k==='a'){
      const q=findQ(m.q),ri=q&&q.risposte[m.r],t=ri&&ri.io[m.v];if(!t)return;
      say(e,t);sfx('re');
      if(m.a===r.pid&&/e tu\?$/.test(t)&&!conv.asked){conv.asked={by:e,q,t:20};refresh()}  // "e tu?" tocca a me
    }else if(m.k==='x'){
      const x=REAZIONI[m.x],t=x&&x.io[m.v];if(!t)return;
      say(e,t);sfx('re');
    }
  }

  /* ---------- mozziconi e firme ---------- */
  r.raccogli=async function(id){
    const{data,error}=await sb.rpc('raccogli_mozzicone',{p_id:id});
    if(error||data===false){st.carry=Math.max(0,st.carry-1);refresh()}   // l'aveva già preso qualcun altro
  };
  r.lascia=async function(x,y){
    const{data}=await sb.rpc('lascia_mozzicone',{p_x:Math.round(x),p_y:Math.round(y)});
    if(data)nuovoMozzicone({id:data,x:Math.round(x),y:Math.round(y)});
  };
  r.firma=async function(){
    const{data}=await sb.rpc('firma_panchina');
    if(data===false)$('hint').textContent='Hai già firmato da poco. Riprova più tardi.';
  };

  addEventListener('pagehide',()=>{if(r.dentro)r.esci()});
  return r;
})();
