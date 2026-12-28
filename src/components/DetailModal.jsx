import React, { useEffect, useState } from 'react';
import { X, Eye, Bookmark, Play, Tv } from 'lucide-react';
import Poster from './Poster.jsx';
import StarRating from './StarRating.jsx';
import { getDetails, getExtras } from '../lib/tmdb.js';

export default function DetailModal({
  item,
  myMovie,
  partnerMovie,
  roomItem,
  myName,
  partnerName,
  onClose,
  onToggleWatched,
  onToggleWatchlist,
  onRate,
  onSavePersonalNotes,
  onSaveRoomNotes,
  onSearchPerson,
}) {
  const [details, setDetails] = useState(item);
  const [extras, setExtras] = useState({
    providers: [],
    rentProviders: [],
    providersLink: null,
    trailerKey: null,
  });
  const [showTrailer, setShowTrailer] = useState(false);

  const [personalNote, setPersonalNote] = useState(myMovie?.personal_note || '');
  const [personalComment, setPersonalComment] = useState(myMovie?.personal_comment || '');
  const [sharedNote, setSharedNote] = useState(roomItem?.shared_note || '');
  const [sharedComment, setSharedComment] = useState(roomItem?.shared_comment || '');

  useEffect(() => {
    setDetails(item);
    setExtras({ providers: [], rentProviders: [], providersLink: null, trailerKey: null });
    setShowTrailer(false);
    setPersonalNote(myMovie?.personal_note || '');
    setPersonalComment(myMovie?.personal_comment || '');
    setSharedNote(roomItem?.shared_note || '');
    setSharedComment(roomItem?.shared_comment || '');
    if (!item) return;

    let cancelled = false;
    getDetails(item.media_type, item.tmdb_id)
      .then((full) => {
        if (!cancelled && full) setDetails((prev) => ({ ...prev, ...full }));
      })
      .catch(() => {});

    getExtras(item.media_type, item.tmdb_id)
      .then((ex) => {
        if (!cancelled && ex) setExtras(ex);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [item?.media_type, item?.tmdb_id]);

  if (!item) return null;

  const myWatched = Boolean(myMovie?.watched);
  const partnerWatched = Boolean(partnerMovie?.watched);
  const both = myWatched && partnerWatched;
  const wl = Boolean(roomItem?.watchlist);

  const runtime = details?.runtime
    ? details.media_type === 'tv'
      ? `${details.runtime} min/ep`
      : `${details.runtime} min`
    : '';

  const activeProviders = extras.providers.length > 0 ? extras.providers : extras.rentProviders;
  const isRentOnly = extras.providers.length === 0 && extras.rentProviders.length > 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={details?.title || item.title}
        className="animate-fade-in-up relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#141722] shadow-[0_24px_70px_rgba(0,0,0,0.75)] md:grid-cols-[260px_1fr]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/70 text-zinc-200 hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center justify-center bg-[#0e1017] md:sticky md:top-0">
          <div className="aspect-[2/3] w-full max-w-[260px] md:max-w-none">
            <Poster item={details || item} />
          </div>
        </div>

        <div className="flex flex-col gap-4 p-6">
          <div>
            <h2 className="pr-8 font-display text-2xl font-bold leading-tight text-white">
              {details?.title || item.title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span>{item.media_type === 'tv' ? 'TV Series' : 'Movie'}</span>
              {details?.year && <span>• {details.year}</span>}
              {runtime && <span>• {runtime}</span>}
              {details?.vote_average > 0 && (
                <span className="font-semibold text-amber-400">• ★ {details.vote_average}</span>
              )}
            </div>
            {details?.genres?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {details.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-zinc-300"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">
            {details?.overview || '—'}
          </p>

          {/* Credits (clickable) */}
          {(details?.directors?.length > 0 || details?.composers?.length > 0 || details?.cast?.length > 0) && (
            <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-3 text-xs">
              {details?.directors?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-400">
                    {item.media_type === 'tv' ? 'Creator:' : 'Director:'}
                  </span>
                  {details.directors.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onSearchPerson?.(name)}
                      className="cursor-pointer rounded-md bg-white/[0.05] px-1.5 py-0.5 font-medium text-amber-200 hover:bg-amber-400/20"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              {details?.composers?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-400">Music:</span>
                  {details.composers.map((name) => (
                    <span key={name} className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-zinc-300">
                      {name}
                    </span>
                  ))}
                </div>
              )}
              {details?.cast?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-400">Cast:</span>
                  {details.cast.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onSearchPerson?.(name)}
                      className="cursor-pointer rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-200 hover:border-amber-400/40 hover:text-amber-200"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Streaming + Trailer */}
          {(activeProviders.length > 0 || extras.trailerKey) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
              {activeProviders.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
                    <Tv className="h-3.5 w-3.5" />
                    {isRentOnly ? 'Rent:' : 'Stream:'}
                  </span>
                  {activeProviders.map((p) => (
                    <a
                      key={p.id}
                      href={extras.providersLink || '#'}
                      target="_blank"
                      rel="noreferrer"
                      title={p.name}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-1.5 py-1 text-[11px] text-zinc-200 hover:border-amber-400/40"
                    >
                      {p.logo && <img src={p.logo} alt={p.name} className="h-5 w-5 rounded-md" />}
                      <span className="hidden sm:inline">{p.name}</span>
                    </a>
                  ))}
                </div>
              ) : (
                <span className="text-[11px] text-zinc-500">—</span>
              )}

              {extras.trailerKey && (
                <button
                  type="button"
                  onClick={() => setShowTrailer((s) => !s)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-400/25"
                >
                  <Play className="h-3.5 w-3.5 fill-amber-300" />
                  {showTrailer ? 'Hide trailer' : 'Trailer'}
                </button>
              )}
            </div>
          )}

          {showTrailer && extras.trailerKey && (
            <div className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${extras.trailerKey}?autoplay=1&rel=0`}
                title={`Trailer: ${details?.title || item.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onToggleWatched(details || item)}
              className={`cursor-pointer rounded-xl border px-2 py-2.5 text-center transition ${
                both
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : myWatched
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300'
              }`}
            >
              <div className="truncate text-xs font-bold">{myName}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] opacity-85">
                {myWatched && <Eye className="h-3 w-3" />}
                <span>{myWatched ? 'Seen' : 'Unseen'}</span>
              </div>
            </button>

            <div
              className={`rounded-xl border px-2 py-2.5 text-center ${
                both
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : partnerWatched
                  ? 'border-orange-400/40 bg-orange-500/15 text-orange-200'
                  : 'border-white/[0.08] bg-white/[0.02] text-zinc-400'
              }`}
            >
              <div className="truncate text-xs font-bold">{partnerName || 'Partner'}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] opacity-85">
                {partnerWatched && <Eye className="h-3 w-3" />}
                <span>{partnerWatched ? 'Seen' : 'Unseen'}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleWatchlist(details || item)}
              className={`cursor-pointer rounded-xl border px-2 py-2.5 text-center transition ${
                wl
                  ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300'
              }`}
            >
              <div className="text-xs font-bold">List</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] opacity-85">
                <Bookmark className={`h-3 w-3 ${wl ? 'fill-amber-300' : ''}`} />
                <span>{wl ? 'Saved' : 'Save'}</span>
              </div>
            </button>
          </div>

          {/* Dual ratings */}
          <div className="grid grid-cols-2 gap-2.5">
            <StarRating
              label={`${myName} (you)`}
              value={myMovie?.rating || 0}
              onChange={(val) => onRate(details || item, val)}
            />
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-2.5 py-2">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {partnerName || 'Partner'}
              </div>
              <div className="text-sm font-bold text-amber-300">
                {partnerMovie?.rating ? `★ ${partnerMovie.rating} / 5` : '—'}
              </div>
            </div>
          </div>

          {/* Personal note vs Shared Room note */}
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-sky-300">
                Personal note ({myName})
              </label>
              <textarea
                rows={2}
                value={personalNote}
                onChange={(e) => setPersonalNote(e.target.value)}
                onBlur={() =>
                  onSavePersonalNotes(details || item, {
                    personal_note: personalNote.trim(),
                    personal_comment: personalComment.trim(),
                  })
                }
                placeholder="Private/portable note…"
                className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-sky-400/60"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-amber-300">
                Room note (shared)
              </label>
              <textarea
                rows={2}
                value={sharedNote}
                onChange={(e) => setSharedNote(e.target.value)}
                onBlur={() =>
                  onSaveRoomNotes(details || item, {
                    shared_note: sharedNote.trim(),
                    shared_comment: sharedComment.trim(),
                  })
                }
                placeholder="Note for this room…"
                className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-amber-400/60"
              />
            </div>
          </div>

          {(myWatched || partnerWatched) && (
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-sky-300">
                  My review ({myName})
                </label>
                <textarea
                  rows={2}
                  value={personalComment}
                  onChange={(e) => setPersonalComment(e.target.value)}
                  onBlur={() =>
                    onSavePersonalNotes(details || item, {
                      personal_note: personalNote.trim(),
                      personal_comment: personalComment.trim(),
                    })
                  }
                  placeholder="Your personal takeaway…"
                  className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-sky-400/60"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-amber-300">
                  Room memory (shared)
                </label>
                <textarea
                  rows={2}
                  value={sharedComment}
                  onChange={(e) => setSharedComment(e.target.value)}
                  onBlur={() =>
                    onSaveRoomNotes(details || item, {
                      shared_note: sharedNote.trim(),
                      shared_comment: sharedComment.trim(),
                    })
                  }
                  placeholder="Shared memory for this room…"
                  className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-100 outline-none focus:border-amber-400/60"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
