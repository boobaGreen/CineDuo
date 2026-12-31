# Changelog — CineDuo (pubblica)

All notable changes to the public multi-room version (`MySide/CineDuo`) are documented here.
The version displayed in the frontend is read automatically from `package.json`.

## [0.1.0] - 2026-12-31

### Added
- **Frontend version display:** version badge (`v0.1.0`) shown in the landing header, landing footer, app footer, and Settings modal, injected automatically from `package.json` via Vite (`__APP_VERSION__`).
- **Streamlined 3-tab navigation** (*Tonight*, *Explore*, *Diary*): Watchlist merged into *Tonight*.
- **Dedicated Recommended page** (Option C) accessible from *Home*.
- **Instant local search bar** in the *Diary* tab.
- **Multi-room `RoomSwitcher`** (popover/bottom-sheet) and in-session create/join room modal.
- **Real-time partner presence dot**, online badge, and join toast in header.
- **Marketing landing page redesign** with live TMDB poster preview mockup, feature showcase grid, 3-step flow, and closing CTA.
- **Documentation:** `MIGRATION.md` (private `cineMatch` → public `CineDuo`) and updated `ROADMAP.md` (Phase 1 complete).

### Improved
- **Explore:** synced search bar, decade/sort filters (including **A–Z**), and *Action / Crime / Fantasy* moods.
- **Mobile UI:** multi-line note previews in Watchlist cards, wrapped long titles in Watchlist and Diary cards, non-overflowing `StarRating` on narrow screens, and 2×2 Diary filter grid.
- **Header:** hid *Cloud live* label unless a sync error occurs; replaced `overflow-x-hidden` with `overflow-x-clip` so the sticky header stays pinned; swapped Invite CTA for member badge once couple is joined.
