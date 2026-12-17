/* =====================================================================
   COLLEGAMENTO A SUPABASE
   Incolla qui i due valori che trovi su supabase.com, nel tuo progetto:
   "Project Settings" → "API" (o "Data API" / "API Keys").

   - SUPABASE_URL: l'indirizzo del progetto, tipo https://abcd1234.supabase.co
   - SUPABASE_KEY: la chiave PUBBLICA ("publishable", inizia con sb_publishable_,
     oppure quella vecchia "anon"). È fatta per stare nel sito: è sicura
     perché le regole (RLS) nel database decidono cosa si può fare.

   MAI incollare qui la chiave "secret" o "service_role": quella non deve
   uscire da supabase.com.

   Se lasci vuoto, il sito funziona in "modalità prova" con i personaggi finti.
   ===================================================================== */
window.CONFIG={
  SUPABASE_URL:'',
  SUPABASE_KEY:'',
  PERSONE_PER_PIAZZA:20,   // oltre, si apre una seconda piazza uguale
  PIAZZE:5,
};
