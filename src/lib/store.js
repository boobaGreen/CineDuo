/**
 * Store multi-tenant per CineDuo (Auth Anonymous + Stanze + user_movies + room_items + room_swipes).
 * Se Supabase non è configurato, lavora in modalità demo locale con `safeStorage`.
 */
import { supabase, hasSupabaseConfig, generateInviteCode } from './supabase.js';
import { storageGet, storageSet, storageRemove } from './safeStorage.js';

const SESSION_KEY = 'cineduo_local_session';
const LOCAL_ROOMS_KEY = 'cineduo_local_rooms';
const ROOM_ITEMS_KEY = 'cineduo_room_items';
const USER_MOVIES_KEY = 'cineduo_user_movies';
const SWIPES_KEY = 'cineduo_room_swipes';

export function movieKey(mediaType, tmdbId) {
  return `${mediaType}_${Number(tmdbId)}`;
}

export function loadLocalSession() {
  try {
    const raw = storageGet(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalSession(session) {
  if (!session) storageRemove(SESSION_KEY);
  else storageSet(SESSION_KEY, JSON.stringify(session));
}

export function loadLocalJson(key, fallback = []) {
  try {
    const raw = storageGet(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveLocalJson(key, val) {
  storageSet(key, JSON.stringify(val));
}

/**
 * Assicura una sessione Supabase Anonymous Auth (o ID locale in demo).
 */
export async function ensureAuthUser() {
  if (!hasSupabaseConfig || !supabase) {
    const existing = loadLocalSession();
    return existing?.user?.id || 'local-user-1';
  }
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData?.session?.user) return sessionData.session.user.id;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data.user.id;
}

/**
 * Crea una nuova stanza privata con codice invito e registra il creatore come owner.
 */
export async function createRoom({ roomName, displayName }) {
  const userId = await ensureAuthUser();
  const code = generateInviteCode(6);

  if (!hasSupabaseConfig || !supabase) {
    const session = {
      room: { id: `local-${code}`, name: roomName, invite_code: code, mode: 'couple' },
      user: { id: userId, display_name: displayName, color: 'sky', role: 'owner' },
      members: [
        { user_id: userId, display_name: displayName, color: 'sky', role: 'owner' },
      ],
    };
    const prevRooms = loadLocalJson(LOCAL_ROOMS_KEY, []);
    saveLocalJson(LOCAL_ROOMS_KEY, [session, ...prevRooms.filter((x) => x.room.id !== session.room.id)]);
    saveLocalSession(session);
    return session;
  }

  const { data: room, error: roomErr } = await supabase
    .from('rooms')
    .insert({ name: roomName, invite_code: code, created_by: userId, mode: 'couple' })
    .select()
    .single();
  if (roomErr) throw roomErr;

  const { error: memErr } = await supabase.from('room_members').insert({
    room_id: room.id,
    user_id: userId,
    display_name: displayName,
    color: 'sky',
    role: 'owner',
  });
  if (memErr) throw memErr;

  const session = {
    room,
    user: { id: userId, display_name: displayName, color: 'sky', role: 'owner' },
    members: [{ user_id: userId, display_name: displayName, color: 'sky', role: 'owner' }],
  };
  saveLocalSession(session);
  return session;
}

/**
 * Entra in una stanza esistente tramite codice invito.
 */
export async function joinRoomByCode({ inviteCode, displayName }) {
  const userId = await ensureAuthUser();
  const cleanCode = inviteCode.trim().toUpperCase();

  if (!hasSupabaseConfig || !supabase) {
    const session = {
      room: { id: `local-${cleanCode}`, name: `Room ${cleanCode}`, invite_code: cleanCode, mode: 'couple' },
      user: { id: userId, display_name: displayName, color: 'orange', role: 'member' },
      members: [{ user_id: userId, display_name: displayName, color: 'orange', role: 'member' }],
    };
    const prevRooms = loadLocalJson(LOCAL_ROOMS_KEY, []);
    saveLocalJson(LOCAL_ROOMS_KEY, [session, ...prevRooms.filter((x) => x.room.id !== session.room.id)]);
    saveLocalSession(session);
    return session;
  }

  const { data: room, error: joinErr } = await supabase.rpc('join_room_by_code', {
    p_invite_code: cleanCode,
    p_display_name: displayName,
  });
  if (joinErr || !room) {
    console.error('[CineDuo] join_room_by_code error:', joinErr);
    throw new Error(joinErr?.message || 'Codice invito non trovato.');
  }

  const { data: members } = await supabase
    .from('room_members')
    .select('*')
    .eq('room_id', room.id);

  const session = {
    room,
    user: { id: userId, display_name: displayName, color: 'orange', role: 'member' },
    members: members || [],
  };
  saveLocalSession(session);
  return session;
}

/**
 * Elenca tutte le stanze di cui fa parte l'utente attivo (con i membri di ciascuna stanza).
 */
export async function listMyRooms(userId) {
  if (!userId) return [];

  if (!hasSupabaseConfig || !supabase || String(userId).startsWith('local-')) {
    const list = loadLocalJson(LOCAL_ROOMS_KEY, []);
    return list.map((s) => ({
      room: s.room,
      myMember: s.user,
      members: s.members || [],
    }));
  }

  const { data: memberships, error } = await supabase
    .from('room_members')
    .select('room_id, display_name, color, role, rooms(*)')
    .eq('user_id', userId);

  if (error || !memberships?.length) return [];

  const roomIds = memberships.map((m) => m.room_id);
  const { data: allMembers } = await supabase
    .from('room_members')
    .select('*')
    .in('room_id', roomIds);

  return memberships
    .filter((m) => m.rooms)
    .map((m) => ({
      room: m.rooms,
      myMember: {
        id: userId,
        display_name: m.display_name,
        color: m.color,
        role: m.role,
      },
      members: (allMembers || []).filter((mem) => mem.room_id === m.room_id),
    }));
}

/**
 * Cambia stanza attiva senza perdere le altre né fare logout.
 */
export function switchActiveRoom(entry) {
  const session = {
    room: entry.room,
    user: entry.myMember,
    members: entry.members || [],
  };
  saveLocalSession(session);
  return session;
}

/**
 * Carica e sottoscrive in tempo reale tutti i dati della stanza + user_movies dei membri.
 */
export function subscribeRoomData(roomId, onData, onStatus, currentUser, onPresence) {
  if (!hasSupabaseConfig || !supabase || !roomId || String(roomId).startsWith('local-')) {
    onData({
      roomItems: loadLocalJson(ROOM_ITEMS_KEY, []),
      userMovies: loadLocalJson(USER_MOVIES_KEY, []),
      swipes: loadLocalJson(SWIPES_KEY, []),
    });
    onPresence?.([]);
    onStatus({ mode: 'local', label: 'Demo locale' });
    return () => {};
  }

  let cancelled = false;
  onStatus({ mode: 'connecting', label: 'Sync…' });

  async function refresh() {
    const [ri, um, sw, mem] = await Promise.all([
      supabase.from('room_items').select('*').eq('room_id', roomId),
      supabase.from('user_movies').select('*'),
      supabase.from('room_swipes').select('*').eq('room_id', roomId),
      supabase.from('room_members').select('*').eq('room_id', roomId),
    ]);
    if (cancelled) return;
    if (ri.error || um.error || sw.error) {
      onStatus({ mode: 'error', label: 'Errore sync' });
      return;
    }
    onData({
      roomItems: ri.data || [],
      userMovies: um.data || [],
      swipes: sw.data || [],
      members: mem.data || [],
    });
    onStatus({ mode: 'cloud', label: 'Cloud live' });
  }

  refresh();

  const ch = supabase
    .channel(`cineduo-room-${roomId}`, {
      config: { presence: { key: currentUser?.id || 'anon' } },
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'room_items', filter: `room_id=eq.${roomId}` }, refresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'room_swipes', filter: `room_id=eq.${roomId}` }, refresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_movies' }, refresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${roomId}` }, refresh)
    .on('presence', { event: 'sync' }, () => {
      if (cancelled || !onPresence) return;
      const state = ch.presenceState();
      const ids = Object.keys(state || {});
      onPresence(ids);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED' && currentUser?.id) {
        try {
          await ch.track({
            user_id: currentUser.id,
            display_name: currentUser.display_name || '',
            online_at: new Date().toISOString(),
          });
        } catch {
          // Presence opzionale: ignora eventuali errori transitori
        }
      }
    });

  return () => {
    cancelled = true;
    supabase.removeChannel(ch);
  };
}

export async function upsertRoomItem(roomId, userId, media, patch = {}) {
  const id = `${roomId}_${media.media_type}_${Number(media.tmdb_id)}`;
  const row = {
    id,
    room_id: roomId,
    tmdb_id: Number(media.tmdb_id),
    media_type: media.media_type,
    title: media.title,
    year: media.year || '',
    poster_path: media.poster_path || null,
    watchlist: Boolean(patch.watchlist),
    shared_note: patch.shared_note || '',
    shared_comment: patch.shared_comment || '',
    added_by: userId,
    updated_at: Date.now(),
  };

  if (!hasSupabaseConfig || !supabase || String(roomId).startsWith('local-')) {
    const prev = loadLocalJson(ROOM_ITEMS_KEY, []);
    const next = [row, ...prev.filter((x) => x.id !== id)];
    saveLocalJson(ROOM_ITEMS_KEY, next);
    return row;
  }

  const { error } = await supabase.from('room_items').upsert(row, { onConflict: 'id' });
  if (error) throw error;
  return row;
}

export async function upsertUserMovie(userId, media, patch = {}) {
  const row = {
    user_id: userId,
    tmdb_id: Number(media.tmdb_id),
    media_type: media.media_type,
    watched: Boolean(patch.watched),
    rating: patch.rating ? Number(patch.rating) : null,
    personal_note: patch.personal_note || '',
    personal_comment: patch.personal_comment || '',
    updated_at: new Date().toISOString(),
  };

  if (!hasSupabaseConfig || !supabase || String(userId).startsWith('local-')) {
    const prev = loadLocalJson(USER_MOVIES_KEY, []);
    const next = [
      row,
      ...prev.filter(
        (x) => !(x.user_id === userId && x.media_type === row.media_type && Number(x.tmdb_id) === row.tmdb_id)
      ),
    ];
    saveLocalJson(USER_MOVIES_KEY, next);
    return row;
  }

  const { error } = await supabase
    .from('user_movies')
    .upsert(row, { onConflict: 'user_id,media_type,tmdb_id' });
  if (error) throw error;
  return row;
}

export async function upsertRoomSwipe(roomId, userId, mode, media, vote) {
  const id = `${roomId}_${userId}_${mode}_${media.media_type}_${Number(media.tmdb_id)}`;
  const row = {
    id,
    room_id: roomId,
    user_id: userId,
    mode,
    tmdb_id: Number(media.tmdb_id),
    media_type: media.media_type,
    vote,
    title: media.title,
    year: media.year || '',
    poster_path: media.poster_path || null,
    updated_at: Date.now(),
  };

  if (!hasSupabaseConfig || !supabase || String(roomId).startsWith('local-')) {
    const prev = loadLocalJson(SWIPES_KEY, []);
    const next = [row, ...prev.filter((x) => x.id !== id)];
    saveLocalJson(SWIPES_KEY, next);
    return row;
  }

  const { error } = await supabase.from('room_swipes').upsert(row, { onConflict: 'id' });
  if (error) throw error;
  return row;
}

export async function deleteRoomSwipe(roomId, userId, mode, mediaType, tmdbId) {
  const id = `${roomId}_${userId}_${mode}_${mediaType}_${Number(tmdbId)}`;

  if (!hasSupabaseConfig || !supabase || String(roomId).startsWith('local-')) {
    const prev = loadLocalJson(SWIPES_KEY, []);
    saveLocalJson(
      SWIPES_KEY,
      prev.filter((x) => x.id !== id)
    );
    return id;
  }

  const { error } = await supabase.from('room_swipes').delete().eq('id', id);
  if (error) throw error;
  return id;
}

export async function clearRoomSwipesByMode(roomId, mode) {
  if (!hasSupabaseConfig || !supabase || String(roomId).startsWith('local-')) {
    const prev = loadLocalJson(SWIPES_KEY, []);
    saveLocalJson(
      SWIPES_KEY,
      prev.filter((x) => !(x.room_id === roomId && x.mode === mode))
    );
    return;
  }

  const { error } = await supabase
    .from('room_swipes')
    .delete()
    .eq('room_id', roomId)
    .eq('mode', mode);
  if (error) throw error;
}

/**
 * Importa il file JSON `v2` esportato da CineMatch privato (sia personale che backup stanza!).
 */
export async function importV2Json(session, parsed) {
  if (!parsed) throw new Error('JSON vuoto.');
  const userId = session.user.id;
  const roomId = session.room.id;
  let count = 0;

  if (Array.isArray(parsed.user_movies)) {
    for (const um of parsed.user_movies) {
      if (!um?.tmdb_id || !um?.media_type) continue;
      // Nel file personale importa tutto sul profilo attivo; nel file stanza importa i propri o legacy_id='claudio'
      if (parsed.export_type === 'personal' || um.legacy_user_id === 'claudio') {
        await upsertUserMovie(userId, um, {
          watched: um.watched,
          rating: um.rating,
          personal_note: um.personal_note || '',
          personal_comment: um.personal_comment || '',
        });
        count += 1;
      }
    }
  }

  if (Array.isArray(parsed.room_items)) {
    for (const ri of parsed.room_items) {
      if (!ri?.tmdb_id || !ri?.media_type) continue;
      await upsertRoomItem(roomId, userId, ri, {
        watchlist: ri.watchlist,
        shared_note: ri.shared_note || '',
        shared_comment: ri.shared_comment || '',
      });
    }
  }

  return count;
}
