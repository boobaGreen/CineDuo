import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, Plus, KeyRound, Film, Users } from 'lucide-react';

export default function RoomSwitcher({
  activeSession,
  myRooms = [],
  onSwitchRoom,
  onOpenCreate,
  onOpenJoin,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeRoomId = activeSession?.room?.id;
  const myUserId = activeSession?.user?.id;

  const listItems = myRooms.length
    ? myRooms
    : [
        {
          room: activeSession.room,
          myMember: activeSession.user,
          members: activeSession.members || [],
        },
      ];

  const menuContent = (
    <div className="w-full space-y-1">
      <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        Your rooms ({listItems.length})
      </div>

      <div className="max-h-64 space-y-1 overflow-y-auto">
        {listItems.map((entry) => {
          const isCurrent = entry.room.id === activeRoomId;
          const other = (entry.members || []).find((m) => m.user_id !== myUserId);
          return (
            <button
              key={entry.room.id}
              type="button"
              onClick={() => {
                setOpen(false);
                if (!isCurrent) onSwitchRoom(entry);
              }}
              className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                isCurrent
                  ? 'bg-amber-400/12 text-white'
                  : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    isCurrent
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-white/[0.06] text-zinc-400'
                  }`}
                >
                  <Users className="h-4 w-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="truncate font-display text-sm font-bold">{entry.room.name}</div>
                  <div className="truncate text-[11px] text-zinc-500">
                    {entry.myMember?.display_name || activeSession.user.display_name}
                    {other ? ` & ${other.display_name}` : ' · Waiting'}
                  </div>
                </div>
              </div>
              {isCurrent && <Check className="h-4 w-4 shrink-0 text-amber-300" />}
            </button>
          );
        })}
      </div>

      <div className="my-1.5 border-t border-white/[0.08]" />

      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onOpenCreate();
        }}
        className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.06] hover:text-white"
      >
        <Plus className="h-4 w-4 text-amber-300" />
        <span>Create new room</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onOpenJoin();
        }}
        className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.06] hover:text-white"
      >
        <KeyRound className="h-4 w-4 text-sky-300" />
        <span>Join with invite code</span>
      </button>
    </div>
  );

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="group flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition hover:bg-white/[0.06]"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-zinc-950">
          <Film className="h-5 w-5" />
        </span>
        <div className="leading-tight">
          <div className="flex items-center gap-1 font-display text-base font-bold text-white">
            <span className="max-w-[140px] truncate sm:max-w-[200px]">
              {activeSession.room.name}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-zinc-400 transition group-hover:text-white ${
                open ? 'rotate-180' : ''
              }`}
            />
          </div>
          <div className="text-[11px] text-zinc-400">
            CineDuo · {activeSession.user.display_name}
          </div>
        </div>
      </button>

      {/* Desktop popover */}
      {open && (
        <div className="animate-fade-in-up absolute left-0 top-full z-50 mt-2 hidden w-72 rounded-2xl border border-white/15 bg-[#141722] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.75)] md:block">
          {menuContent}
        </div>
      )}

      {/* Mobile bottom-sheet */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in-up w-full rounded-t-3xl border-t border-white/15 bg-[#141722] p-4 pb-8 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
            {menuContent}
          </div>
        </div>
      )}
    </div>
  );
}
