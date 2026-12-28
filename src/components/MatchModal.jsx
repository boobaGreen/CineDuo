import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Heart, RotateCcw, Info, Sparkles, Flame, Bookmark, Check } from 'lucide-react';
import Poster from './Poster.jsx';
import { discoverByMood, getRecommendations } from '../lib/tmdb.js';
import { movieKey } from '../lib/store.js';

const DISCOVER_THEMES = [
  { id: 'forYou', label: '✨ For You' },
  { id: 'trending', label: '🔥 Trending' },
  { id: 'leggero', label: '☀️ Light' },
  { id: 'romantico', label: '💗 Romance' },
  { id: 'thriller', label: '🕵️ Thriller' },
  { id: 'mistero', label: '🔎 Mystery' },
  { id: 'scifi', label: '🚀 Sci-Fi' },
  { id: 'italiano', label: 'IT Italian' },
  { id: 'francese', label: 'FR French' },
  { id: 'asiatico', label: '🌏 Asian' },
];

export default function MatchModal({
  open,
  initialMode = 'tonight',
  myId,
  partnerId,
  myName,
  partnerName,
  watchlist,
  roomItems,
  myMoviesMap,
  partnerMoviesMap,
  swipes,
  providerIds = [],
  onClose,
  onSwipe,
  onUndoSwipe,
  onResetTonight,
  onOpenDetail,
  onAddToWatchlist,
}) {
  const [tab, setTab] = useState(initialMode); // 'tonight' | 'discover' | 'matches'
  const [theme, setTheme] = useState('forYou');
  const [discoverDeck, setDiscoverDeck] = useState([]);
  const [loadingDeck, setLoadingDeck] = useState(false);
  const [history, setHistory] = useState([]);
  const [celebration, setCelebration] = useState(null);
  const [drag, setDrag] = useState({ x: 0, dragging: false });
  const dragStartRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTab(initialMode);
      setHistory([]);
      setCelebration(null);
      setDrag({ x: 0, dragging: false });
    }
  }, [open, initialMode]);

  // Swipe maps
  const mySwipesTonight = useMemo(() => {
    const m = new Map();
    swipes.forEach((s) => {
      if (s.mode === 'tonight' && s.user_id === myId) {
        m.set(movieKey(s.media_type, s.tmdb_id), s);
      }
    });
    return m;
  }, [swipes, myId]);

  const partnerSwipesTonight = useMemo(() => {
    const m = new Map();
    if (!partnerId) return m;
    swipes.forEach((s) => {
      if (s.mode === 'tonight' && s.user_id === partnerId) {
        m.set(movieKey(s.media_type, s.tmdb_id), s);
      }
    });
    return m;
  }, [swipes, partnerId]);

  const mySwipesDiscover = useMemo(() => {
    const m = new Map();
    swipes.forEach((s) => {
      if (s.mode === 'discover' && s.user_id === myId) {
        m.set(movieKey(s.media_type, s.tmdb_id), s);
      }
    });
    return m;
  }, [swipes, myId]);

  const partnerSwipesDiscover = useMemo(() => {
    const m = new Map();
    if (!partnerId) return m;
    swipes.forEach((s) => {
      if (s.mode === 'discover' && s.user_id === partnerId) {
        m.set(movieKey(s.media_type, s.tmdb_id), s);
      }
    });
    return m;
  }, [swipes, partnerId]);

  // Matches lists
  const tonightMatches = useMemo(() => {
    const list = [];
    watchlist.forEach((item) => {
      const k = movieKey(item.media_type, item.tmdb_id);
      if (mySwipesTonight.get(k)?.vote === 'yes' && partnerSwipesTonight.get(k)?.vote === 'yes') {
        list.push(item);
      }
    });
    return list;
  }, [watchlist, mySwipesTonight, partnerSwipesTonight]);

  const discoverMatches = useMemo(() => {
    const list = [];
    mySwipesDiscover.forEach((mine, k) => {
      const other = partnerSwipesDiscover.get(k);
      if (mine.vote === 'yes' && other?.vote === 'yes') {
        list.push({
          tmdb_id: mine.tmdb_id,
          media_type: mine.media_type,
          title: mine.title || other.title,
          year: mine.year || other.year || '',
          poster_path: mine.poster_path || other.poster_path || null,
        });
      }
    });
    return list;
  }, [mySwipesDiscover, partnerSwipesDiscover]);

  const allMatchCount = tonightMatches.length + discoverMatches.length;

  // Tonight deck (deterministic A-Z order so both users see same sequence)
  const tonightDeck = useMemo(() => {
    return [...watchlist]
      .filter((it) => !mySwipesTonight.has(movieKey(it.media_type, it.tmdb_id)))
      .sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  }, [watchlist, mySwipesTonight]);

  // Load Discover deck
  useEffect(() => {
    if (!open || tab !== 'discover') return;
    let cancelled = false;
    setLoadingDeck(true);

    const load = async () => {
      try {
        let items = [];
        if (theme === 'forYou') {
          const combined = roomItems.map((ri) => {
            const k = movieKey(ri.media_type, ri.tmdb_id);
            const mine = myMoviesMap.get(k);
            const other = partnerMoviesMap.get(k);
            return {
              ...ri,
              watched_claudio: Boolean(mine?.watched),
              watched_eusebia: Boolean(other?.watched),
              rating_claudio: mine?.rating || 0,
              rating_eusebia: other?.rating || 0,
            };
          });
          const res = await getRecommendations(combined, { shuffle: false, limit: 24 });
          items = res.items || [];
        } else {
          const res = await discoverByMood(theme, { page: 1, providerIds });
          items = res.items || [];
        }

        if (!cancelled) {
          const filtered = items.filter((it) => {
            const k = movieKey(it.media_type, it.tmdb_id);
            const mine = myMoviesMap.get(k)?.watched;
            const other = partnerMoviesMap.get(k)?.watched;
            return !(mine && other) && !mySwipesDiscover.has(k);
          });
          setDiscoverDeck(filtered);
        }
      } catch {
        if (!cancelled) setDiscoverDeck([]);
      } finally {
        if (!cancelled) setLoadingDeck(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [open, tab, theme, providerIds.join(',')]);

  const activeDeck = tab === 'tonight' ? tonightDeck : discoverDeck;
  const activeDiscoverDeck = useMemo(
    () => discoverDeck.filter((it) => !mySwipesDiscover.has(movieKey(it.media_type, it.tmdb_id))),
    [discoverDeck, mySwipesDiscover]
  );
  const currentDeck = tab === 'tonight' ? tonightDeck : activeDiscoverDeck;
  const topCard = currentDeck[0] || null;

  const commitSwipe = async (vote) => {
    if (!topCard || (tab !== 'tonight' && tab !== 'discover')) return;
    const mode = tab;
    const k = movieKey(topCard.media_type, topCard.tmdb_id);
    const partnerVote =
      mode === 'tonight' ? partnerSwipesTonight.get(k)?.vote : partnerSwipesDiscover.get(k)?.vote;

    setHistory((h) => [{ mode, item: topCard, vote }, ...h.slice(0, 14)]);
    setDrag({ x: 0, dragging: false });
    await onSwipe(mode, topCard, vote);

    if (vote === 'yes' && mode === 'discover' && partnerVote === 'yes') {
      await onAddToWatchlist?.(topCard);
      setCelebration(topCard);
    } else if (vote === 'yes' && mode === 'tonight' && partnerVote === 'yes') {
      setCelebration(topCard);
    }
  };

  const handleUndo = async () => {
    const last = history[0];
    if (!last) return;
    setHistory((h) => h.slice(1));
    await onUndoSwipe(last.mode, last.item);
  };

  // Keyboard arrows inside MatchModal
  useEffect(() => {
    if (!open || celebration) return;
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') commitSwipe('no');
      else if (e.key === 'ArrowRight') commitSwipe('yes');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, celebration, topCard, tab]);

  if (!open) return null;

  const rotation = Math.max(-14, Math.min(14, drag.x / 16));
  const yesOpacity = Math.max(0, Math.min(1, drag.x / 90));
  const noOpacity = Math.max(0, Math.min(1, -drag.x / 90));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#08090d]/95 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Couple Match"
    >
      {/* Header */}
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
          <span>🎈</span>
          <span>Match</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode tabs */}
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-2.5 px-4">
        <div className="inline-flex rounded-2xl border border-white/10 bg-[#141722] p-1">
          {[
            { id: 'tonight', label: 'Tonight?' },
            { id: 'discover', label: 'Discover' },
            { id: 'matches', label: `Matches (${allMatchCount})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer rounded-xl px-4 py-1.5 text-xs font-bold transition sm:text-sm ${
                tab === t.id ? 'bg-amber-400/20 text-amber-300' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <p className="max-w-md text-center text-[11px] text-zinc-400">
          {tab === 'tonight' &&
            `Secret vote on your Watchlist. When both ${myName} and ${partnerName || 'your partner'} say Yes, it’s a Match!`}
          {tab === 'discover' &&
            'Unseen titles tailored for you two. Mutual Yes automatically adds the title to Watchlist.'}
          {tab === 'matches' && 'All titles both of you agreed on.'}
        </p>

        {tab === 'discover' && (
          <div className="flex w-full max-w-xl gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {DISCOVER_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => setTheme(th.id)}
                className={`shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  theme === th.id
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                {th.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main area */}
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-4">
        {tab === 'matches' ? (
          <div className="w-full max-w-xl space-y-5">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Flame className="h-3.5 w-3.5" /> Tonight Matches ({tonightMatches.length})
              </h3>
              {tonightMatches.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 p-5 text-center text-xs text-zinc-500">
                  No matches for tonight yet.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {tonightMatches.map((it) => (
                    <button
                      key={movieKey(it.media_type, it.tmdb_id)}
                      type="button"
                      onClick={() => onOpenDetail(it)}
                      className="flex cursor-pointer items-center gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-2.5 text-left hover:bg-amber-400/15"
                    >
                      <div className="aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-lg">
                        <Poster item={it} compact />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold text-white">
                          {it.title}
                        </div>
                        <div className="text-[11px] text-amber-200/80">🎈 Ready tonight</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" /> Discover Matches ({discoverMatches.length})
              </h3>
              {discoverMatches.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 p-5 text-center text-xs text-zinc-500">
                  No discover matches yet.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {discoverMatches.map((it) => (
                    <button
                      key={movieKey(it.media_type, it.tmdb_id)}
                      type="button"
                      onClick={() => onOpenDetail(it)}
                      className="flex cursor-pointer items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-2.5 text-left hover:bg-emerald-500/15"
                    >
                      <div className="aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-lg">
                        <Poster item={it} compact />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold text-white">
                          {it.title}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-emerald-200/80">
                          <Bookmark className="h-3 w-3" /> Saved in Watchlist
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : loadingDeck ? (
          <div className="text-sm text-zinc-400">Loading deck…</div>
        ) : !topCard ? (
          <div className="max-w-sm rounded-3xl border border-dashed border-white/15 bg-[#141722]/60 p-8 text-center">
            <div className="text-3xl">🎬</div>
            <h3 className="mt-2 font-display text-lg font-bold text-white">All caught up!</h3>
            <p className="mt-1 text-xs text-zinc-400">
              {tab === 'tonight'
                ? 'You voted on every title in your Watchlist.'
                : 'Try another mood or enable more streaming providers in Settings.'}
            </p>
            {tab === 'tonight' && watchlist.length > 0 && (
              <button
                type="button"
                onClick={onResetTonight}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400/20 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/30"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Start new night
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="relative flex w-full max-w-[300px] items-center justify-center sm:max-w-[320px]">
              <div
                onPointerDown={(e) => {
                  if (e.target.closest('button')) return;
                  dragStartRef.current = e.clientX;
                  setDrag({ x: 0, dragging: true });
                }}
                onPointerMove={(e) => {
                  if (!drag.dragging || dragStartRef.current === null) return;
                  setDrag({ x: e.clientX - dragStartRef.current, dragging: true });
                }}
                onPointerUp={() => {
                  if (!drag.dragging) return;
                  const dx = drag.x;
                  dragStartRef.current = null;
                  if (dx > 95) commitSwipe('yes');
                  else if (dx < -95) commitSwipe('no');
                  else setDrag({ x: 0, dragging: false });
                }}
                onPointerCancel={() => {
                  dragStartRef.current = null;
                  setDrag({ x: 0, dragging: false });
                }}
                style={{
                  transform: `translateX(${drag.x}px) rotate(${rotation}deg)`,
                  transition: drag.dragging ? 'none' : 'transform 0.22s ease-out',
                }}
                className="relative aspect-[2/3] w-full touch-none select-none overflow-hidden rounded-3xl border border-white/15 bg-[#141722] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
              >
                <Poster item={topCard} />

                {/* Info button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDetail(topCard);
                  }}
                  aria-label="Details"
                  className="absolute right-3 top-3 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur hover:bg-black/85"
                >
                  <Info className="h-4 w-4" />
                </button>

                {/* Drag stamps */}
                <div
                  style={{ opacity: yesOpacity }}
                  className="pointer-events-none absolute left-4 top-6 -rotate-12 rounded-xl border-2 border-emerald-400 bg-emerald-500/25 px-3 py-1 font-display text-lg font-extrabold text-emerald-200"
                >
                  YES
                </div>
                <div
                  style={{ opacity: noOpacity }}
                  className="pointer-events-none absolute right-4 top-6 rotate-12 rounded-xl border-2 border-red-400 bg-red-500/25 px-3 py-1 font-display text-lg font-extrabold text-red-200"
                >
                  NO
                </div>

                {/* Bottom info */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-4 pt-12">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                    <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-zinc-100">
                      {topCard.media_type === 'tv' ? 'TV' : 'Movie'}
                    </span>
                    {topCard.year && <span className="text-zinc-300">{topCard.year}</span>}
                    {topCard.vote_average > 0 && (
                      <span className="text-amber-300">★ {topCard.vote_average}</span>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-bold leading-tight text-white">
                    {topCard.title}
                  </h3>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-5 flex items-center gap-4">
              <button
                type="button"
                onClick={() => commitSwipe('no')}
                aria-label="Pass"
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-red-400/40 bg-red-500/15 text-red-300 transition hover:scale-105 hover:bg-red-500/25 active:scale-95"
              >
                <X className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                aria-label="Undo"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-300 transition hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => commitSwipe('yes')}
                aria-label="Like"
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-emerald-400/45 bg-emerald-500/20 text-emerald-300 transition hover:scale-105 hover:bg-emerald-500/30 active:scale-95"
              >
                <Heart className="h-6 w-6" />
              </button>
            </div>

            <div className="mt-2.5 text-[11px] text-zinc-500">
              {currentDeck.length} left · Use ← / → keys
            </div>
          </>
        )}
      </div>

      {/* Match celebration overlay */}
      {celebration && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
          onClick={() => setCelebration(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in-up w-full max-w-sm rounded-3xl border border-amber-400/45 bg-[#141722] p-7 text-center shadow-[0_24px_80px_rgba(245,184,65,0.25)]"
          >
            <div className="text-5xl">🎈</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-amber-300">
              It’s a Match!
            </h2>
            <p className="mt-1 text-sm text-zinc-300">
              Both you and {partnerName || 'your partner'} picked{' '}
              <strong className="text-white">{celebration.title}</strong>!
            </p>
            <div className="mx-auto my-4 aspect-[2/3] w-36 overflow-hidden rounded-2xl border border-amber-400/40">
              <Poster item={celebration} />
            </div>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const it = celebration;
                  setCelebration(null);
                  onOpenDetail(it);
                }}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-bold text-white"
              >
                Details
              </button>
              <button
                type="button"
                onClick={() => setCelebration(null)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
              >
                <Check className="h-3.5 w-3.5" /> Keep going
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
