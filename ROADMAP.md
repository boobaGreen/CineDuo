# CineDuo — Roadmap, Strategia & Analisi di Mercato

> **Vision:** *«La sala cinema privata per due.»*
> Un'app pulita, veloce e senza pubblicità che unisce **watchlist condivisa, stato incrociato (nuovo / visto da uno / visto da entrambi), diario con doppio voto, Match serale e dove guardarlo in streaming** — con archivio personale portabile tra più stanze o coppie.

---

## 1. Decisioni Strategiche (Piattaforma & Stack)

### Percorso scelto: **Web + PWA → Capacitor (iOS & Android)**
| Fase | Piattaforma | Tecnologia | Perché |
|---|---|---|---|
| **Fase 1–2 (ora → validazione)** | **Web App + PWA** | React + Vite + Tailwind CSS v4 + Vercel Serverless + Supabase (Auth, Postgres, Realtime) | **€0 di costi store**, deploy istantaneo in 30s, link invito apribile direttamente da **WhatsApp** senza download |
| **Fase 3 (dopo traction reale)** | **iOS & Android (Store)** | **Capacitor** sullo stesso codice React | Riusa ~90% del frontend esistente, aggiunge notifiche push native e presenza su App Store / Google Play senza riscrivere in React Native / Flutter |

> **Nota architetturale chiave — Archivio personale ≠ Dati di stanza:**
> - **`user_movies` (globale per `user_id`):** `watched`, `rating`, `personal_note`, `personal_comment` — seguono l'utente per sempre anche se cambia coppia o partecipa a più stanze.
> - **`room_items` & `room_swipes` (per `room_id`):** `watchlist`, `shared_note`, `shared_comment`, swipe del Match — isolati nella singola stanza con **Row Level Security (RLS)** vera (`auth.uid()`).

---

## 2. Analisi di Mercato & Competitor

| Competitor | Cosa offre bene | Limiti & lamentele reali degli utenti |
|---|---|---|
| **WeWatch** | Interfaccia pulita, filtri mood e streaming | Sincronizzazione tra partner talvolta macchinosa; community ridotta |
| **MovieMatch / Match Movie (cloni)** | Stanze con codice invito, swipe Sì/No rapido | Regioni/cataloghi sballati, bug visivi (`null, null, null` nelle trame), gestione privacy/eliminazione account carente |
| **CineSwipe** | UI moderna, tracker completo + AI + filtri streaming | Interfaccia troppo carica per chi vuole decidere in 2 minuti; frizione su ads/abbonamenti |
| **Matched (Taste.io)** | Profili cinematici sofisticati per coppie | Algoritmo percepito come arbitrario/pretenzioso, sistema voti rigido, import Letterboxd/IMDb macchinoso |
| **Letterboxd** | Standard mondiale per diario, voti e community | **Nessuna watchlist condivisa nativa**, nessun Match, nessun *Pesca a sorte* |
| **JustWatch** | Il migliore per *dove* guardare un film in streaming | Zero diario di coppia, zero voti a due, zero Match |

### Cosa abbiamo **in più** noi (Vantaggio competitivo)
1. **Unico flusso completo *prima → durante → dopo* la visione:** Match *Scopri nuovi* / *Stasera quale?* → Dove guardarlo & Trailer → Doppio voto & Diario con note separate.
2. **Stato incrociato immediato:** sapere al volo se un titolo è *Nuovo per entrambi*, *Già visto da uno* (ottimo per rivederlo insieme!) o *Visto da entrambi*.
3. **Semplicità "anti-bloat" + PWA immediata:** elegante, zero pubblicità invasive, utilizzabile in 5 secondi da link WhatsApp.
4. **Spiegazione trasparente dei consigli:** mostra sempre i titoli seed (*«Ispirati a: …»*) + algoritmo bilanciato (*round-robin + genre cap + wildcard*).
5. **Archivio personale portabile:** separato dalla singola stanza + export/import JSON `v2`.

### Cosa ci **manca** ancora (Gap da colmare)
- **🔴 Priorità alta — Auth & Stanze live:** Supabase Auth (Anonymous o Magic Link) + creazione stanza / ingresso con codice invito (`CINE-XXXX`) + link diretto WhatsApp.
- **🔴 Priorità alta — Filtro «Solo sulle nostre piattaforme streaming»:** usare `with_watch_providers` + `watch_region` di TMDB dentro Esplora e Match.
- **🟡 Priorità media — Multi-lingua (`IT + EN`) + regione streaming configurabile:** apre subito al mercato internazionale (~10x più grande).
- **🟡 Priorità media — Import CSV da Letterboxd / IMDb + import JSON `v2` da CineMatch privato.**
- **🟡 Priorità media — Privacy Policy, Termini & pulsante «Elimina account e stanza»** (obbligatorio per GDPR e store mobile).
- **🟢 Priorità bassa — Condivisione Card «Match» / «Top del mese» (9:16)**, **Web Push**, **CineDuo Wrapped annuale**.

---

## 3. Modello di Monetizzazione & Vincoli Legali TMDB

### Strategia graduale
- **No pubblicità invasiva:** distrugge l'atmosfera della serata cinema.
- **Fase 1 (Primi 6 mesi / validazione — fino a ~500–1000 coppie attive):**
  - **100% gratuito** + tasto opzionale **`Supportaci / Offrici un caffè`** (Ko-fi / Buy Me a Coffee).
  - Massima adozione senza attriti + zero complessità legali iniziali.
- **Fase 2 (Con traction consolidata — previa verifica licenza commerciale TMDB):**
  - **Freemium "per stanza"** (non a persona!):
    - **Free:** 1 stanza coppia, catalogo completo, stato incrociato, Match base, Diario, PWA.
    - **CineDuo Plus (~€2,49/mese o €19,99/anno per stanza):** più stanze (coppia + gruppi amici), filtri *solo sui propri abbonamenti streaming*, import Letterboxd/IMDb, card social personalizzate, *CineDuo Wrapped*.

### Obblighi TMDB
- **Attribuzione obbligatoria** già inclusa nel footer: *"This product uses the TMDB API but is not endorsed or certified by TMDB."*
- **Licenza commerciale:** prima di attivare abbonamenti a pagamento o ads, verificare/richiedere i termini commerciali direttamente a TMDB.

---

## 4. Stima Costi Infrastruttura

| Voce | Avvio (0–500 coppie) | Crescita (1.000–5.000 coppie) | Note |
|---|---|---|---|
| **Dominio** (`.app` / `.com`) | ~€10–15/anno | ~€10–15/anno | Verifica disponibilità `cineduo.app` / simili |
| **Vercel** | **€0** (Hobby) | €20/mese (Pro) | Pro necessario quando diventa progetto commerciale |
| **Supabase** | **€0** (Free, 500 MB DB) | \$25/mese (Pro) | Su Free, cron keepalive evita la pausa dopo 7 gg di inattività |
| **Sentry** (error monitoring) | **€0** (Free) | €0–26/mese | Fondamentale per catturare subito errori su iOS/Brave |
| **Apple Developer** *(solo Fase 3)* | €0 | \$99/anno | Solo al lancio su App Store con Capacitor |
| **Google Play** *(solo Fase 3)* | €0 | \$25 una tantum | Solo al lancio su Play Store con Capacitor |
| **Totale indicativo** | **~€1/mese** | **~€45–55/mese** | Break-even facile con ~25–30 abbonamenti *Plus* |

---

## 5. Roadmap Operativa

### Fase 1 — Fondazione Multi-Stanza (Private Beta: 5–10 coppie amiche)
- [ ] Creare progetto **Supabase** dedicato a `CineDuo` + eseguire `supabase/schema.sql`.
- [ ] Abilitare **Supabase Auth** (consigliato: *Anonymous Auth* per ingresso in 5 secondi + upgrade opzionale a *Magic Link email* per salvare l'account).
- [ ] Collegare nuovo progetto **Vercel** con `TMDB_API_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- [ ] Implementare creazione stanza, codice invito + link diretto `/join/:code` condivisibile su WhatsApp.
- [ ] Portare i tab modulari e modali da `cineMatch` adattati a `user_movies` + `room_items` + `room_swipes`.
- [ ] Aggiungere **Error Boundary**, wrapper `localStorage` sicuro e cron `api/keepalive.js`.
- [ ] Aggiungere **importatore JSON `v2`** (personale e di stanza) per importare i dati di Claudio & Eusebia.

### Fase 2 — Lancio Pubblico & Acquisizione (100–1.000 coppie)
- [ ] Filtro **`Solo sulle nostre piattaforme streaming`** (`with_watch_providers`).
- [ ] Localizzazione **IT + EN** (`i18n`) e regione streaming configurabile.
- [ ] Rate limiting sul proxy `api/tmdb.js` (Upstash Redis free) + cache CDN differenziata.
- [ ] Pagine **Privacy Policy / Termini** + pulsante **Elimina account e stanza**.
- [ ] Condivisione esterna card **«È un Match!»** / **«Top del mese»**.
- [ ] Lancio organico su **Reddit** (`r/SideProject`, `r/Letterboxd`, `r/ItalyInformatica`), **TikTok / Reels** e **Product Hunt**.

### Fase 3 — Scala, Store Mobile & Monetizzazione
- [ ] **Capacitor** per **App Store** e **Google Play** + notifiche push native.
- [ ] Importazione CSV da **Letterboxd / IMDb**.
- [ ] **CineDuo Wrapped** annuale.
- [ ] Verifica licenza commerciale TMDB e attivazione piano **CineDuo Plus** per stanza.
