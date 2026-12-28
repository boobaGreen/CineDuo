import React, { useState } from 'react';
import { Film, Heart, Users, Sparkles, ArrowRight, KeyRound } from 'lucide-react';
import { hasSupabaseConfig } from './lib/supabase.js';

export default function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'create' | 'join'
  const [roomName, setRoomName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [notice, setNotice] = useState('');

  const handleCreate = (e) => {
    e.preventDefault();
    if (!hasSupabaseConfig) {
      setNotice('Configura VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY per attivare la creazione delle stanze.');
      return;
    }
    setNotice('Base pronta! Nel prossimo passo colleghiamo Supabase Auth (Anonymous / Magic Link) alla tabella rooms.');
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!hasSupabaseConfig) {
      setNotice('Configura VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY per attivare l’ingresso con codice invito.');
      return;
    }
    setNotice(`Codice ${inviteCode.toUpperCase()} pronto da verificare via Supabase.`);
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0b0c10]">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed -right-32 -top-40 h-[440px] w-[440px] rounded-full bg-amber-400/20 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-44 -left-36 h-[480px] w-[480px] rounded-full bg-sky-600/20 blur-[130px]" />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <button
          type="button"
          onClick={() => {
            setView('landing');
            setNotice('');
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

        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-zinc-400">
          Public Beta · Fase 1
        </span>
      </header>

      {/* Main */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-8">
        {view === 'landing' && (
          <div className="animate-fade-in-up grid w-full gap-10 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Heart className="h-3 w-3 fill-amber-300" /> Per coppie
              </span>
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
                La sala cinema privata <span className="text-amber-300">per due</span>.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">
                Basta passare mezz&apos;ora alle 21:30 a scegliere cosa guardare. Watchlist condivisa, stato incrociato (nuovo, visto da uno, visto da entrambi), doppio voto e <strong>Match serale</strong> — zero pubblicità.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setView('create');
                    setNotice('');
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-105 active:scale-95"
                >
                  <span>Crea la tua stanza</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('join');
                    setNotice('');
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/[0.12]"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Ho un codice invito</span>
                </button>
              </div>
            </div>

            <div className="grid gap-3">
              {[
                {
                  icon: Sparkles,
                  title: 'Archivio personale portabile',
                  desc: 'I tuoi visti, voti e note personali ti seguono in qualsiasi stanza o coppia.',
                },
                {
                  icon: Heart,
                  title: 'Match in tempo reale',
                  desc: 'Voto segreto su Stasera quale? o su Scopri nuovi — appena entrambi dite Sì, è Match!',
                },
                {
                  icon: Users,
                  title: 'Stanze private con codice',
                  desc: 'Genera un link invito per WhatsApp e sincronizzatevi subito su iPhone e Android.',
                },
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
              {view === 'create' ? 'Crea la vostra stanza' : 'Entra con codice invito'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              {view === 'create'
                ? 'Scegli il tuo nome e dai un nome al vostro spazio privato.'
                : 'Incolla il codice a 6 caratteri condiviso dal tuo partner.'}
            </p>

            <form onSubmit={view === 'create' ? handleCreate : handleJoin} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Il tuo nome</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Es. Marco"
                  className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/60"
                />
              </div>

              {view === 'create' ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Nome della stanza</label>
                  <input
                    type="text"
                    required
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Es. Casa Marco & Sara"
                    className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400/60"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Codice invito</label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="Es. 7K4P9M"
                    className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 font-mono text-sm uppercase tracking-widest text-white outline-none focus:border-amber-400/60"
                  />
                </div>
              )}

              {notice && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                  {notice}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setView('landing');
                    setNotice('');
                  }}
                  className="cursor-pointer rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/[0.06]"
                >
                  Indietro
                </button>
                <button
                  type="submit"
                  className="flex-1 cursor-pointer rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950"
                >
                  {view === 'create' ? 'Crea stanza' : 'Entra nella stanza'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Footer con attribuzione TMDB obbligatoria */}
      <footer className="relative z-10 mx-auto w-full max-w-5xl px-5 py-6 text-center text-[11px] text-zinc-500">
        CineDuo · This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </div>
  );
}
