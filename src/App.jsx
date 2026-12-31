import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Film,
  Heart,
  Users,
  Sparkles,
  ArrowLeft,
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
  Download,
  X,
  Eye,
  Share2,
  Dices,
  RefreshCw,
  Shield,
  Tv,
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
import {
  configureTmdb,
  searchMulti,
  discoverByMood,
  getRecommendations,
  getTrending,
  getPosterUrl,
  STREAMING_PROVIDERS,
} from './lib/tmdb.js';
import {
  createRoom,
  joinRoomByCode,
  listMyRooms,
  switchActiveRoom,
  loadLocalSession,
  saveLocalSession,
  subscribeRoomData,
  upsertRoomItem,
  upsertUserMovie,
  upsertRoomSwipe,
  deleteRoomSwipe,
  clearRoomSwipesByMode,
  importV2Json,
  movieKey,
} from './lib/store.js';
import { storageGet, storageSet } from './lib/safeStorage.js';
import Poster from './components/Poster.jsx';
import StarRating from './components/StarRating.jsx';
import DetailModal from './components/DetailModal.jsx';
import PickerModal from './components/PickerModal.jsx';
import MatchModal from './components/MatchModal.jsx';
import RoomSwitcher from './components/RoomSwitcher.jsx';

const PROVIDERS_KEY = 'cineduo_provider_ids';

const EXPLORE_MOODS = [
  { id: 'trending', label: '🔥 Trending' },
  { id: 'capolavori', label: '🏆 Top Rated' },
  { id: 'leggero', label: '☀️ Light' },
  { id: 'romantico', label: '💗 Romance' },
  { id: 'thriller', label: '🕵️ Thriller' },
  { id: 'mistero', label: '🔎 Mystery' },
  { id: 'drammatico', label: '🎭 Drama' },
  { id: 'corto', label: '⏱️ Under 1h40m' },
  { id: 'azione', label: '💥 Action' },
  { id: 'crime', label: '🔪 Crime' },
  { id: 'fantasy', label: '🧙 Fantasy' },
  { id: 'scifi', label: '🚀 Sci-Fi' },
  { id: 'animazione', label: '✨ Animation' },
  { id: 'documentario', label: '🎞️ Documentary' },
  { id: 'horror', label: '👻 Horror' },
  { id: 'storico', label: '🏛️ History' },
  { id: 'italiano', label: 'IT Italian' },
  { id: 'francese', label: 'FR French' },
  { id: 'asiatico', label: '🌏 Asian' },
  { id: 'serie', label: '📺 TV Series' },
];

function loadProviderIds() {
  try {
    const raw = storageGet(PROVIDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((n) => Number.isFinite(Number(n))) : [];
  } catch {
    return [];
  }
}

function downloadJson(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [lang, setLang] = useState(() => detectInitialLang());
  const [region, setRegion] = useState(() => detectInitialRegion(detectInitialLang()));
  const [providerIds, setProviderIds] = useState(() => loadProviderIds());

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
  const [swipes, setSwipes] = useState([]);
  const [members, setMembers] = useState([]);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const knownMemberIdsRef = useRef(null);

  // Navigazione workspace
  const [activeTab, setActiveTab] = useState('home');
  const [query, setQuery] = useState('');
  const [exploreMood, setExploreMood] = useState('trending');
  const [exploreDecade, setExploreDecade] = useState('all');
  const [exploreSortBy, setExploreSortBy] = useState('popularity.desc');
  const [showExploreDecade, setShowExploreDecade] = useState(false);
  const [exploreItems, setExploreItems] = useState([]);
  const [explorePage, setExplorePage] = useState(1);
  const [exploreTotalPages, setExploreTotalPages] = useState(1);
  const [loadingExplore, setLoadingExplore] = useState(false);
  const [diaryFilter, setDiaryFilter] = useState('all');
  const [diaryQuery, setDiaryQuery] = useState('');

  // Consigliati
  const [recs, setRecs] = useState([]);
  const [recsSeedTitles, setRecsSeedTitles] = useState([]);
  const [recsTypeFilter, setRecsTypeFilter] = useState('all'); // 'all' | 'movie' | 'tv'
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [landingPreview, setLandingPreview] = useState([]);
  const recsHydratedRef = useRef(false);

  // Modali
  const [detailItem, setDetailItem] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [matchOpen, setMatchOpen] = useState(false);
  const [matchInitialMode, setMatchInitialMode] = useState('tonight');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [roomModalMode, setRoomModalMode] = useState(null); // null | 'create' | 'join'
  const [myRooms, setMyRooms] = useState([]);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  // Sincronizza lingua/regione/provider col client TMDB e storage
  useEffect(() => {
    saveLang(lang);
    saveRegion(region);
    configureTmdb({ language: getTmdbLang(lang), region });
  }, [lang, region]);

  useEffect(() => {
    storageSet(PROVIDERS_KEY, JSON.stringify(providerIds));
  }, [providerIds]);

  const toggleProvider = (id) => {
    setProviderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Carica locandine reali TMDB per l'anteprima live nella landing
  useEffect(() => {
    if (session) return;
    let cancelled = false;
    getTrending(1)
      .then((res) => {
        if (!cancelled) {
          const withPosters = (res.items || []).filter((it) => it.poster_path).slice(0, 4);
          setLandingPreview(withPosters);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session, lang]);

  // Intercetta link diretto `/join/:code` (sia per nuovi utenti che per chi è già in un'altra stanza!)
  useEffect(() => {
    const m = window.location.pathname.match(/^\/join\/([A-Za-z0-9]+)/);
    if (!m) return;
    const code = m[1].toUpperCase();
    setInviteCode(code);
    if (!session) {
      setView('join');
    } else if (session.room.invite_code !== code) {
      setDisplayName(session.user.display_name || '');
      setRoomModalMode('join');
      setError('');
    }
  }, [session?.room?.id]);

  // Carica tutte le stanze dell'utente attivo
  const refreshMyRooms = async (userId = session?.user?.id) => {
    if (!userId) {
      setMyRooms([]);
      return;
    }
    try {
      const list = await listMyRooms(userId);
      setMyRooms(list);
    } catch {
      // ignora errore silenziosamente
    }
  };

  useEffect(() => {
    refreshMyRooms(session?.user?.id);
  }, [session?.user?.id, session?.room?.id]);

  const handleSwitchRoom = (entry) => {
    const next = switchActiveRoom(entry);
    setSession(next);
    setMembers(next.members || []);
    setActiveTab('home');
    showToast(`Switched to ${next.room.name}`);
  };

  // Chiusura modali con tasto Escape (rispettando lo z-order)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (detailItem) setDetailItem(null);
      else if (legalOpen) setLegalOpen(false);
      else if (roomModalMode) setRoomModalMode(null);
      else if (matchOpen) setMatchOpen(false);
      else if (pickerOpen) setPickerOpen(false);
      else if (settingsOpen) setSettingsOpen(false);
      else if (inviteOpen) setInviteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailItem, legalOpen, roomModalMode, matchOpen, pickerOpen, settingsOpen, inviteOpen]);

  // Sottoscrive ai dati della stanza attiva + Presence online
  useEffect(() => {
    if (!session?.room?.id) return;
    recsHydratedRef.current = false;
    knownMemberIdsRef.current = null;
    setDataLoaded(false);
    setOnlineUserIds([]);
    return subscribeRoomData(
      session.room.id,
      (data) => {
        setRoomItems(data.roomItems || []);
        setUserMovies(data.userMovies || []);
        setSwipes(data.swipes || []);
        const nextMembers = data.members?.length ? data.members : session.members || [];
        if (knownMemberIdsRef.current !== null) {
          nextMembers.forEach((m) => {
            if (
              m.user_id !== session.user.id &&
              !knownMemberIdsRef.current.has(m.user_id)
            ) {
              showToast(`🎉 ${m.display_name} è entrato nella stanza!`);
            }
          });
        }
        knownMemberIdsRef.current = new Set(nextMembers.map((m) => m.user_id));
        setMembers(nextMembers);
        setDataLoaded(true);
      },
      setSyncStatus,
      session.user,
      setOnlineUserIds
    );
  }, [session?.room?.id]);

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

  const isPartnerOnline = Boolean(partner && onlineUserIds.includes(partner.user_id));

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
    () =>
      roomItems
        .filter((ri) => ri.watchlist)
        .sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0)),
    [roomItems]
  );

  // Match tonight keys (for Home badge priority)
  const tonightMatchKeys = useMemo(() => {
    const set = new Set();
    if (!session?.user?.id || !partner?.user_id) return set;
    const myYes = new Set();
    const partnerYes = new Set();
    swipes.forEach((s) => {
      if (s.mode !== 'tonight' || s.vote !== 'yes') return;
      const k = movieKey(s.media_type, s.tmdb_id);
      if (s.user_id === session.user.id) myYes.add(k);
      if (s.user_id === partner.user_id) partnerYes.add(k);
    });
    myYes.forEach((k) => {
      if (partnerYes.has(k)) set.add(k);
    });
    return set;
  }, [swipes, session?.user?.id, partner?.user_id]);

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

  // Combined items for balanced recommendations engine
  const combinedForRecs = useMemo(() => {
    return roomItems.map((ri) => {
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
  }, [roomItems, myMoviesMap, partnerMoviesMap]);

  const refreshRecs = async (shuffle = false) => {
    if (!session) return;
    setLoadingRecs(true);
    try {
      const res = await getRecommendations(combinedForRecs, { shuffle, limit: 14 });
      setRecs(res.items || []);
      setRecsSeedTitles(res.seedTitles || []);
    } catch {
      setRecs([]);
    } finally {
      setLoadingRecs(false);
    }
  };

  // Trigger recs once data has hydrated from Supabase/local storage (prevents Trending-only after cache clear!)
  useEffect(() => {
    if (!session || !dataLoaded) return;
    if (!recsHydratedRef.current) {
      recsHydratedRef.current = true;
      refreshRecs(false);
    }
  }, [session, dataLoaded, combinedForRecs.length]);

  // Reload recs when language/region changes after hydration
  useEffect(() => {
    if (!session || !recsHydratedRef.current) return;
    refreshRecs(false);
  }, [lang, region]);

  // Explore search / mood / providers
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    setExplorePage(1);
    const timer = setTimeout(
      async () => {
        setLoadingExplore(true);
        try {
          const res = query.trim()
            ? await searchMulti(query, 1)
            : await discoverByMood(exploreMood, {
                page: 1,
                decade: exploreDecade,
                sortBy: exploreSortBy,
                providerIds,
              });
          if (!cancelled) {
            let list = res.items || [];
            if (query.trim()) {
              if (exploreSortBy === 'vote_average.desc') {
                list = [...list].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
              } else if (exploreSortBy === 'primary_release_date.desc') {
                list = [...list].sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
              } else if (exploreSortBy === 'title.asc') {
                list = [...list].sort((a, b) => (a.title || '').localeCompare(b.title || ''));
              }
            }
            setExploreItems(list);
            setExploreTotalPages(res.totalPages || 1);
          }
        } catch {
          if (!cancelled) setExploreItems([]);
        } finally {
          if (!cancelled) setLoadingExplore(false);
        }
      },
      query ? 300 : 0
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [session, query, exploreMood, exploreDecade, exploreSortBy, lang, region, providerIds.join(',')]);

  const loadMoreExplore = async () => {
    if (loadingExplore || explorePage >= exploreTotalPages) return;
    const nextPage = explorePage + 1;
    setLoadingExplore(true);
    try {
      const res = query.trim()
        ? await searchMulti(query, nextPage)
        : await discoverByMood(exploreMood, {
            page: nextPage,
            decade: exploreDecade,
            sortBy: exploreSortBy,
            providerIds,
          });
      const seen = new Set(exploreItems.map((i) => movieKey(i.media_type, i.tmdb_id)));
      const merged = [
        ...exploreItems,
        ...(res.items || []).filter((i) => !seen.has(movieKey(i.media_type, i.tmdb_id))),
      ];
      setExploreItems(merged);
      setExplorePage(nextPage);
      setExploreTotalPages(res.totalPages || nextPage);
    } finally {
      setLoadingExplore(false);
    }
  };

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
      setError(err.message || 'Unable to create room.');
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
      setError(err.message || 'Invalid invite code.');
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

  const addToWatchlist = async (media) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const cur = roomItemsMap.get(k);
    if (cur?.watchlist) return;
    const next = await upsertRoomItem(session.room.id, session.user.id, media, {
      ...cur,
      watchlist: true,
    });
    setRoomItems((prev) => [next, ...prev.filter((x) => x.id !== next.id)]);
  };

  const toggleMyWatched = async (media) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const cur = myMoviesMap.get(k);
    // Ensure metadata exists in room_items so Diary/Recs always have title & poster
    if (!roomItemsMap.has(k)) {
      const ri = await upsertRoomItem(session.room.id, session.user.id, media, {
        watchlist: false,
      });
      setRoomItems((prev) => [ri, ...prev.filter((x) => x.id !== ri.id)]);
    }
    const next = await upsertUserMovie(session.user.id, media, {
      ...cur,
      watched: !cur?.watched,
    });
    setUserMovies((prev) => [
      next,
      ...prev.filter(
        (x) =>
          !(
            x.user_id === session.user.id &&
            x.media_type === next.media_type &&
            Number(x.tmdb_id) === next.tmdb_id
          )
      ),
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
      ...prev.filter(
        (x) =>
          !(
            x.user_id === session.user.id &&
            x.media_type === next.media_type &&
            Number(x.tmdb_id) === next.tmdb_id
          )
      ),
    ]);
  };

  const handleSavePersonalNotes = async (media, { personal_note, personal_comment }) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const cur = myMoviesMap.get(k);
    const next = await upsertUserMovie(session.user.id, media, {
      ...cur,
      watched: Boolean(cur?.watched),
      rating: cur?.rating || null,
      personal_note,
      personal_comment,
    });
    setUserMovies((prev) => [
      next,
      ...prev.filter(
        (x) =>
          !(
            x.user_id === session.user.id &&
            x.media_type === next.media_type &&
            Number(x.tmdb_id) === next.tmdb_id
          )
      ),
    ]);
    showToast('Personal note saved');
  };

  const handleSaveRoomNotes = async (media, { shared_note, shared_comment }) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    const cur = roomItemsMap.get(k);
    const next = await upsertRoomItem(session.room.id, session.user.id, media, {
      ...cur,
      watchlist: Boolean(cur?.watchlist),
      shared_note,
      shared_comment,
    });
    setRoomItems((prev) => [next, ...prev.filter((x) => x.id !== next.id)]);
    showToast('Room note saved');
  };

  const handleSwipe = async (mode, media, vote) => {
    const row = await upsertRoomSwipe(session.room.id, session.user.id, mode, media, vote);
    setSwipes((prev) => [row, ...prev.filter((x) => x.id !== row.id)]);
  };

  const handleUndoSwipe = async (mode, media) => {
    const id = await deleteRoomSwipe(
      session.room.id,
      session.user.id,
      mode,
      media.media_type,
      media.tmdb_id
    );
    setSwipes((prev) => prev.filter((x) => x.id !== id));
  };

  const handleResetTonight = async () => {
    await clearRoomSwipesByMode(session.room.id, 'tonight');
    setSwipes((prev) => prev.filter((x) => !(x.room_id === session.room.id && x.mode === 'tonight')));
    showToast('New night started!');
  };

  const handleSearchPerson = (name) => {
    setDetailItem(null);
    setMatchOpen(false);
    setActiveTab('explore');
    setQuery(name);
  };

  // Exports v2 (Personal vs Room backup)
  const handleExportPersonal = () => {
    const myData = Array.from(myMoviesMap.values()).map((um) => ({
      tmdb_id: um.tmdb_id,
      media_type: um.media_type,
      watched: Boolean(um.watched),
      rating: um.rating || null,
      personal_note: um.personal_note || '',
      personal_comment: um.personal_comment || '',
      updated_at: um.updated_at || new Date().toISOString(),
    }));
    const payload = {
      schema_version: 2,
      export_type: 'personal',
      exported_at: new Date().toISOString(),
      owner_name: session.user.display_name,
      user_movies: myData,
    };
    const date = new Date().toISOString().slice(0, 10);
    downloadJson(`cineduo-personale-${date}.json`, payload);
    showToast('Personal JSON exported!');
  };

  const handleExportRoom = () => {
    const payload = {
      schema_version: 2,
      export_type: 'room',
      exported_at: new Date().toISOString(),
      room_name: session.room.name,
      room_items: roomItems,
      user_movies: userMovies,
      room_swipes: swipes,
    };
    const date = new Date().toISOString().slice(0, 10);
    downloadJson(`cineduo-stanza-${date}.json`, payload);
    showToast('Room backup JSON exported!');
  };

  const handleImportV2 = (file) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const n = await importV2Json(session, parsed);
        showToast(`Imported ${n} titles from JSON v2!`);
        setSettingsOpen(false);
      } catch (err) {
        showToast(`Import error: ${err.message}`);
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

  // Diary entries (both mine & partner watched)
  const diaryEntries = useMemo(() => {
    const keys = new Set();
    myMoviesMap.forEach((m, k) => {
      if (m.watched) keys.add(k);
    });
    partnerMoviesMap.forEach((m, k) => {
      if (m.watched) keys.add(k);
    });

    const entries = [];
    keys.forEach((k) => {
      const mine = myMoviesMap.get(k);
      const other = partnerMoviesMap.get(k);
      const ri = roomItemsMap.get(k);
      const myWatched = Boolean(mine?.watched);
      const otherWatched = Boolean(other?.watched);
      if (diaryFilter === 'both' && !(myWatched && otherWatched)) return;
      if (diaryFilter === 'mine' && !(myWatched && !otherWatched)) return;
      if (diaryFilter === 'partner' && !(!myWatched && otherWatched)) return;
      const q = diaryQuery.trim().toLowerCase();
      const title = ri?.title || `#${mine?.tmdb_id || other?.tmdb_id}`;
      const year = ri?.year || '';
      if (q) {
        const hay = [
          title,
          year,
          mine?.personal_note,
          mine?.personal_comment,
          other?.personal_note,
          other?.personal_comment,
          ri?.shared_note,
          ri?.shared_comment,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return;
      }
      entries.push({
        key: k,
        media_type: mine?.media_type || other?.media_type || ri?.media_type,
        tmdb_id: mine?.tmdb_id || other?.tmdb_id || ri?.tmdb_id,
        title,
        year,
        poster_path: ri?.poster_path || null,
        mine,
        other,
        ri,
        myWatched,
        otherWatched,
      });
    });
    return entries;
  }, [myMoviesMap, partnerMoviesMap, roomItemsMap, diaryFilter, diaryQuery]);

  const legalModal = legalOpen && (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={() => setLegalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Privacy Policy & Terms"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[85vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl border border-white/15 bg-[#141722] p-6 text-xs leading-relaxed text-zinc-300"
      >
        <button
          type="button"
          onClick={() => setLegalOpen(false)}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full border border-white/15 p-1.5 text-zinc-300"
        >
          <X className="h-4 w-4" />
        </button>
        <h2 className="font-display text-xl font-bold text-white">Privacy Policy & Terms</h2>
        <p>
          <strong className="text-white">Minimal Data & GDPR:</strong> CineDuo stores only your room
          name, chosen display name, anonymous session ID, watchlist, watched status, ratings,
          notes, and match swipes. No email or phone number is required.
        </p>
        <p>
          <strong className="text-white">Data Portability & Deletion:</strong> You can export your
          personal archive or room backup as JSON at any time from Settings. To leave a room, use{' '}
          <em>Leave room</em> in Settings. For permanent server deletion requests, contact the room
          administrator or service operator.
        </p>
        <p>
          <strong className="text-white">TMDB Attribution:</strong>{' '}
          {t(lang, 'tmdbAttribution')}
        </p>
      </div>
    </div>
  );

  // --- LANDING / CREATE / JOIN ---
  if (!session) {
    return (
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0b0c10]">
        <div className="animate-glow-drift pointer-events-none fixed -right-32 -top-40 h-[460px] w-[460px] rounded-full bg-amber-400/20 blur-[135px]" />
        <div className="animate-glow-drift pointer-events-none fixed -bottom-44 -left-36 h-[500px] w-[500px] rounded-full bg-sky-600/20 blur-[140px]" />

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 md:px-6">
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
            <span className="flex items-center gap-2">
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                CineDuo
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-zinc-400">
                v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'}
              </span>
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

        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-8 md:px-6 md:py-12">
          {view === 'landing' && (
            <div className="animate-fade-in-up w-full space-y-24 py-2">
              {/* Hero: outcome-driven copy + visual product mockup */}
              <div className="grid w-full gap-12 md:grid-cols-[1.15fr_1fr] md:items-center lg:gap-16">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300 shadow-[0_0_24px_rgba(245,184,65,0.12)]">
                    <Heart className="h-3 w-3 fill-amber-300" /> {t(lang, 'heroBadge')}
                  </span>
                  <h1 className="mt-5 text-balance font-display text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] text-white sm:text-[50px] lg:text-[56px]">
                    {t(lang, 'heroTitle')}{' '}
                    <span className="block bg-gradient-to-r from-amber-300 via-amber-200 to-orange-300 bg-clip-text text-transparent">
                      {t(lang, 'heroTitleAccent')}.
                    </span>
                  </h1>
                  <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-zinc-400 sm:text-[17px]">
                    {t(lang, 'heroDesc')}
                  </p>

                  <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setView('create');
                        setError('');
                      }}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 px-7 py-3.5 text-sm font-bold text-zinc-950 shadow-[0_14px_38px_rgba(245,184,65,0.3)] transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 sm:w-auto"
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
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.12] sm:w-auto"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>{t(lang, 'haveInvite')}</span>
                    </button>
                  </div>
                  <p className="mt-4 text-xs font-medium tracking-wide text-zinc-500">
                    {t(lang, 'ctaNote')}
                  </p>
                </div>

                {/* Live mini-UI preview mockup ("Show, don't just tell") */}
                <div className="animate-float-slow relative mx-auto w-full max-w-[400px]">
                  <div className="pointer-events-none absolute -inset-5 rounded-[40px] bg-gradient-to-tr from-amber-400/20 via-transparent to-sky-500/20 blur-3xl" />
                  <div className="relative space-y-3 rounded-[28px] border border-white/15 bg-[#121520]/95 p-4 shadow-[0_30px_80px_rgba(0,0,0,0.72)] ring-1 ring-inset ring-white/[0.06] backdrop-blur-xl sm:p-5">
                    {/* Mock room topbar */}
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-300 to-amber-500 text-zinc-950 shadow">
                          <Film className="h-3.5 w-3.5" />
                        </span>
                        <div className="leading-tight">
                          <div className="font-display text-xs font-bold text-white">
                            Alex &amp; Sam
                          </div>
                          <div className="text-[9px] text-zinc-500">CineDuo room</div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                        Sam online
                      </span>
                    </div>

                    {/* Mock match banner with real poster */}
                    {(() => {
                      const matchItem = landingPreview[3] || landingPreview[0] || null;
                      return (
                        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-400/18 to-amber-500/5 px-3 py-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {matchItem?.poster_path ? (
                              <img
                                src={getPosterUrl(matchItem.poster_path)}
                                alt={matchItem.title}
                                className="h-10 w-7 shrink-0 rounded-md object-cover shadow"
                              />
                            ) : (
                              <span className="text-xl">🎈</span>
                            )}
                            <div className="min-w-0 leading-tight">
                              <div className="text-[11px] font-bold text-amber-200">
                                🎈 {lang === 'it' ? 'È un Match per stasera!' : 'Tonight’s Match!'}
                              </div>
                              <div className="truncate text-[10px] text-amber-100/80">
                                {matchItem
                                  ? `${matchItem.title}${matchItem.year ? ` · ${matchItem.year}` : ''}`
                                  : 'Trending tonight'}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 text-[9px] font-extrabold tracking-wide text-zinc-950 shadow">
                            PLAY
                          </span>
                        </div>
                      );
                    })()}

                    {/* Real live TMDB posters with cross-status badges */}
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        {
                          badge: lang === 'it' ? 'Entrambi' : 'Both',
                          pill: 'bg-emerald-500/95 text-emerald-50',
                        },
                        {
                          badge: lang === 'it' ? 'Solo Alex' : 'Only Alex',
                          pill: 'bg-sky-600/95 text-sky-50',
                        },
                        {
                          badge: lang === 'it' ? 'Nuovo' : 'New',
                          pill: 'bg-zinc-900/95 text-zinc-100 ring-1 ring-white/20',
                        },
                      ].map((slot, idx) => {
                        const real = landingPreview[idx];
                        return (
                          <div
                            key={idx}
                            className="group relative aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-zinc-900/90 shadow-lg transition duration-300 hover:-translate-y-0.5 hover:border-white/25"
                          >
                            {real?.poster_path ? (
                              <img
                                src={getPosterUrl(real.poster_path)}
                                alt={real.title}
                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="h-full w-full animate-pulse bg-white/[0.06]" />
                            )}
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                            {real?.vote_average > 0 && (
                              <span className="absolute right-1.5 top-1.5 rounded bg-black/65 px-1 py-0.5 text-[8px] font-bold text-amber-300 backdrop-blur">
                                ★ {real.vote_average}
                              </span>
                            )}
                            <div className="absolute inset-x-1.5 bottom-1.5 space-y-1">
                              {real?.title && (
                                <div className="truncate font-display text-[10px] font-bold text-white drop-shadow">
                                  {real.title}
                                </div>
                              )}
                              <span
                                className={`inline-block rounded-full px-1.5 py-0.5 text-[8px] font-bold shadow ${slot.pill}`}
                              >
                                {slot.badge}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Mock dual ratings & providers */}
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[10px]">
                      <div className="flex items-center gap-2 font-semibold">
                        <span className="text-sky-300">Alex ★ 5.0</span>
                        <span className="text-zinc-600">·</span>
                        <span className="text-orange-300">Sam ★ 4.5</span>
                      </div>
                      <div className="flex gap-1 text-[9px] font-semibold text-zinc-300">
                        <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5">
                          Netflix
                        </span>
                        <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5">
                          Prime
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3-step How It Works */}
              <section className="space-y-8">
                <h2 className="text-balance text-center font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {t(lang, 'howTitle')}
                </h2>
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    { n: '01', title: t(lang, 'step1Title'), desc: t(lang, 'step1Desc') },
                    { n: '02', title: t(lang, 'step2Title'), desc: t(lang, 'step2Desc') },
                    { n: '03', title: t(lang, 'step3Title'), desc: t(lang, 'step3Desc') },
                  ].map((s) => (
                    <div
                      key={s.n}
                      className="rounded-2xl border border-white/[0.08] bg-[#141722]/75 p-6 transition hover:-translate-y-0.5 hover:border-amber-400/25"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 font-mono text-xs font-bold text-amber-300">
                        {s.n}
                      </span>
                      <h3 className="mt-4 font-display text-base font-bold text-white">{s.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Complete feature showcase */}
              <section className="space-y-8">
                <div className="text-center">
                  <h2 className="text-balance font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {t(lang, 'showcaseTitle')}
                  </h2>
                  <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
                    {t(lang, 'showcaseSubtitle')}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { icon: Bookmark, title: t(lang, 's1Title'), desc: t(lang, 's1Desc'), tone: 'bg-amber-400/15 text-amber-300 border-amber-400/20' },
                    { icon: Eye, title: t(lang, 's2Title'), desc: t(lang, 's2Desc'), tone: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/20' },
                    { icon: Dices, title: t(lang, 's3Title'), desc: t(lang, 's3Desc'), tone: 'bg-pink-500/15 text-pink-300 border-pink-400/20' },
                    { icon: Tv, title: t(lang, 's4Title'), desc: t(lang, 's4Desc'), tone: 'bg-sky-500/15 text-sky-300 border-sky-400/20' },
                    { icon: BookOpen, title: t(lang, 's5Title'), desc: t(lang, 's5Desc'), tone: 'bg-purple-500/15 text-purple-300 border-purple-400/20' },
                    { icon: Users, title: t(lang, 's6Title'), desc: t(lang, 's6Desc'), tone: 'bg-orange-500/15 text-orange-300 border-orange-400/20' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="group rounded-2xl border border-white/[0.08] bg-[#141722]/80 p-6 transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#171b28]"
                      >
                        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.tone}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <h3 className="mt-4 font-display text-[15px] font-bold text-white">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                          {item.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Closing CTA */}
              <section className="relative overflow-hidden rounded-3xl border border-amber-400/25 bg-gradient-to-br from-amber-400/14 via-[#141722] to-[#0f1119] p-8 text-center sm:p-12">
                <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl" />
                <h2 className="relative text-balance font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {t(lang, 'closingTitle')}
                </h2>
                <p className="relative mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
                  {t(lang, 'closingDesc')}
                </p>
                <div className="relative mt-7 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setView('create');
                      setError('');
                    }}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 px-7 py-3.5 text-sm font-bold text-zinc-950 shadow-[0_14px_38px_rgba(245,184,65,0.28)] transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 sm:w-auto"
                  >
                    <span>{t(lang, 'createRoom')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <p className="relative mt-3.5 text-xs text-zinc-500">{t(lang, 'ctaNote')}</p>
              </section>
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
          CineDuo v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'} ·{' '}
          <button
            type="button"
            onClick={() => setLegalOpen(true)}
            className="cursor-pointer underline decoration-zinc-600 hover:text-zinc-300"
          >
            Privacy & Terms
          </button>{' '}
          · {t(lang, 'tmdbAttribution')}
        </footer>

        {legalModal}
      </div>
    );
  }

  // --- ACTIVE ROOM WORKSPACE ---
  const navItems = [
    { id: 'home', label: t(lang, 'tabHome'), icon: Sparkles, count: stats.watchlist },
    { id: 'explore', label: t(lang, 'tabExplore'), icon: Search },
    { id: 'diary', label: t(lang, 'tabDiary'), icon: BookOpen },
  ];

  const getBadge = (media) => {
    const k = movieKey(media.media_type, media.tmdb_id);
    if (tonightMatchKeys.has(k)) {
      return { text: '🎈 Match', cls: 'bg-amber-400/95 text-zinc-950 border-amber-200/70' };
    }
    const mine = myMoviesMap.get(k)?.watched;
    const other = partnerMoviesMap.get(k)?.watched;
    if (mine && other) {
      return {
        text: t(lang, 'seenByBoth'),
        cls: 'bg-emerald-500/90 text-emerald-50 border-emerald-300/40',
      };
    }
    if (mine) {
      return {
        text: `${t(lang, 'seenBy')} ${session.user.display_name}`,
        cls: 'bg-sky-600/90 text-sky-50 border-sky-300/40',
      };
    }
    if (other) {
      return {
        text: `${t(lang, 'seenBy')} ${partner?.display_name || 'Partner'}`,
        cls: 'bg-orange-500/90 text-orange-50 border-orange-300/40',
      };
    }
    return { text: t(lang, 'newForBoth'), cls: 'bg-zinc-900/80 text-zinc-200 border-white/15' };
  };

  const renderMediaCard = (it) => {
    const k = movieKey(it.media_type, it.tmdb_id);
    const mine = myMoviesMap.get(k)?.watched;
    const wl = roomItemsMap.get(k)?.watchlist;
    const badge = getBadge(it);
    return (
      <article
        key={k}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722] transition hover:border-white/20"
      >
        <div
          onClick={() => setDetailItem(it)}
          className="relative aspect-[2/3] cursor-pointer overflow-hidden"
        >
          <Poster item={it} />
          <span
            className={`absolute bottom-2 left-2 rounded-full border px-2 py-0.5 text-[10px] font-bold backdrop-blur ${badge.cls}`}
          >
            {badge.text}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-2.5">
          <button
            type="button"
            onClick={() => setDetailItem(it)}
            className="line-clamp-2 min-h-[2.45rem] cursor-pointer text-left font-display text-sm font-semibold leading-snug text-white hover:text-amber-300"
          >
            {it.title}
          </button>
          <div className="mt-auto flex gap-1.5">
            <button
              type="button"
              onClick={() => toggleMyWatched(it)}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold ${
                mine
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300'
              }`}
            >
              <Eye className="h-3 w-3" /> {mine ? '✓' : session.user.display_name.slice(0, 6)}
            </button>
            <button
              type="button"
              onClick={() => toggleWatchlist(it)}
              aria-label="Toggle watchlist"
              className={`flex cursor-pointer items-center justify-center rounded-lg border px-2.5 py-1.5 ${
                wl
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${wl ? 'fill-amber-300' : ''}`} />
            </button>
          </div>
        </div>
      </article>
    );
  };

  const openMatch = (mode = 'tonight') => {
    setMatchInitialMode(mode);
    setMatchOpen(true);
  };

  const activeDetailKey = detailItem ? movieKey(detailItem.media_type, detailItem.tmdb_id) : null;

  return (
    <div className="relative min-h-screen overflow-x-clip pb-24 md:pb-12">
      <div className="pointer-events-none fixed -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-amber-400/20 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-44 -left-36 h-[460px] w-[460px] rounded-full bg-sky-600/20 blur-[120px]" />

      {/* Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-[#0b0c10]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
          <RoomSwitcher
            activeSession={session}
            myRooms={myRooms}
            onSwitchRoom={handleSwitchRoom}
            onOpenCreate={() => {
              setRoomName('');
              setDisplayName(session.user.display_name || '');
              setError('');
              setRoomModalMode('create');
            }}
            onOpenJoin={() => {
              setInviteCode('');
              setDisplayName(session.user.display_name || '');
              setError('');
              setRoomModalMode('join');
            }}
          />

          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-1 md:flex">
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  activeTab === nav.id || (nav.id === 'home' && activeTab === 'recs')
                    ? 'bg-[#1e2230] text-white'
                    : 'text-zinc-400 hover:text-white'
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
            {members.length < 2 ? (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/20"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t(lang, 'invite')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                title={
                  isPartnerOnline
                    ? `${partner?.display_name || 'Partner'} online`
                    : `${partner?.display_name || 'Partner'} offline`
                }
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                  isPartnerOnline
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-200'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isPartnerOnline
                      ? 'animate-pulse bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                      : 'bg-zinc-500'
                  }`}
                />
                <span>
                  {partner?.display_name || 'Partner'}
                  {isPartnerOnline ? ' online' : ''}
                </span>
              </button>
            )}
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
                  {syncStatus.mode === 'error' && (
                    <span className="mr-2 font-semibold text-red-300">● {syncStatus.label} ·</span>
                  )}
                  {t(lang, 'inviteCode')}:{' '}
                  <strong className="font-mono text-amber-300">{session.room.invite_code}</strong>
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => openMatch('tonight')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/20 hover:brightness-105"
                  >
                    <Heart className="h-4 w-4" /> {t(lang, 'matchBtn')} 🎈
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.12]"
                  >
                    <Dices className="h-4 w-4" /> {t(lang, 'pickRandom')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('recs')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.12]"
                  >
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    {lang === 'it' ? 'Consigliati' : 'For You'}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    label: t(lang, 'statWatchlist'),
                    val: stats.watchlist,
                    tone: 'text-amber-300',
                    onClick: () =>
                      document
                        .getElementById('ready-tonight-section')
                        ?.scrollIntoView({ behavior: 'smooth' }),
                  },
                  {
                    label: t(lang, 'statBoth'),
                    val: stats.both,
                    tone: 'text-emerald-300',
                    onClick: () => {
                      setDiaryFilter('both');
                      setActiveTab('diary');
                    },
                  },
                  {
                    label: t(lang, 'statOne'),
                    val: stats.one,
                    tone: 'text-sky-300',
                    onClick: () => {
                      setDiaryFilter('all');
                      setActiveTab('diary');
                    },
                  },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={s.onClick}
                    className="cursor-pointer rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 text-center transition hover:border-white/20 hover:bg-white/[0.08]"
                  >
                    <div className={`font-display text-2xl font-bold ${s.tone}`}>{s.val}</div>
                    <div className="mt-0.5 text-[10px] text-zinc-400">{s.label}</div>
                  </button>
                ))}
              </div>
            </section>

            {/* Full Watchlist integrated in Tonight (zero redundancy!) */}
            <section id="ready-tonight-section" className="scroll-mt-20">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">
                  {t(lang, 'readyTonight')} ({watchlistItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('explore')}
                  className="cursor-pointer text-xs font-semibold text-amber-300 hover:underline"
                >
                  + {t(lang, 'tabExplore')}
                </button>
              </div>
              {watchlistItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-zinc-400">
                  🌱 {t(lang, 'statWatchlist')}: 0 —{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="cursor-pointer font-semibold text-amber-300 underline"
                  >
                    {t(lang, 'tabExplore')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
                  {[...watchlistItems]
                    .sort((a, b) => {
                      const aMatch = tonightMatchKeys.has(movieKey(a.media_type, a.tmdb_id)) ? 1 : 0;
                      const bMatch = tonightMatchKeys.has(movieKey(b.media_type, b.tmdb_id)) ? 1 : 0;
                      return bMatch - aMatch || (b.updated_at || 0) - (a.updated_at || 0);
                    })
                    .map((it) => renderMediaCard(it))}
                </div>
              )}
            </section>

            {/* Recommended for you two */}
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {t(lang, 'recommended')}
                  </h2>
                  {recsSeedTitles.length > 0 && (
                    <p className="text-[11px] text-zinc-500">
                      Based on {recsSeedTitles.join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => refreshRecs(true)}
                    disabled={loadingRecs}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/[0.08] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingRecs ? 'animate-spin' : ''}`} />
                    {t(lang, 'refresh')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('recs')}
                    className="cursor-pointer whitespace-nowrap px-1 text-xs font-semibold text-amber-300 hover:underline"
                  >
                    {lang === 'it' ? 'Vedi tutti →' : 'See all →'}
                  </button>
                </div>
              </div>

              {loadingRecs && recs.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-400">…</div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {recs.slice(0, 10).map((it) => renderMediaCard(it))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'recs' && (
          <div className="animate-fade-in-up space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-zinc-400 transition hover:text-amber-300"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {lang === 'it' ? 'Torna a Per Voi' : 'Back to For You'}
                </button>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {t(lang, 'recommended')}
                </h1>
                {recsSeedTitles.length > 0 && (
                  <p className="mt-1 text-sm text-zinc-400">
                    {lang === 'it'
                      ? `Ispirati a: ${recsSeedTitles.join(' • ')}`
                      : `Based on: ${recsSeedTitles.join(' • ')}`}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openMatch('discover')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20"
                >
                  <Heart className="h-3.5 w-3.5" /> {t(lang, 'matchBtn')} 🎈
                </button>
                <button
                  type="button"
                  onClick={() => refreshRecs(true)}
                  disabled={loadingRecs}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingRecs ? 'animate-spin' : ''}`} />
                  {t(lang, 'refresh')}
                </button>
              </div>
            </div>

            <div className="inline-flex rounded-2xl border border-white/[0.08] bg-[#141722] p-1">
              {[
                { id: 'all', label: `${lang === 'it' ? 'Tutti' : 'All'} (${recs.length})` },
                { id: 'movie', label: lang === 'it' ? 'Film' : 'Movies' },
                { id: 'tv', label: lang === 'it' ? 'Serie TV' : 'TV Series' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRecsTypeFilter(opt.id)}
                  className={`cursor-pointer rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                    recsTypeFilter === opt.id
                      ? 'bg-[#202536] text-amber-300'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(() => {
              const filteredRecs =
                recsTypeFilter === 'all'
                  ? recs
                  : recs.filter((it) => it.media_type === recsTypeFilter);
              if (filteredRecs.length === 0) {
                return (
                  <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-zinc-400">
                    {lang === 'it'
                      ? 'Nessun titolo in questo filtro. Premi Aggiorna per nuovi consigli.'
                      : 'No titles in this filter. Hit Refresh for new picks.'}
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredRecs.map((it) => renderMediaCard(it))}
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === 'explore' && (
          <div className="min-w-0 space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full rounded-2xl border border-white/10 bg-[#141722] py-2.5 pl-10 pr-10 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-400/50"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {!query.trim() && (
              <div className="flex items-center gap-1.5">
                <div className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1">
                  {EXPLORE_MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setExploreMood(m.id)}
                      className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        exploreMood === m.id
                          ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                          : 'border-white/10 bg-[#141722] text-zinc-300 hover:bg-white/[0.06]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowExploreDecade((s) => !s)}
                  className={`mb-1 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition md:hidden ${
                    showExploreDecade || exploreDecade !== 'all'
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-[#141722] text-zinc-300'
                  }`}
                >
                  <span>{lang === 'it' ? 'Decennio' : 'Decade'}</span>
                  {exploreDecade !== 'all' && (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  )}
                </button>
              </div>
            )}

            {/* Decade (always visible on desktop, toggleable on mobile) + Sort (always visible!) */}
            <div className="flex flex-col gap-2.5 rounded-2xl border border-white/[0.08] bg-[#141722]/75 p-3 md:flex-row md:items-center md:justify-between">
              <div
                className={`${
                  showExploreDecade ? 'flex' : 'hidden'
                } flex-wrap items-center gap-1.5 md:flex`}
              >
                <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  {lang === 'it' ? 'Decennio' : 'Decade'}
                </span>
                {[
                  { id: 'all', label: lang === 'it' ? 'Tutti' : 'All' },
                  { id: '2020s', label: '2020s' },
                  { id: '2010s', label: '2010s' },
                  { id: '2000s', label: '2000s' },
                  { id: '1990s', label: '1990s' },
                  { id: 'classici', label: lang === 'it' ? 'Classici' : 'Classics' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setExploreDecade(d.id)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      exploreDecade === d.id
                        ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                        : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 md:justify-end">
                <select
                  value={exploreSortBy}
                  onChange={(e) => setExploreSortBy(e.target.value)}
                  aria-label="Sort results"
                  className="w-full cursor-pointer rounded-xl border border-white/10 bg-[#0e1017] px-3 py-1.5 text-xs font-semibold text-zinc-200 outline-none focus:border-amber-400/50 md:w-auto"
                >
                  <option value="popularity.desc">
                    {lang === 'it' ? 'Ordina: Popolarità' : 'Sort: Popularity'}
                  </option>
                  <option value="vote_average.desc">
                    {lang === 'it' ? 'Ordina: Voto più alto' : 'Sort: Top Rated'}
                  </option>
                  <option value="primary_release_date.desc">
                    {lang === 'it' ? 'Ordina: Più recenti' : 'Sort: Newest'}
                  </option>
                  <option value="title.asc">
                    {lang === 'it' ? 'Ordina: A–Z (Nome)' : 'Sort: A–Z (Title)'}
                  </option>
                </select>
                {(exploreDecade !== 'all' || exploreSortBy !== 'popularity.desc') && (
                  <button
                    type="button"
                    onClick={() => {
                      setExploreDecade('all');
                      setExploreSortBy('popularity.desc');
                    }}
                    className="shrink-0 cursor-pointer text-[11px] font-semibold text-amber-400 hover:underline"
                  >
                    {lang === 'it' ? 'Azzera' : 'Reset'}
                  </button>
                )}
              </div>
            </div>

            {!query.trim() && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-semibold text-zinc-500">
                  <Tv className="h-3.5 w-3.5" /> {region}:
                </span>
                {STREAMING_PROVIDERS.map((p) => {
                  const active = providerIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProvider(p.id)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                          : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            )}

            {loadingExplore && exploreItems.length === 0 ? (
              <div className="py-10 text-center text-sm text-zinc-400">…</div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {exploreItems.map((it) => renderMediaCard(it))}
                </div>
                {explorePage < exploreTotalPages && (
                  <div className="pt-4 text-center">
                    <button
                      type="button"
                      onClick={loadMoreExplore}
                      disabled={loadingExplore}
                      className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-xs font-bold text-zinc-200 hover:bg-white/[0.1] disabled:opacity-50"
                    >
                      {loadingExplore ? '…' : 'Load more'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'watchlist' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-white">
                {t(lang, 'tabWatchlist')} ({watchlistItems.length})
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openMatch('tonight')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950"
                >
                  <Heart className="h-3.5 w-3.5" /> {t(lang, 'matchBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Dices className="h-3.5 w-3.5" /> {t(lang, 'pickRandom')}
                </button>
              </div>
            </div>

            {watchlistItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-zinc-400">
                Your Watchlist is empty. Explore movies & shows to add some!
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {watchlistItems.map((it) => {
                  const badge = getBadge(it);
                  return (
                    <div
                      key={it.id}
                      className="flex gap-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722] p-3"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailItem(it)}
                        className="aspect-[2/3] w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl"
                      >
                        <Poster item={it} compact />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => setDetailItem(it)}
                          className="line-clamp-2 block w-full max-w-full cursor-pointer break-words text-left font-display font-bold leading-snug text-white hover:text-amber-300"
                        >
                          {it.title}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                          {it.year && <span>{it.year}</span>}
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                          >
                            {badge.text}
                          </span>
                        </div>
                        {it.shared_note && (
                          <p className="mt-1.5 line-clamp-3 break-words text-xs leading-snug text-zinc-400">
                            “{it.shared_note}”
                          </p>
                        )}
                        <div className="mt-2.5 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailItem(it)}
                            className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-zinc-200"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWatchlist(it)}
                            className="cursor-pointer rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400 hover:bg-white/10 hover:text-white"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'diary' && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={diaryQuery}
                onChange={(e) => setDiaryQuery(e.target.value)}
                placeholder={
                  lang === 'it'
                    ? 'Cerca nel diario per titolo, anno o nota...'
                    : 'Search diary by title, year, or note...'
                }
                aria-label="Search diary"
                className="w-full rounded-2xl border border-white/10 bg-[#141722] py-2.5 pl-10 pr-10 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-400/50"
              />
              {diaryQuery && (
                <button
                  type="button"
                  onClick={() => setDiaryQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              {[
                { id: 'all', label: 'All' },
                { id: 'both', label: `🟢 ${t(lang, 'statBoth')}` },
                { id: 'mine', label: `🔵 ${session.user.display_name}` },
                { id: 'partner', label: `🟠 ${partner?.display_name || 'Partner'}` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDiaryFilter(f.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-xl border px-3 py-2 text-center text-xs font-semibold transition sm:rounded-full sm:px-3.5 sm:py-1.5 ${
                    diaryFilter === f.id
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                      : 'border-white/10 bg-[#141722] text-zinc-300 hover:bg-white/[0.06]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {diaryEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-zinc-400">
                <div>
                  {diaryQuery.trim()
                    ? lang === 'it'
                      ? `Nessun risultato per «${diaryQuery.trim()}».`
                      : `No results for “${diaryQuery.trim()}”.`
                    : lang === 'it'
                    ? 'Nessun titolo visto in questo filtro.'
                    : 'No watched titles in this filter yet.'}
                </div>
                {diaryQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const q = diaryQuery.trim();
                      setQuery(q);
                      setActiveTab('explore');
                    }}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
                  >
                    <Search className="h-3.5 w-3.5" />
                    {lang === 'it' ? 'Cerca in Esplora' : 'Search in Explore'}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {diaryEntries.map((entry) => {
                  const statusBadge =
                    entry.myWatched && entry.otherWatched
                      ? {
                          text: t(lang, 'seenByBoth'),
                          cls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
                        }
                      : entry.myWatched
                      ? {
                          text: `${t(lang, 'seenBy')} ${session.user.display_name}`,
                          cls: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
                        }
                      : {
                          text: `${t(lang, 'seenBy')} ${partner?.display_name || 'Partner'}`,
                          cls: 'border-orange-400/40 bg-orange-500/15 text-orange-200',
                        };

                  return (
                    <div
                      key={entry.key}
                      className="flex gap-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722] p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailItem(entry)}
                        className="aspect-[2/3] w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl"
                      >
                        <Poster item={entry} compact />
                      </button>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setDetailItem(entry)}
                            className="line-clamp-2 block w-full max-w-full cursor-pointer break-words text-left font-display font-bold leading-snug text-white hover:text-amber-300"
                          >
                            {entry.title}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                            {entry.year && <span>{entry.year}</span>}
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadge.cls}`}
                            >
                              {statusBadge.text}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <StarRating
                            label={session.user.display_name}
                            value={entry.mine?.rating || 0}
                            onChange={(val) =>
                              handleRate(
                                {
                                  tmdb_id: entry.tmdb_id,
                                  media_type: entry.media_type,
                                  title: entry.title,
                                },
                                val
                              )
                            }
                          />
                          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                              {partner?.display_name || 'Partner'}
                            </div>
                            <div className="mt-0.5 text-xs font-bold text-amber-300">
                              {entry.other?.rating ? `★ ${entry.other.rating} / 5` : '—'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 mx-auto max-w-6xl px-4 pb-6 pt-2 text-center text-[11px] text-zinc-500">
        CineDuo v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'} ·{' '}
        <button
          type="button"
          onClick={() => setLegalOpen(true)}
          className="cursor-pointer underline decoration-zinc-600 hover:text-zinc-300"
        >
          Privacy & Terms
        </button>{' '}
        · {t(lang, 'tmdbAttribution')}
      </footer>

      {/* Mobile bottom nav (3 clean tabs: Tonight · Explore · Diary) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-[68px] grid-cols-3 border-t border-white/[0.08] bg-[#0b0c10]/90 backdrop-blur-xl md:hidden">
        {navItems.map((nav) => {
          const Icon = nav.icon;
          const active = activeTab === nav.id || (nav.id === 'home' && activeTab === 'recs');
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                active ? 'text-amber-400' : 'text-zinc-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{nav.label}</span>
              {nav.id === 'home' && stats.watchlist > 0 && (
                <span className="absolute right-[calc(50%-22px)] top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-zinc-950">
                  {stats.watchlist}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* DetailModal */}
      <DetailModal
        item={detailItem}
        myMovie={activeDetailKey ? myMoviesMap.get(activeDetailKey) : null}
        partnerMovie={activeDetailKey ? partnerMoviesMap.get(activeDetailKey) : null}
        roomItem={activeDetailKey ? roomItemsMap.get(activeDetailKey) : null}
        myName={session.user.display_name}
        partnerName={partner?.display_name || 'Partner'}
        onClose={() => setDetailItem(null)}
        onToggleWatched={toggleMyWatched}
        onToggleWatchlist={toggleWatchlist}
        onRate={handleRate}
        onSavePersonalNotes={handleSavePersonalNotes}
        onSaveRoomNotes={handleSaveRoomNotes}
        onSearchPerson={handleSearchPerson}
      />

      {/* PickerModal */}
      <PickerModal
        open={pickerOpen}
        watchlist={watchlistItems}
        onClose={() => setPickerOpen(false)}
        onOpenDetail={(it) => setDetailItem(it)}
      />

      {/* MatchModal */}
      <MatchModal
        open={matchOpen}
        initialMode={matchInitialMode}
        myId={session.user.id}
        partnerId={partner?.user_id || null}
        myName={session.user.display_name}
        partnerName={partner?.display_name || 'Partner'}
        watchlist={watchlistItems}
        roomItems={roomItems}
        myMoviesMap={myMoviesMap}
        partnerMoviesMap={partnerMoviesMap}
        swipes={swipes}
        providerIds={providerIds}
        onClose={() => setMatchOpen(false)}
        onSwipe={handleSwipe}
        onUndoSwipe={handleUndoSwipe}
        onResetTonight={handleResetTonight}
        onOpenDetail={(it) => setDetailItem(it)}
        onAddToWatchlist={addToWatchlist}
      />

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
            className="relative max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl border border-white/15 bg-[#141722] p-6"
          >
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="absolute right-4 top-4 rounded-full border border-white/15 p-1.5 text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="font-display text-xl font-bold text-white">{t(lang, 'settings')}</h2>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0e1017] px-3.5 py-2.5">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {t(lang, 'inviteCode')}
                </div>
                <div className="font-mono text-sm font-bold tracking-widest text-amber-300">
                  {session.room.invite_code}
                </div>
              </div>
              <button
                type="button"
                onClick={copyInvite}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/[0.1]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t(lang, 'copied') : t(lang, 'copyInvite')}
              </button>
            </div>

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

              <div>
                <div className="mb-1.5 text-xs font-semibold text-zinc-400">
                  Streaming subscriptions
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STREAMING_PROVIDERS.map((p) => {
                    const active = providerIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleProvider(p.id)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                            : 'border-white/10 bg-[#0e1017] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <hr className="border-white/[0.08]" />

            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-400">Backup & Portability (v2)</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportPersonal}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
                >
                  <Download className="h-3.5 w-3.5" /> {t(lang, 'personalExport')}
                </button>
                <button
                  type="button"
                  onClick={handleExportRoom}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400/20"
                >
                  <Download className="h-3.5 w-3.5" /> {t(lang, 'roomExport')}
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.1]">
                  <Upload className="h-3.5 w-3.5" /> {t(lang, 'importJson')}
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
              </div>
            </div>

            <hr className="border-white/[0.08]" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setLegalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white"
              >
                <Shield className="h-3.5 w-3.5" /> Privacy & Terms
              </button>
              <span className="text-[11px] text-zinc-500">
                v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'}
              </span>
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

      {roomModalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setRoomModalMode(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in-up relative w-full max-w-md rounded-3xl border border-white/15 bg-[#141722] p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setRoomModalMode(null)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full border border-white/15 p-1.5 text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="font-display text-xl font-bold text-white">
              {roomModalMode === 'create' ? t(lang, 'createRoom') : t(lang, 'haveInvite')}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Your personal watched movies, ratings &amp; notes stay synced across all your rooms.
            </p>
            <form
              onSubmit={async (e) => {
                if (roomModalMode === 'create') {
                  await handleCreateRoom(e);
                } else {
                  await handleJoinRoom(e);
                }
                setRoomModalMode(null);
              }}
              className="mt-4 space-y-3.5"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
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

              {roomModalMode === 'create' ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    {t(lang, 'roomName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Dad & Sofia"
                    className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/60"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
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
                  onClick={() => setRoomModalMode(null)}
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
                    : roomModalMode === 'create'
                    ? t(lang, 'createRoom')
                    : t(lang, 'enterRoom')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {legalModal}

      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-[80] -translate-x-1/2 rounded-xl border border-white/15 bg-[#181c28]/95 px-4 py-2.5 text-sm font-medium text-white shadow-2xl md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
