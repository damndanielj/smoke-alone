# Tappa 2: Smoke Alone online con Supabase

## Cosa ti serve fare (una volta sola, circa 10 minuti, meglio dal computer)

1. **Crea il progetto.** Vai su [supabase.com](https://supabase.com), accedi (anche con GitHub) e fai "New project". Piano **Free**. Scegli una regione europea, per esempio Frankfurt. La password del database salvala da qualche parte: non serve al sito e **non va mai scritta nel progetto**.
2. **Attiva gli accessi anonimi.** Vai in *Authentication → Sign In / Providers* (o *Settings*) e accendi **"Allow anonymous sign-ins"**. Serve perché ogni telefono abbia una sua "tessera" senza email.
3. **Crea il database.** Vai in *SQL Editor → New query*, incolla tutto il file `supabase/setup.sql` e premi **Run**. Deve finire con "Success".
4. **Rendi privati i canali (consigliato).** Vai in *Realtime → Settings* e spegni **"Allow public access"**. Così nella piazza entra solo chi ha un personaggio.
5. **Mandami due valori**, da *Project Settings → API Keys* (o "API"):
   - **Project URL**, del tipo `https://abcd1234.supabase.co`;
   - la chiave **publishable** (`sb_publishable_...`) oppure la vecchia **anon**.

   Queste due sono pubbliche: stanno nel sito, e va bene così. **Non mandarmi mai la chiave `secret` o `service_role`.**

Io le metto in `js/config.js` e il sito passa da "modalità prova" a piazza vera.

---

## La struttura dei dati

### Tabelle (dati salvati)

| Tabella | Cosa contiene | Chi la legge | Chi la scrive |
|---|---|---|---|
| `profili` | nickname, **hash** del PIN (mai il PIN), aspetto, tentativi sbagliati | nessuno da fuori | solo le funzioni |
| `mozziconi` | posizione x, y dei mozziconi a terra (restano gli **ultimi 50**) | tutti i collegati | solo le funzioni |
| `firme` | nickname di chi ha firmato la panchina murales (restano le **ultime 30**) | tutti i collegati | solo le funzioni |
| `parole_vietate` | radici vietate nei nickname | nessuno da fuori | solo tu, dal pannello |

Le **RLS** (Row Level Security, "regole per riga") sono accese su tutte le tabelle: se una regola non dà il permesso, il permesso non c'è.

### Funzioni (le uniche "porte" per scrivere)

| Funzione | Cosa fa | Limite |
|---|---|---|
| `entra(nick, pin, aspetto)` | crea il personaggio o lo riprende con il PIN | 5 PIN sbagliati: blocco di 15 minuti |
| `chi_sono(ids)` | dà nickname e aspetto di chi è in piazza | max 60 alla volta |
| `lascia_mozzicone(x, y)` | il mozzicone a fine sigaretta | 1 ogni 20 secondi |
| `raccogli_mozzicone(id)` | lo toglie da terra per tutti | se due lo prendono insieme, vince il primo |
| `firma_panchina()` | aggiunge la tua firma | 1 ogni 10 minuti |

**Nickname:** da 2 a 10 lettere minuscole o numeri. Il filtro capisce anche i trucchi (`c4zz0`, `merdaaa`). La lista sta nella tabella `parole_vietate` e la puoi allungare dal pannello di Supabase (*Table Editor*).

**PIN:** 4 cifre, salvato con `bcrypt` (un "hash": una specie di impronta da cui non si risale al PIN). Sullo stesso telefono non te lo richiede. Su un telefono nuovo sì, e il personaggio torna con il suo aspetto.

### Tempo reale (Realtime)

| Canale | Tipo | Cosa passa | Chi lo riceve |
|---|---|---|---|
| `piazza:1` (e `piazza:2`… se piena) | **Presence** | dove vai (solo il punto di arrivo), su che posto sei seduto, aspetto | tutti in quella piazza |
| `panchina:1:B` | **Broadcast** | domanda/risposta/reazione come **numeri** (es. domanda "fumi", risposta 2, variante 1) | solo chi è su quella panchina |
| `db` | **Postgres Changes** | mozziconi aggiunti/tolti, nuove firme | tutti |

Nessun testo libero viaggia mai: chi riceve ricostruisce la frase da `js/dialoghi.js`. I nickname arrivano dal database, non dai messaggi, così nessuno può comparire con un nome non filtrato.

---

## I limiti del piano gratuito (dalla documentazione ufficiale)

- **200 connessioni** contemporanee.
- **100 messaggi al secondo.** Un messaggio mandato a 20 persone conta come 20.
- **2 milioni di messaggi al mese.**
- Presenza: **massimo 5 aggiornamenti ogni 30 secondi** per telefono.

Come il gioco ci sta dentro:

- La posizione si manda solo quando cambi destinazione, al massimo una volta ogni 6,5 secondi.
- Le frasi vanno solo alla panchina (2 persone, non tutta la piazza).
- Ogni piazza tiene **20 persone**. Se è piena, si apre `piazza:2`, uguale (fino a 5 piazze). I mozziconi e le firme sono gli stessi per tutte.
- A fine sigaretta (10 minuti, o "Spegni") esci dai canali e liberi la connessione.

**Personaggi finti di compagnia:** a piazza vuota ce ne sono 5. Ogni persona vera che entra ne fa uscire 2, dal passaggio in alto. Se una persona vera si siede sulla loro panchina, lasciano il posto. Esistono solo sul tuo telefono (non usano messaggi) e il contatore "in piazza" conta solo le persone vere.

**In pratica:** per un gruppo di amici o una piccola community va benissimo. Se un giorno ci fossero centinaia di persone ogni sera, il limite dei 2 milioni al mese arriverebbe, e servirebbe il piano Pro (25 $/mese).

## Cose da sapere

- Gli utenti anonimi non vengono cancellati da soli. Se diventano tanti, si possono pulire dal pannello (*Authentication → Users*).
- Supabase ha già un limite di **30 accessi anonimi all'ora per indirizzo IP**. Se arrivassero abusi, si può aggiungere un CAPTCHA (Cloudflare Turnstile) più avanti.
- Supabase segnala che le chiavi `anon` verranno sostituite dalle `publishable` nel 2027: usa già la `publishable` se la vedi.
