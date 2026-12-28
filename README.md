# CineDuo

La sala cinema privata per due — versione **pubblica multi-stanza** (repo separato rispetto alla versione privata in `MySide/cineMatch`).

## Architettura
- **Frontend:** React + Vite + Tailwind CSS v4 + PWA
- **Catalogo & Streaming:** TMDB API via proxy serverless Vercel (`api/tmdb.js`)
- **Database & Realtime:** Supabase PostgreSQL multi-tenant con **Row Level Security (RLS)** vera (`supabase/schema.sql`)
  - `rooms` + `room_members` (stanze private con codice invito)
  - `user_movies` (**globale per utente**: `watched`, `rating`, `personal_note`, `personal_comment` — segue l'utente anche se cambia stanza o partecipa a più coppie!)
  - `room_items` (stato condiviso della stanza: `watchlist`, `shared_note`, `shared_comment`)
  - `room_swipes` (Match serale e Scopri nuovi)

## Sviluppo locale
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Prossimi passi (Fase 1)
1. Creare il **nuovo progetto Supabase pubblico**, abilitare Anonymous Auth (o Magic Link) ed eseguire `supabase/schema.sql`.
2. Collegare il repo a un **nuovo progetto Vercel** con `TMDB_API_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. Portare dentro i tab modulari da `cineMatch` (`HomeTab`, `ExploreTab`, `WatchlistTab`, `DiaryTab`, `MatchModal`, `DetailModal`) collegandoli a `user_movies` + `room_items` + import JSON `v2`.

> *This product uses the TMDB API but is not endorsed or certified by TMDB.*
