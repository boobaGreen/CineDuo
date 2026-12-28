import React, { useEffect, useMemo, useState } from 'react';
import {
  Film,
  Heart,
  Users,
  Sparkles,
  ArrowRight,
  KeyRound,
  Copy,
  Check,
  Settings,
  LogOut,
  Search,
  Bookmark,
  BookOpen,
  Upload,
  X,
  Eye,
  Share2,
} from 'lucide-react';
import {
  LANGUAGES,
  REGIONS,
  detectInitialLang,
  detectInitialRegion,
  getTmdbLang,
  saveLang,
  saveRegion,
  t,
} from './lib/i18n.js';
import { configureTmdb, searchMulti, getTrending } from './lib/tmdb.js';
import {
  createRoom,
  joinRoomByCode,
  loadLocalSession,
  saveLocalSession,
  subscribeRoomData,
  upsertRoomItem,
  upsertUserMovie,
  importV2Json,
  movieKey,
} from './lib/store.js';
import Poster from './components/Poster.jsx';
import StarRating from './components/StarRating.jsx';

export default function App() {
  const [lang, setLang] = useState(() => detectInitialLang());
  const [region, setRegion] = useState(() => detectInitialRegion(detectInitialLang()));

  const [session, setSession] = useState(() => loadLocalSession());
  const [view, setView] = useState('landing'); // 'landing' | 'create' | 'join'
  const [roomName, setRoomName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');

  // Dati stanza
  const [syncStatus, setSyncStatus] = useState({ mode: 'local', label: 'Demo locale' });
  const [roomItems, setRoomItems] = useState([]);
  const [userMovies, setUserMovies] = useState([]);
  const [members, setMembers] = useState([]);

  // Navigazione workspace
  const [activeTab, setActiveTab] = useState('home');
  const [query, setQuery] = useState('');
  const [exploreItems, setExploreItems] = useState([]);
  const [loadingExplore, setLoadingExplore] = useState(false);

  // Modali
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  // Sincronizza lingua/regione col client TMDB
  useEffect(() => {
    saveLang(lang);
    saveRegion(region);
    configureTmdb({ language: getTmdbLang(lang), region });
  }, [lang, region]);

  // Intercetta link diretto `/join/:code`
  useEffect(() => {
    const m = window.location.pathname.match(/^\/join\/([A-Za-z0-9]+)/);
    if (m && !session) {
      setInviteCode(m[1].toUpperCase());
      setView('join');
    }
  }, [session]);

  // Sottoscrive ai dati della stanza attiva
  useEffect(() => {
    if (!session?.room?.id) return;
    return subscribeRoomData(
      session.room.id,
      (data) => {
        setRoomItems(data.roomItems || []);
        setUserMovies(data.userMovies || []);
        if (data.members?.length) setMembers(data.members);
        else setMembers(session.members || []);
      },
      setSyncStatus
    );
  }, [session?.room?.id]);

  // Ricerca / tendenze
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingExplore(true);
      try {
        const res = query.trim() ? await searchMulti(query, 1) : await getTrending(1);
        if (!cancelled) setExploreItems(res.items || []);
      } catch {
        if (!cancelled) setExploreItems([]);
      } finally {
        if (!cancelled) setLoadingExplore(false);
      }
    }, query ? 300 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [session, query, lang, region]);

  // Mappe rapide per incrociare stato personale + stanza
  const myMoviesMap = useMemo(() => {
    const map = new Map();
    const myId = session?.user?.id;
    userMovies.forEach((um) => {
      if (um.user_id === myId) map.set(movieKey(um.media_type, um.tmdb_id), um);
    });
    return map;
  }, [userMovies, session?.user?.id]);

  const partner = useMemo(
    () => members.find((m) => m.user_id !== session?.user?.id) || null,
    [members, session?.user?.id]
  );

  const partnerMoviesMap = useMemo(() => {
    const map = new Map();
    if (!partner) return map;
    userMovies.forEach((um) => {
      if (um.user_id === partner.user_id) map.set(movieKey(um.media_type, um.tmdb_id), um);
    });
    return map;
  }, [userMovies, partner]);

  const roomItemsMap = useMemo(() => {
    const map = new Map();
    roomItems.forEach((ri) => map.set(movieKey(ri.media_type, ri.tmdb_id), ri));
    return map;
  }, [roomItems]);

  const watchlistItems = useMemo(
    () => roomItems.filter((ri) => ri.watchlist).sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0)),
    [roomItems]
  );

  const stats = useMemo(() => {
    let both = 0;
    let one = 0;
    myMoviesMap.forEach((mine, k) => {
      const other = partnerMoviesMap.get(k);
      if (mine.watched && other?.watched) both += 1;
      else if (mine.watched || other?.watched) one += 1;
    });
    partnerMoviesMap.forEach((other, k) => {
      if (!myMoviesMap.has(k) && other.watched) one += 1;
    });
    return { watchlist: watchlistItems.length, both, one };
  }, [myMoviesMap, partnerMoviesMap, watchlistItems.length]);

  // Azioni stanza
  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setError('');
    setAuthLoading(true);
    try {
      const s = await createRoom({ roomName: roomName.trim(), displayName: displayName.trim() });
      setSession(s);
      setMembers(s.members || []);
    } catch (err) {
      setError(err.message || 'Impossibile creare la stanza.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setError('');
    setAuthLoading(true);
    try {
      const s = await joinRoomByCode({ inviteCode, displayName: displayName.trim() });
      setSession(s);
      setMembers(s.members || []);
      window.history.replaceState({}, '', '/');
    } catch (err) {
      setError(err.message || 'Codice invito non valido.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLeaveRoom = () => {
    saveLocalSession(null);
    setSession(null);
    setView('landing');
    setSettingsOpen(false);
  };

  const toggleWatchlist = async (media) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const cur = roomItemsMap.get(k);
    const next = await upsertRoomItem(session.room.id, session.user.id, media, {
      ...cur,
      watchlist: !cur?.watchlist,
    });
    setRoomItems((prev) => [next, ...prev.filter((x) => x.id !== next.id)]);
  };

  const toggleMyWatched = async (media) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const cur = myMoviesMap.get(k);
    const next = await upsertUserMovie(session.user.id, media, {
      ...cur,
      watched: !cur?.watched,
    });
    setUserMovies((prev) => [
      next,
      ...prev.filter((x) => !(x.user_id === session.user.id && x.media_type === next.media_type && Number(x.tmdb_id) === next.tmdb_id)),
    ]);
  };

  const handleRate = async (media, rating) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const cur = myMoviesMap.get(k);
    const next = await upsertUserMovie(session.user.id, media, {
      ...cur,
      watched: true,
      rating,
    });
    setUserMovies((prev) => [
      next,
      ...prev.filter((x) => !(x.user_id === session.user.id && x.media_type === next.media_type && Number(x.tmdb_id) === next.tmdb_id)),
    ]);
  };

  const handleImportV2 = (file) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const n = await importV2Json(session, parsed);
        showToast(`Importati ${n} titoli dal backup v2!`);
        setSettingsOpen(false);
      } catch (err) {
        showToast(`Errore import: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  const inviteUrl = session ? `${window.location.origin}/join/${session.room.invite_code}` : '';

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      showToast(t(lang, 'copied'));
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(inviteUrl);
    }
  };

  // --- LANDING / CREATE / JOIN ---
  if (!session) {
    return (
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0b0c10]">
        <div className="pointer-events-none fixed -right-32 -top-40 h-[440px] w-[440px] rounded-full bg-amber-400/20 blur-[130px]" />
        <div className="pointer-events-none fixed -bottom-44 -left-36 h-[480px] w-[480px] rounded-full bg-sky-600/20 blur-[130px]" />

        <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
          <button
            type="button"
            onClick={() => {
              setView('landing');
              setError('');
            }}
            className="flex cursor-pointer items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-zinc-950 shadow-lg shadow-amber-500/25">
              <Film className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              CineDuo
            </span>
          </button>

          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label={t(lang, 'language')}
            className="cursor-pointer rounded-xl border border-white/10 bg-[#141722] px-2.5 py-1.5 text-xs font-semibold text-zinc-200 outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.flag} {l.label}
              </option>
            ))}
          </select>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-8">
          {view === 'landing' && (
            <div className="animate-fade-in-up grid w-full gap-10 md:grid-cols-[1.2fr_1fr] md:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Heart className="h-3 w-3 fill-amber-300" /> {t(lang, 'heroBadge')}
                </span>
                <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
                  {t(lang, 'heroTitle')}{' '}
                  <span className="text-amber-300">{t(lang, 'heroTitleAccent')}</span>.
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">
                  {t(lang, 'heroDesc')}
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setView('create');
                      setError('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-105 active:scale-95"
                  >
                    <span>{t(lang, 'createRoom')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView('join');
                      setError('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/[0.12]"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>{t(lang, 'haveInvite')}</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-3">
                {[
                  { icon: Sparkles, title: t(lang, 'feat1Title'), desc: t(lang, 'feat1Desc') },
                  { icon: Heart, title: t(lang, 'feat2Title'), desc: t(lang, 'feat2Desc') },
                  { icon: Users, title: t(lang, 'feat3Title'), desc: t(lang, 'feat3Desc') },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={f.title}
                      className="flex gap-3.5 rounded-2xl border border-white/[0.08] bg-[#141722]/90 p-4"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="font-display text-sm font-bold text-white">{f.title}</h2>
                        <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(view === 'create' || view === 'join') && (
            <div className="animate-fade-in-up mx-auto w-full max-w-md rounded-3xl border border-white/10 bg-[#141722]/95 p-7 shadow-2xl">
              <h2 className="font-display text-2xl font-bold text-white">
                {view === 'create' ? t(lang, 'createRoom') : t(lang, 'haveInvite')}
              </h2>
              <form
                onSubmit={view === 'create' ? handleCreateRoom : handleJoinRoom}
                className="mt-5 space-y-4"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    {t(lang, 'yourName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex"
                    className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/60"
                  />
                </div>

                {view === 'create' ? (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      {t(lang, 'roomName')}
                    </label>
                    <input
                      type="text"
                      required
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      placeholder="Alex & Sam"
                      className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/60"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      {t(lang, 'inviteCode')}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={8}
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="7K4P9M"
                      className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 font-mono text-sm uppercase tracking-widest text-white outline-none focus:border-amber-400/60"
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                    {error}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setView('landing');
                      setError('');
                    }}
                    className="cursor-pointer rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/[0.06]"
                  >
                    {t(lang, 'back')}
                  </button>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="flex-1 cursor-pointer rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 disabled:opacity-50"
                  >
                    {authLoading
                      ? '...'
                      : view === 'create'
                      ? t(lang, 'createRoom')
                      : t(lang, 'enterRoom')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>

        <footer className="relative z-10 mx-auto w-full max-w-5xl px-5 py-6 text-center text-[11px] text-zinc-500">
          CineDuo · {t(lang, 'tmdbAttribution')}
        </footer>
      </div>
    );
  }

  // --- ACTIVE ROOM WORKSPACE ---
  const navItems = [
    { id: 'home', label: t(lang, 'tabHome'), icon: Sparkles },
    { id: 'explore', label: t(lang, 'tabExplore'), icon: Search },
    { id: 'watchlist', label: t(lang, 'tabWatchlist'), icon: Bookmark, count: stats.watchlist },
    { id: 'diary', label: t(lang, 'tabDiary'), icon: BookOpen },
  ];

  const getBadge = (media) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const mine = myMoviesMap.get(k)?.watched;
    const other = partnerMoviesMap.get(k)?.watched;
    if (mine && other) return { text: t(lang, 'seenByBoth'), cls: 'bg-emerald-500/90 text-emerald-50 border-emerald-300/40' };
    if (mine) return { text: `${t(lang, 'seenBy')} ${session.user.display_name}`, cls: 'bg-sky-600/90 text-sky-50 border-sky-300/40' };
    if (other) return { text: `${t(lang, 'seenBy')} ${partner?.display_name || 'Partner'}`, cls: 'bg-orange-500/90 text-orange-50 border-orange-300/40' };
    return { text: t(lang, 'newForBoth'), cls: 'bg-zinc-900/80 text-zinc-200 border-white/15' };
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-24 md:pb-12">
      <div className="pointer-events-none fixed -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-amber-400/20 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-44 -left-36 h-[460px] w-[460px] rounded-full bg-sky-600/20 blur-[120px]" />

      {/* Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-[#0b0c10]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-zinc-950">
              <Film className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <div className="font-display text-base font-bold text-white">{session.room.name}</div>
              <div className="text-[11px] text-zinc-400">
                CineDuo · {session.user.display_name}
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-1 md:flex">
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  activeTab === nav.id ? 'bg-[#1e2230] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>{nav.label}</span>
                {typeof nav.count === 'number' && nav.count > 0 && (
                  <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                    {nav.count}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/20"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t(lang, 'invite')}</span>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t(lang, 'settings')}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-6 md:px-6">
        {activeTab === 'home' && (
          <div className="space-y-8">
            <section className="grid gap-6 rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#171a26] to-[#0f1119] p-6 md:grid-cols-[1.5fr_1fr] md:items-center md:p-8">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-white">
                  {session.user.display_name}, {t(lang, 'tagline')}
                </h1>
                <p className="mt-2 text-xs text-zinc-400">
                  {syncStatus.label} · {t(lang, 'inviteCode')}:{' '}
                  <strong className="font-mono text-amber-300">{session.room.invite_code}</strong>
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: t(lang, 'statWatchlist'), val: stats.watchlist, tone: 'text-amber-300' },
                  { label: t(lang, 'statBoth'), val: stats.both, tone: 'text-emerald-300' },
                  { label: t(lang, 'statOne'), val: stats.one, tone: 'text-sky-300' },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 text-center">
                    <div className={`font-display text-2xl font-bold ${s.tone}`}>{s.val}</div>
                    <div className="mt-0.5 text-[10px] text-zinc-400">{s.label}</div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-display text-xl font-bold text-white">{t(lang, 'readyTonight')}</h2>
              {watchlistItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-zinc-400">
                  🌱 {t(lang, 'statWatchlist')}: 0 — {t(lang, 'tabExplore')}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
                  {watchlistItems.slice(0, 10).map((it) => {
                    const badge = getBadge(it);
                    return (
                      <article key={it.id} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722]">
                        <div className="relative aspect-[2/3]">
                          <Poster item={it} />
                          <span className={`absolute bottom-2 left-2 rounded-full border px-2 py-0.5 text-[10px] font-bold backdrop-blur ${badge.cls}`}>
                            {badge.text}
                          </span>
                        </div>
                        <div className="p-2.5 text-sm font-semibold text-white truncate">{it.title}</div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'explore' && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full rounded-2xl border border-white/15 bg-[#141722] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-amber-400/50"
              />
            </div>

            {loadingExplore ? (
              <div className="py-10 text-center text-sm text-zinc-400">…</div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {exploreItems.map((it) => {
                  const k = movieKey(it.media_type, it.tmdb_id);
                  const mine = myMoviesMap.get(k)?.watched;
                  const wl = roomItemsMap.get(k)?.watchlist;
                  const badge = getBadge(it);
                  return (
                    <article key={k} className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722]">
                      <div className="relative aspect-[2/3]">
                        <Poster item={it} />
                        <span className={`absolute bottom-2 left-2 rounded-full border px-2 py-0.5 text-[10px] font-bold backdrop-blur ${badge.cls}`}>
                          {badge.text}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-2.5">
                        <div className="line-clamp-2 min-h-[2.4rem] font-display text-sm font-semibold text-white">
                          {it.title}
                        </div>
                        <div className="mt-auto flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleMyWatched(it)}
                            className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold ${
                              mine ? 'border-sky-400/40 bg-sky-500/15 text-sky-300' : 'border-white/10 bg-white/[0.04] text-zinc-300'
                            }`}
                          >
                            <Eye className="h-3 w-3" /> {mine ? '✓' : 'Io'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWatchlist(it)}
                            className={`flex cursor-pointer items-center justify-center rounded-lg border px-2.5 py-1.5 ${
                              wl ? 'border-amber-400/50 bg-amber-400/15 text-amber-300' : 'border-white/10 bg-white/[0.04] text-zinc-300'
                            }`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${wl ? 'fill-amber-300' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'watchlist' && (
          <div className="grid gap-3 md:grid-cols-2">
            {watchlistItems.map((it) => (
              <div key={it.id} className="flex gap-3 rounded-2xl border border-white/[0.08] bg-[#141722] p-3">
                <div className="aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-xl">
                  <Poster item={it} compact />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display font-bold text-white">{it.title}</div>
                  <div className="mt-0.5 text-xs text-zinc-400">{it.year}</div>
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(it)}
                    className="mt-3 cursor-pointer rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'diary' && (
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from(myMoviesMap.values())
              .filter((m) => m.watched)
              .map((um) => {
                const ri = roomItemsMap.get(movieKey(um.media_type, um.tmdb_id));
                const title = ri?.title || `#${um.tmdb_id}`;
                return (
                  <div key={`${um.media_type}_${um.tmdb_id}`} className="rounded-2xl border border-white/[0.08] bg-[#141722] p-4 space-y-2">
                    <div className="font-display font-bold text-white">{title}</div>
                    <StarRating
                      label={session.user.display_name}
                      value={um.rating || 0}
                      onChange={(val) => handleRate({ tmdb_id: um.tmdb_id, media_type: um.media_type, title }, val)}
                    />
                  </div>
                );
              })}
          </div>
        )}
      </main>

      <footer className="relative z-10 mx-auto max-w-6xl px-4 pb-6 pt-2 text-center text-[11px] text-zinc-500">
        CineDuo · {t(lang, 'tmdbAttribution')}
      </footer>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-[68px] grid-cols-4 border-t border-white/[0.08] bg-[#0b0c10]/90 backdrop-blur-xl md:hidden">
        {navItems.map((nav) => {
          const Icon = nav.icon;
          const active = activeTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                active ? 'text-amber-400' : 'text-zinc-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{nav.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Invite modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setInviteOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-[#141722] p-6 text-center"
          >
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="absolute right-4 top-4 rounded-full border border-white/15 p-1.5 text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="font-display text-xl font-bold text-white">{t(lang, 'invite')}</h2>
            <div className="my-4 rounded-2xl border border-amber-400/35 bg-amber-400/10 py-3 font-mono text-2xl font-extrabold tracking-widest text-amber-300">
              {session.room.invite_code}
            </div>
            <button
              type="button"
              onClick={copyInvite}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-zinc-950"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t(lang, 'copied') : t(lang, 'copyInvite')}
            </button>
          </div>
        </div>
      )}

      {/* Settings modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md space-y-4 rounded-3xl border border-white/15 bg-[#141722] p-6"
          >
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="absolute right-4 top-4 rounded-full border border-white/15 p-1.5 text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="font-display text-xl font-bold text-white">{t(lang, 'settings')}</h2>

            <div className="grid gap-3">
              <label className="text-xs font-semibold text-zinc-400">
                {t(lang, 'language')}
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0e1017] px-3 py-2 text-sm text-white"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.flag} {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-semibold text-zinc-400">
                {t(lang, 'streamingRegion')}
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0e1017] px-3 py-2 text-sm text-white"
                >
                  {REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} — {r.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <hr className="border-white/[0.08]" />

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.1]">
                <Upload className="h-3.5 w-3.5" /> {t(lang, 'importJson')} (v2)
                <input
                  type="file"
                  accept="application/json"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImportV2(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-200"
              >
                <LogOut className="h-3.5 w-3.5" /> {t(lang, 'leaveRoom')}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/15 bg-[#181c28]/95 px-4 py-2.5 text-sm font-medium text-white shadow-2xl md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
