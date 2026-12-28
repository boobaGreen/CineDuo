# CineDuo

La sala cinema privata per due — versione **pubblica multi-stanza** (repo separato rispetto alla versione privata `MySide/cineMatch`).

## Stato attuale (Fase 1 pronta!)
- **Multi-stanza & Auth Anonymous:** creazione stanza, ingresso con **codice invito** (e supporto link diretto **`/join/:code`**), **RLS vera (`auth.uid()`)** su tutte le tabelle in [supabase/schema.sql](supabase/schema.sql).
- **Archivio personale portabile:** separazione `user_movies` (globale per utente) vs `room_items` / `room_swipes` (di stanza).
- **i18n 6 lingue:** `en-US`, `it-IT`, `es-ES`, `fr-FR`, `de-DE` + `pt-BR` con selettore lingua & regione streaming (`US`, `IT`, `GB`, `ES`, `FR`, `DE`, `BR`, `IN`) e fallback `→ en-US`.
- **Importazione `v2` JSON:** compatibile sia con `cineduo-personale-*.json` sia con `cineduo-stanza-*.json` esportati dalla versione privata.
- **Robustezza:** `ErrorBoundary`, wrapper `localStorage` sicuro (`safeStorage.js`), proxy `api/tmdb.js`, cron giornaliero `api/keepalive.js`, attribuzione TMDB obbligatoria.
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

> *This product uses the TMDB API but is not endorsed or certified by TMDB.*
