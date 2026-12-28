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
- **🟡 Priorità media — Import CSV da Letterboxd / IMDb + import JSON `v2` da CineMatch privato.**
- **🟡 Priorità media — Privacy Policy, Termini & pulsante «Elimina account e stanza»** (obbligatorio per GDPR e store mobile).
- **🟢 Priorità bassa — Condivisione Card «Match» / «Top del mese» (9:16)**, **Web Push**, **CineDuo Wrapped annuale**.

### Piano Lingue & Regioni Streaming
Lancio diretto con **5 lingue principali (+1 opzionale)** e **fallback automatico `→ en-US`** per trame/trailer mancanti:
| Priorità | Lingua | Codice TMDB | Note mercato |
|---|---|---|---|
| **Subito** | **Inglese** | `en-US` | Mercato globale + copertura TMDB quasi 100% (include utenti India con regione `IN`) |
| **Subito** | **Spagnolo** | `es-ES` | Spagna + America Latina (500M+ parlanti), ottimo archivio TMDB |
| **Subito** | **Francese** | `fr-FR` | Francia, Belgio, Svizzera, Canada; forte pubblico cinefilo d'autore |
| **Subito** | **Italiano** | `it-IT` | Già pronto, mercato di lancio naturale |
| **Subito** | **Tedesco** | `de-DE` | Alta copertura TMDB e alta propensione a pagare per *Plus* |
| **Bonus** | **Portoghese BR** | `pt-BR` | Grande adozione su app social e streaming |

*(Esclusi Cina, Russia e mercati CJK/RTL per motivi di blocchi di rete, pagamenti o elevato effort iniziale rispetto al ritorno.)*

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

## 5. Scenari Realistici: Utenti, Tempi & Guadagni

> **Parametri usati (benchmark reali app consumer freemium di nicchia):**
> - **Prezzo *CineDuo Plus*:** €2,49/mese oppure €19,99/anno **per stanza** (~€1,90/mese medio effettivo dopo sconto annuale).
> - **Conversione Free → Plus:** **2%–4%** delle coppie attive mensili (tipica per app di utilità/lifestyle senza ads).
> - **Nota importante:** i ricavi netti vanno al netto di commissioni pagamento (Stripe ~2–3% o store Apple/Google 15% Small Business) e dell'**eventuale licenza commerciale TMDB**.

| Scenario | Orizzonte | Canali principali | Coppie attive/mese | Paganti *Plus* (2%–4%) | Ricavi lordi / mese (MRR) | Costi infra / mese | Margine lordo indicativo |
|---|---|---|---|---|---|---|---|
| **Conservativo** *(solo IT, part-time)* | **6–12 mesi** | Amici, passaparola, Reddit IT | 200–500 | 5–15 | **€10–30** | ~€1–25 | Break-even / piccola birra |
| **Realistico** *(IT + EN, organico)* | **12–18 mesi** | Reels/TikTok, Reddit (`r/SideProject`, `r/Letterboxd`), Product Hunt | 2.000–5.000 | 60–180 | **€115–340** | ~€45–75 | **€70–265/mese** *(~€850–3.100/anno)* |
| **Ambizioso** *(Store iOS/Android + virale)* | **18–36 mesi** | ASO App Store/Play Store, Reels virali, creator cinema | 15.000–40.000 | 450–1.400 | **€850–2.650** | ~€120–300 | **€700–2.300/mese** *(~€8.400–27.000/anno)* |

### Cosa fa davvero la differenza tra i 3 scenari
1. **Lingua inglese sin dalla Fase 2:** restare solo in italiano riduce il mercato potenziale di ~10x.
2. **Retention del venerdì sera (notifiche + *Match*):** le coppie tornano solo se l'app risolve *davvero* la scelta in 2 minuti (qui il filtro **«Solo sulle nostre piattaforme streaming»** è la chiave).
3. **Marketing organico autentico:** video da 15 secondi ultra-relatabili (*"Noi ogni venerdì alle 21:30..."*) hanno costi €0 e funzionano molto meglio delle ads a pagamento in questa nicchia.
4. **Riferimento ai competitor:** anche app indipendenti semplici (come *Matched*, *CineSwipe* o tool di nicchia su *r/Letterboxd*) raramente diventano unicorni da milioni, ma **possono diventare ottimi side project profittevoli** (€500–2.500/mese ricorrenti) o ottime referenze di portfolio!

---

## 6. Roadmap Operativa

> **Legenda sincronizzazione con `cineMatch` (alpha privata Claudio & Eusebia):**
> - **`[Pubblica + Alpha]`** → utile anche per la vostra app privata (`cineMatch`).
> - **`[Solo Pubblica]`** → specifica del servizio pubblico multi-stanza (non serve in `cineMatch`).

### Fase 1 — Fondazione Multi-Stanza (Private Beta: 5–10 coppie amiche) — **COMPLETATA!**
- [x] Creare progetto **Supabase** dedicato a `CineDuo` + eseguire `supabase/schema.sql` (`[Solo Pubblica]`).
- [x] Abilitare **Supabase Anonymous Auth** + RPC sicura `join_room_by_code` (`[Solo Pubblica]`).
- [x] Collegare nuovo progetto **Vercel** (`cineduo-sigma.vercel.app`) con `TMDB_API_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (`[Solo Pubblica]`).
- [x] Creazione stanza, codice invito + link diretto `/join/:code` condivisibile su WhatsApp (`[Solo Pubblica]`).
- [x] **RoomSwitcher** per stanze multiple (es. *Compagna* + *Figlia*) (`[Solo Pubblica]`).
- [x] Portare `DetailModal`, `MatchModal`, `PickerModal`, Home Consigliati, Esplora, Watchlist, Diario (`[Pubblica + Alpha]` — allineati!).
- [x] **Error Boundary**, wrapper `localStorage` sicuro (`safeStorage.js`) e cron `api/keepalive.js` (`[Pubblica + Alpha]`).
- [x] **Export/Import JSON `v2`** (personale e stanza) + guida `MIGRATION.md` (`[Pubblica + Alpha]`).
- [x] Pallino **Online in tempo reale** (Presence) + header pulito senza `Cloud live` (`[Pubblica + Alpha]` — fatto su entrambe!).

### Fase 2 — Lancio Pubblico & Acquisizione (100–1.000 coppie)
- [x] Filtro **`Solo sulle nostre piattaforme streaming`** (`with_watch_providers`) con regione selezionabile (`IT`, `US`, `GB`, `ES`, `FR`, `DE`, `BR`, `IN`) (`[Pubblica + Alpha]` — *candidato da valutare su `cineMatch`*).
- [x] Localizzazione **5 lingue** (`en-US`, `es-ES`, `fr-FR`, `it-IT`, `de-DE`) + opzionale `pt-BR` con fallback `→ en-US` (`[Solo Pubblica]`).
- [x] Modale **Privacy Policy / Termini** (`[Solo Pubblica]`).
- [ ] **Pulsante «Elimina account e stanza»** lato server (GDPR/store) (`[Solo Pubblica]`).
- [ ] **Login opzionale Email Magic Link / Google** per recuperare stanze e archivio cambiando telefono (`[Solo Pubblica]`).
- [ ] **Captcha** su Supabase Anonymous Auth contro abusi/bot (`[Solo Pubblica]`).
- [ ] **Rate limiting** sul proxy `api/tmdb.js` (Upstash Redis free) + cache CDN (`[Solo Pubblica]`).
- [ ] **Importazione CSV da Letterboxd / IMDb** (`[Pubblica + Alpha]` — *utile anche a voi!*).
- [ ] **Condivisione esterna card «È un Match!» / «Top del mese»** (`[Pubblica + Alpha]` — *opzionale carina anche in alpha*).
- [ ] Lancio organico su **Reddit**, **TikTok / Reels** e **Product Hunt** (`[Solo Pubblica]`).

### Fase 3 — Scala, Store Mobile & Monetizzazione
- [ ] **Capacitor** per **App Store** e **Google Play** + notifiche push native (`[Solo Pubblica]`).
- [ ] **CineDuo Wrapped** annuale (`[Pubblica + Alpha]` — *carinissimo anche per voi a fine anno!*).
- [ ] Verifica licenza commerciale TMDB e attivazione piano **CineDuo Plus** per stanza (`[Solo Pubblica]`).
