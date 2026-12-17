/* =====================================================================
   DIALOGHI DI SMOKE ALONE
   Qui ci sono tutti i testi delle conversazioni. Si possono cambiare
   liberamente: basta rispettare virgolette, virgole e parentesi.

   Ogni domanda ha:
   - tasto:    cosa c'è scritto sul pulsante
   - varianti: cosa compare nel fumetto (una a caso)
   - risposte: i pulsanti di risposta. Per ognuna:
       io:  cosa dici tu (una a caso)
       npc: cosa dice un personaggio della piazza (più elaborato, una a caso)
   - seguito:  (facoltativo) la domanda che può arrivare dopo
   - commenti: (facoltativo) come può chiudere chi ha chiesto

   Le frasi stanno in un fumetto: meglio restare sotto i 55 caratteri.
   ===================================================================== */

const DOMANDE=[
  {id:'qui',tasto:'Come sei finito qui?',
   varianti:['come sei finito qui?','come hai trovato sto posto?','chi ti ha portato qui?'],
   risposte:[
     {tasto:'Mi annoiavo',io:['noia pura. e tu?','mi annoiavo a morte'],
      npc:['ero sul divano a fissare il soffitto, poi boh, eccomi','noia totale. il soffitto non rispondeva']},
     {tasto:'Un amico',io:['colpa di un amico','me l\'ha passato un amico'],
      npc:['me l\'ha mandato un\'amica dicendo "fidati". mi fido poco','un amico. ora lui non viene mai, io sempre']},
     {tasto:'Per caso',io:['ci sono cascato dentro','per caso, giuro'],
      npc:['stavo scrollando alle 2 di notte, come sempre','per sbaglio. poi sono rimasto']}],
   seguito:'piace'},

  {id:'fumi',tasto:'Perché fumi?',
   varianti:['perché fumi?','come mai fumi?','perché fumi, tu?'],
   risposte:[
     {tasto:'Per staccare',io:['è la mia pausa dal mondo','per staccare un attimo'],
      npc:['cinque minuti in cui nessuno mi chiede niente','è l\'unico momento in cui nessuno mi cerca']},
     {tasto:'Abitudine',io:['ormai le mani vanno da sole','abitudine, purtroppo'],
      npc:['non lo so più, è come allacciarsi le scarpe','abitudine. come il caffè, ma peggio']},
     {tasto:'Sto smettendo',io:['questa è l\'ultima. giuro','sto smettendo, giuro'],
      npc:['sto smettendo da tre anni, vado alla grande','smetto lunedì. quale lunedì non si sa']}],
   seguito:'perchequi'},

  {id:'oggi',tasto:'Com\'è andata oggi?',
   varianti:['com\'è andata oggi?','giornata?','com\'è oggi?'],
   risposte:[
     {tasto:'Bene',io:['bene dai, stranamente','bene, per una volta'],
      npc:['oggi tutto liscio, sono quasi preoccupato','bene. nessuno mi ha fatto arrabbiare, record']},
     {tasto:'Così così',io:['si sopravvive','così così'],
      npc:['metà bene metà da buttare, come un panino della stazione','tipo il meteo: variabile']},
     {tasto:'Lasciamo stare',io:['non chiedere','lasciamo stare'],
      npc:['se te la racconto ci serve un pacchetto intero','non farmi parlare, che poi piango']}],
   commenti:['dai, domani va meglio','ti capisco','forza','ci sta']},

  {id:'dove',tasto:'Dove sei adesso?',
   varianti:['dove sei adesso?','da dove fumi?','sei fuori?'],
   risposte:[
     {tasto:'Sul balcone',io:['sul balcone','in balcone, in ciabatte'],
      npc:['sul balcone, in ciabatte e giacca. look da sfilata','sul balcone. il vicino mi guarda male']},
     {tasto:'Pausa lavoro',io:['in pausa dal lavoro','fuori dall\'ufficio'],
      npc:['davanti all\'ufficio, fingo di fare una telefonata','pausa lavoro. altri 5 minuti e rientro, forse']},
     {tasto:'Per strada',io:['per strada','sto camminando'],
      npc:['per strada, sto tornando a casa a piedi','fermo a un semaforo che non diventa mai verde']}]},

  {id:'bere',tasto:'Caffè o birra?',
   varianti:['caffè o birra?','meglio caffè o birra?'],
   risposte:[
     {tasto:'Caffè',io:['caffè, sempre','caffè'],
      npc:['caffè. il terzo di oggi, non giudicare','caffè e sigaretta, la colazione dei campioni']},
     {tasto:'Birra',io:['birra, dai','birra'],
      npc:['birra. una sola. forse due','birra fresca, anche a dicembre']},
     {tasto:'Tutti e due',io:['tutti e due','perché scegliere?'],
      npc:['caffè di giorno, birra di sera. persona semplice','tutti e due, ma non nello stesso bicchiere']}]},

  {id:'freddo',tasto:'Fa freddo lì?',
   varianti:['fa freddo lì?','che tempo fa da te?'],
   risposte:[
     {tasto:'Si gela',io:['si gela','un freddo cane'],
      npc:['si gela. fumo e respiro sono la stessa nuvola','non sento più le dita, ma va bene']},
     {tasto:'Si sta bene',io:['si sta bene','tempo perfetto'],
      npc:['si sta da dio, quasi quasi ne accendo un\'altra','aria buona, per quanto possa dirlo io']},
     {tasto:'Sono dentro, shh',io:['sono dentro, shh','sono al chiuso, non dirlo'],
      npc:['sono dentro con la finestra aperta. non dirlo a nessuno','sono al chiuso. vietato, lo so']}]},

  {id:'musica',tasto:'Che musica ascolti?',
   varianti:['che musica ascolti?','cosa stai ascoltando?'],
   risposte:[
     {tasto:'La radio di qui',io:['la radio di qui','questa radio'],
      npc:['questa radio. mi è entrata in testa','la radio della piazza, è ipnotica']},
     {tasto:'Roba vecchia',io:['roba vecchia','solo roba vecchia'],
      npc:['roba di quando ero piccolo. nostalgia pura','i dischi di mio padre, tutti graffiati']},
     {tasto:'Il silenzio',io:['il silenzio','niente, silenzio'],
      npc:['niente. il silenzio è sottovalutato','il rumore del traffico, se conta']}]},
];

/* domande che arrivano solo come "seguito" di un'altra */
const SEGUITI=[
  {id:'piace',tasto:'E ti piace?',
   varianti:['e ti piace?','e ti piace qui?'],
   risposte:[
     {tasto:'Sì, tanto',io:['sì, tanto','mi piace un sacco'],
      npc:['tantissimo. qui nessuno fuma da solo','sì. è come un bar, ma senza conto']},
     {tasto:'Ancora non so',io:['ancora non so','vediamo'],
      npc:['devo ancora capire. intanto resto','boh. però sono tornato, quindi forse sì']},
     {tasto:'Chiedimelo dopo',io:['chiedimelo dopo','a fine sigaretta te lo dico'],
      npc:['chiedimelo a fine sigaretta','te lo dico al prossimo tiro']}]},

  {id:'perchequi',tasto:'E perché proprio qui?',
   varianti:['e perché proprio qui?','e perché fumi qui?'],
   risposte:[
     {tasto:'Per compagnia',io:['per compagnia','per non stare da solo'],
      npc:['per compagnia. a casa ci siamo solo io e il gatto','per vedere facce, anche se a pixel']},
     {tasto:'Da soli è triste',io:['fumare da soli è triste','da solo è triste'],
      npc:['fumare da soli è triste. qui no','perché da solo mi faccio troppe domande']},
     {tasto:'Per la radio',io:['mi piace la radio','per la radio'],
      npc:['per la radio, onestamente','la radio. e le panchine comode']}]},
];

/* reazioni veloci: sempre disponibili */
const REAZIONI=[
  {tasto:'Ciao!',io:['ciao!','ehi, ciao'],npc:['ciao!','ehi!','ciao ciao']},
  {tasto:'Ahah',io:['ahah','ahahah'],npc:['ahah','eh già','ahahah']},
  {tasto:'Ti capisco',io:['ti capisco','ti capisco, davvero'],npc:['grazie','eh già','lo so']},
  {tasto:'Forza',io:['forza!','dai, forza'],npc:['grazie, ci provo','forza anche a te']},
  {tasto:'Buona pausa',io:['buona pausa','goditela'],npc:['anche a te','grazie, ci voleva']},
  {tasto:'Ci vediamo',io:['ci vediamo','alla prossima'],npc:['alla prossima sigaretta','ci vediamo qui']},
];

/* chiusure generiche dopo una risposta */
const COMMENTI=['ahah','capito','ci sta','bella','ti capisco','eh già'];
