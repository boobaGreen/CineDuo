# CineDuo

La sala cinema privata per due — versione **pubblica multi-stanza** (repo separato rispetto alla versione privata `MySide/cineMatch`).

## Stato attuale (App completa pronta per il Go-Live!)
- **Multi-stanza & Auth Anonymous:** creazione stanza, ingresso con **codice invito** (e supporto link diretto **`/join/:code`**), **RLS vera (`auth.uid()`)** su tutte le tabelle in [supabase/schema.sql](supabase/schema.sql).
- **Archivio personale portabile:** separazione `user_movies` (globale per utente: visti, voti, note e commenti personali) vs `room_items` / `room_swipes` (di stanza: watchlist, note e ricordi condivisi).
- **Match di coppia (`MatchModal`):** modalità `Tonight?` (watchlist condivisa in ordine deterministico A–Z), `Discover` (deck `For You` personalizzato o per mood/piattaforme streaming) e `Matches (N)`, con swipe drag/tasti `← / →`, Undo, scheda dettagli in overlay e celebrazione `🎈 Match!`.
- **Scheda dettagli (`DetailModal`):** poster 2/3, crediti completi (regista/creator, musiche, cast cliccabile → ricerca in Esplora), piattaforme streaming per la regione selezionata, trailer YouTube (lingua locale → fallback EN), doppio stato/voto e note personali vs di stanza separate.
- **Ruota casuale (`PickerModal`):** estrazione rapida dalla Watchlist (Tutti / Film / Serie).
- **Home & Consigliati:** rail *Pronti per stasera* con priorità ai Match e rail *Consigliati per voi due* bilanciato con fix di idratazione (`recsHydratedRef`).
- **Esplora & Abbonamenti streaming:** ricerca unificata (film, serie, registi, attori con fallback `en-US`), 15 mood rapidi, paginazione `Load more` e filtro persistente per piattaforme (`Netflix`, `Prime Video`, `Disney+`, `Apple TV+`, `Paramount+`, `Max`, `MUBI`).
- **i18n 6 lingue:** `en-US`, `it-IT`, `es-ES`, `fr-FR`, `de-DE` + `pt-BR` con selettore lingua & regione streaming (`US`, `IT`, `GB`, `ES`, `FR`, `DE`, `BR`, `IN`).
- **Export / Import `v2` JSON:** esportazione separata *I miei dati* (`cineduo-personale-*.json`) e *Backup stanza* (`cineduo-stanza-*.json`) + importazione `v2` compatibile con la versione privata.
- **Privacy & Robustezza:** modale *Privacy Policy & Terms*, chiusura modali con `Esc`, `ErrorBoundary`, wrapper `localStorage` sicuro (`safeStorage.js`), proxy `api/tmdb.js`, cron giornaliero `api/keepalive.js`, attribuzione TMDB obbligatoria.
- **Demo locale immediata:** funziona anche senza configurare Supabase grazie al fallback locale automatico.

## Avvio rapido
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Go-Live (Supabase + Vercel)
1. **Nuovo progetto Supabase:** abilita **Anonymous Sign-Ins** (*Authentication → Providers*) ed esegui [supabase/schema.sql](supabase/schema.sql) in *SQL Editor*.
2. **Nuovo progetto Vercel:** collega questo repository e aggiungi le variabili:
   - `TMDB_API_KEY` (`Secret`)
   - `VITE_SUPABASE_URL` (`Config`, senza `/rest/v1/`)
   - `VITE_SUPABASE_ANON_KEY` (`Config`, `Publishable key` `sb_publishable_...`)
3. Vedi anche [ROADMAP.md](ROADMAP.md) per analisi competitor, costi, monetizzazione e scenari di crescita.

## Versionamento & Changelog
- La versione mostrata nel frontend (header/footer landing, footer app e Impostazioni) è letta automaticamente da `package.json` tramite `__APP_VERSION__` in `vite.config.js`.
- Cronologia delle modifiche: [CHANGELOG.md](CHANGELOG.md).

> *This product uses the TMDB API but is not endorsed or certified by TMDB.*
