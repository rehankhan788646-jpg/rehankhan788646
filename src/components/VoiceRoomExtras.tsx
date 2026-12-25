import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Flame,
  Gift,
  Lock,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  PresenceUser,
  RoomCategory,
  RoomMode,
  RoomPkState,
  RoomRedPacket,
  UserProfile,
  VoiceRoom,
} from '../types';
import { Avatar } from './Avatar';
import { sound } from '../lib/sound';
import { compressImageToDataUrl } from '../lib/imageCompress';

const BG_THEMES = [
  { id: 'dynamic', label: 'Dynamic', swatch: 'from-cyan-600 via-blue-700 to-indigo-900' },
  { id: 'midnight', label: 'Midnight', swatch: 'from-slate-900 via-indigo-950 to-slate-950' },
  { id: 'ocean', label: 'Ocean', swatch: 'from-teal-600 via-cyan-800 to-slate-900' },
  { id: 'royal', label: 'Royal', swatch: 'from-purple-700 via-fuchsia-800 to-slate-950' },
  { id: 'sunset', label: 'Sunset', swatch: 'from-rose-600 via-orange-700 to-slate-950' },
] as const;

/* ==================== 1. FULL ROOM SETTINGS SHEET ==================== */
export function RoomSettingsSheet({
  open,
  onClose,
  room,
  canModerate,
  isOwner,
  shortCode,
  onSaveSettings,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  room: VoiceRoom;
  canModerate: boolean;
  isOwner: boolean;
  shortCode: string;
  onSaveSettings: (patch: Record<string, unknown>) => void;
  onToast?: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<'title' | 'announcement' | 'password' | 'fee' | null>(null);
  const [draft, setDraft] = useState('');
  const [subPanel, setSubPanel] = useState<'bg' | 'mode' | 'tag' | 'admin' | 'log' | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!canModerate) {
      onToast?.('Only the room owner or admin can change the room DP.');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file, 512, 0.8);
      onSaveSettings({ coverUrl: dataUrl });
      onToast?.('Room DP updated!');
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Could not upload room DP.');
    }
  };

  const Toggle = ({
    value,
    onToggle,
    disabled,
  }: {
    value: boolean;
    onToggle: () => void;
    disabled?: boolean;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      disabled={disabled}
      onClick={() => {
        if (disabled) {
          onToast?.('Only the room owner or admin can change this.');
          return;
        }
        sound.tap();
        onToggle();
      }}
      className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50 ${
        value ? 'bg-cyan-400' : 'bg-slate-200'
      }`}
    >
      <span
        className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
          value ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  const openEditor = (field: 'title' | 'announcement' | 'password' | 'fee', initial: string) => {
    if (!canModerate) {
      onToast?.('Only the room owner or admin can edit settings.');
      return;
    }
    setDraft(initial);
    setEditing(field);
  };

  const commitEditor = () => {
    if (editing === 'title' && draft.trim().length >= 2) {
      onSaveSettings({ title: draft.trim().slice(0, 60) });
      onToast?.('Room title updated');
    } else if (editing === 'announcement') {
      onSaveSettings({ announcement: draft.trim().slice(0, 160) });
      onToast?.('Announcement updated');
    } else if (editing === 'password') {
      const clean = draft.replace(/\D/g, '').slice(0, 6);
      if (clean.length < 4) {
        onToast?.('Enter a 4–6 digit PIN');
        return;
      }
      onSaveSettings({ passwordEnabled: true, password: clean });
      onToast?.('Room password updated');
    } else if (editing === 'fee') {
      onSaveSettings({ membershipFee: Math.max(0, Math.min(50000, Number(draft) || 0)) });
      onToast?.('Membership fee updated');
    }
    setEditing(null);
  };

  const modeLabel =
    room.mode === 'auction'
      ? 'Auction'
      : room.mode === 'video'
      ? 'Video'
      : room.mode === 'games'
      ? 'Games'
      : 'Normal';
  const tagLabel =
    room.category === 'party'
      ? 'Friends'
      : room.category === 'music'
      ? 'Music'
      : room.category === 'game'
      ? 'Game'
      : 'Chats';
  const bgLabel = BG_THEMES.find((b) => b.id === (room.backgroundTheme || 'dynamic'))?.label || 'Dynamic';

  return (
    <div className="fixed inset-0 z-50 bg-[#f6f7fb] text-slate-900 flex flex-col">
      <header className="h-14 px-3 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </button>
        <h2 className="font-display font-extrabold text-[17px]">Settings</h2>
        <div className="w-10" />
      </header>

      <div className="flex-1 overflow-y-auto pb-10 space-y-2.5">
        <section className="bg-white divide-y divide-slate-100">
          <button
            type="button"
            onClick={() => openEditor('title', room.title)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer text-left"
          >
            <span className="font-medium text-[15px]">Title</span>
            <span className="flex items-center gap-1.5 text-sm text-slate-500 max-w-[60%]">
              <span className="truncate font-semibold text-slate-800">{room.title}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </span>
          </button>

          <div className="w-full px-5 py-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="font-medium text-[15px]">Room DP / Cover</p>
              <p className="text-[11px] text-slate-400">Upload a photo for this voice room</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverPick}
                className="hidden"
              />
              {room.coverUrl && canModerate && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveSettings({ coverUrl: '' });
                    onToast?.('Room DP removed');
                  }}
                  aria-label="Remove room DP"
                  className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!canModerate) {
                    onToast?.('Only the room owner or admin can change the room DP.');
                    return;
                  }
                  coverInputRef.current?.click();
                }}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <span className={`relative w-11 h-11 rounded-2xl bg-gradient-to-br ${room.themeColor} flex items-center justify-center text-lg overflow-hidden shadow-xs ring-1 ring-slate-200`}>
                  {room.coverUrl ? (
                    <img src={room.coverUrl} alt={room.title} className="w-full h-full object-cover" />
                  ) : (
                    <span>{room.category === 'music' ? '🎧' : room.category === 'game' ? '🎮' : '🎙️'}</span>
                  )}
                  <span className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera className="w-4 h-4 text-white" />
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openEditor('announcement', room.announcement)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer text-left"
          >
            <div>
              <p className="font-medium text-[15px]">Announcement</p>
              <p className="text-xs text-slate-400 truncate max-w-[240px] mt-0.5">
                {room.announcement || 'Welcome! Say hello.'}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setSubPanel((s) => (s === 'mode' ? null : 'mode'))}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer text-left"
          >
            <span className="font-medium text-[15px]">Room Mode</span>
            <span className="flex items-center gap-1.5 text-sm text-slate-500">
              {modeLabel}
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {subPanel === 'mode' && (
            <div className="px-5 py-3 bg-slate-50 grid grid-cols-4 gap-2">
              {(['normal', 'auction', 'video', 'games'] as RoomMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    if (!canModerate) return onToast?.('Owner or admin only');
                    onSaveSettings({ mode: m });
                    setSubPanel(null);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold capitalize cursor-pointer border ${
                    (room.mode || 'normal') === m
                      ? 'border-cyan-500 bg-cyan-50 text-cyan-600'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSubPanel((s) => (s === 'tag' ? null : 'tag'))}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer text-left"
          >
            <span className="font-medium text-[15px]">Room Tag</span>
            <span className="flex items-center gap-1.5 text-sm text-slate-500">
              {tagLabel}
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {subPanel === 'tag' && (
            <div className="px-5 py-3 bg-slate-50 grid grid-cols-4 gap-2">
              {(
                [
                  { id: 'party', label: 'Friends' },
                  { id: 'music', label: 'Music' },
                  { id: 'game', label: 'Game' },
                  { id: 'chill', label: 'Chats' },
                ] as Array<{ id: RoomCategory; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (!canModerate) return onToast?.('Owner or admin only');
                    onSaveSettings({ category: t.id });
                    setSubPanel(null);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer border ${
                    room.category === t.id
                      ? 'border-cyan-500 bg-cyan-50 text-cyan-600'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSubPanel((s) => (s === 'bg' ? null : 'bg'))}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer text-left"
          >
            <span className="font-medium text-[15px]">Room Background</span>
            <span className="flex items-center gap-1.5 text-sm text-slate-500">
              {bgLabel}
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {subPanel === 'bg' && (
            <div className="px-5 py-3 bg-slate-50 grid grid-cols-5 gap-2">
              {BG_THEMES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    if (!canModerate) return onToast?.('Owner or admin only');
                    onSaveSettings({ backgroundTheme: b.id });
                    setSubPanel(null);
                  }}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${b.swatch} ${
                      (room.backgroundTheme || 'dynamic') === b.id ? 'ring-2 ring-cyan-500 ring-offset-2' : ''
                    }`}
                  />
                  <span className="text-[10px] font-semibold text-slate-600">{b.label}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white divide-y divide-slate-100">
          <div className="px-5 py-4 flex items-center justify-between">
            <span className="font-medium text-[15px]">Partner Seat</span>
            <Toggle
              value={room.partnerSeatEnabled !== false}
              disabled={!canModerate}
              onToggle={() => onSaveSettings({ partnerSeatEnabled: room.partnerSeatEnabled === false })}
            />
          </div>
          <div className="px-5 py-4 flex items-center justify-between">
            <span className="font-medium text-[15px]">High Quality Mode</span>
            <Toggle
              value={room.highQuality !== false}
              disabled={!canModerate}
              onToggle={() => onSaveSettings({ highQuality: room.highQuality === false })}
            />
          </div>
          <div className="px-5 py-4 flex items-center justify-between">
            <span className="font-medium text-[15px]">Ban Text Chatting</span>
            <Toggle
              value={Boolean(room.banText)}
              disabled={!canModerate}
              onToggle={() => onSaveSettings({ banText: !room.banText })}
            />
          </div>
          <div className="px-5 py-4 flex items-center justify-between">
            <span className="font-medium text-[15px]">Ban Photo Chatting</span>
            <Toggle
              value={Boolean(room.banPhoto)}
              disabled={!canModerate}
              onToggle={() => onSaveSettings({ banPhoto: !room.banPhoto })}
            />
          </div>
          <div className="px-5 py-4 flex items-center justify-between">
            <span className="font-medium text-[15px]">Ban Red Packet</span>
            <Toggle
              value={Boolean(room.banRedPacket)}
              disabled={!canModerate}
              onToggle={() => onSaveSettings({ banRedPacket: !room.banRedPacket })}
            />
          </div>
        </section>

        <section className="bg-white divide-y divide-slate-100">
          <div className="px-5 py-4 flex items-center justify-between">
            <span className="font-medium text-[15px]">Password</span>
            <Toggle
              value={Boolean(room.hasPassword)}
              disabled={!canModerate}
              onToggle={() => {
                if (room.hasPassword) {
                  onSaveSettings({ passwordEnabled: false });
                  onToast?.('Room password removed');
                } else {
                  openEditor('password', '');
                }
              }}
            />
          </div>
          {room.hasPassword && (
            <button
              type="button"
              onClick={() => openEditor('password', '')}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer"
            >
              <span className="text-[15px] text-slate-600 inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-amber-500" /> Change Password
              </span>
              <span className="text-sm text-slate-400 inline-flex items-center gap-1">
                •••• <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          )}
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-[15px]">Manage event</p>
              <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                Room admins can create and manage room events when enabled.
              </p>
            </div>
            <Toggle
              value={Boolean(room.manageEvent)}
              disabled={!isOwner}
              onToggle={() => onSaveSettings({ manageEvent: !room.manageEvent })}
            />
          </div>
        </section>

        <section className="bg-white divide-y divide-slate-100">
          <button
            type="button"
            onClick={() => openEditor('fee', String(room.membershipFee || 0))}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="font-medium text-[15px]">Membership Fees</span>
            <span className="text-sm text-slate-500 inline-flex items-center gap-1">
              {room.membershipFee ? `${room.membershipFee} Gold` : 'Free'}
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubPanel((s) => (s === 'admin' ? null : 'admin'))}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="font-medium text-[15px]">Admin</span>
            <span className="text-sm text-slate-500 inline-flex items-center gap-1">
              {room.moderatorIds.length}
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
          {subPanel === 'admin' && (
            <div className="px-5 py-3 bg-slate-50 text-xs text-slate-600">
              {room.moderatorIds.length === 0
                ? 'Tap any seated member in the room to promote them to Admin.'
                : `${room.moderatorIds.length} active admin(s) assigned.`}
            </div>
          )}
          <div className="px-5 py-4 flex items-center justify-between">
            <span className="font-medium text-[15px]">Blocklist / Muted</span>
            <span className="text-sm text-slate-400 tabular-nums">{room.mutedUserIds.length}</span>
          </div>
          <button
            type="button"
            onClick={() => setSubPanel((s) => (s === 'log' ? null : 'log'))}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="font-medium text-[15px]">Operation Record</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          {subPanel === 'log' && (
            <div className="px-5 py-3 bg-slate-50 space-y-1.5 max-h-40 overflow-y-auto">
              {(room.operationLog || []).length === 0 ? (
                <p className="text-xs text-slate-400">No recent moderation actions yet.</p>
              ) : (
                (room.operationLog || []).slice(0, 10).map((entry) => (
                  <p key={entry.id} className="text-xs text-slate-600">
                    <strong className="text-slate-800">{entry.actor}</strong>: {entry.action}
                  </p>
                ))
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(`I${shortCode}`).catch(() => {});
              onToast?.(`Room ID I${shortCode} copied!`);
            }}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
          >
            <span className="font-medium text-[15px]">Room ID</span>
            <span className="text-sm font-semibold text-cyan-600 inline-flex items-center gap-1.5 tabular-nums">
              I{shortCode} <Copy className="w-3.5 h-3.5" />
            </span>
          </button>
        </section>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xs bg-white rounded-3xl p-5 space-y-3.5 shadow-2xl">
            <h3 className="font-display font-bold text-base capitalize">Edit {editing}</h3>
            <input
              type={editing === 'fee' ? 'number' : editing === 'password' ? 'tel' : 'text'}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={editing === 'password' ? 'Enter 4–6 digit PIN' : ''}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitEditor}
                className="flex-1 py-2.5 rounded-xl bg-cyan-500 text-white text-xs font-bold cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 2. ROOM RANKING SHEET (Online | Members | Contribution) ==================== */
export function RoomRankingSheet({
  open,
  onClose,
  room,
  profile,
  presence,
}: {
  open: boolean;
  onClose: () => void;
  room: VoiceRoom;
  profile: UserProfile;
  presence: PresenceUser[];
}) {
  const [tab, setTab] = useState<'online' | 'members' | 'contribution'>('contribution');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'total'>('total');

  const onlineList = useMemo(() => {
    const inRoom = presence.filter((p) => p.currentRoomId === room.id);
    if (inRoom.length > 0) return inRoom;
    return [
      {
        uid: profile.uid,
        displayName: profile.displayName,
        handle: profile.handle,
        avatarEmoji: profile.avatarEmoji,
        avatarColor: profile.avatarColor,
        avatarPhotoUrl: profile.avatarPhotoUrl,
        level: profile.level,
        country: profile.country,
        bio: profile.bio,
        rankingScore: profile.rankingScore,
        wins: profile.wins,
        online: true,
      },
    ];
  }, [presence, room.id, profile]);

  const membersList = useMemo(() => {
    const ids = Array.from(new Set([room.ownerId, ...(room.memberIds || [])]));
    return ids.map((uid) => {
      const p = presence.find((x) => x.uid === uid);
      const s = room.seats.find((x) => x.userId === uid);
      return {
        uid,
        name: uid === profile.uid ? profile.displayName : s?.displayName || p?.displayName || (uid === room.ownerId ? room.ownerName : 'Member'),
        emoji: uid === profile.uid ? profile.avatarEmoji : s?.avatarEmoji || p?.avatarEmoji || '👤',
        color: uid === profile.uid ? profile.avatarColor : s?.avatarColor || p?.avatarColor || '#0ea5e9',
        photoUrl: uid === profile.uid ? profile.avatarPhotoUrl : s?.avatarPhotoUrl || p?.avatarPhotoUrl,
        role: uid === room.ownerId ? 'Owner' : room.moderatorIds.includes(uid) ? 'Admin' : 'Member',
      };
    });
  }, [room, presence, profile]);

  const contribList = useMemo(() => {
    const list = Object.values(room.contributions || {});
    return [...list].sort((a, b) => b.total - a.total);
  }, [room.contributions]);

  const myContrib = room.contributions?.[profile.uid]?.total || 0;
  const myRankIdx = contribList.findIndex((c) => c.uid === profile.uid);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white text-slate-900 rounded-t-[28px] max-h-[78vh] flex flex-col overflow-hidden animate-soft-pop"
      >
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {(
              [
                { id: 'online', label: `Online (${Math.max(1, onlineList.length)})` },
                { id: 'members', label: `Members (${membersList.length})` },
                { id: 'contribution', label: 'Contribution' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`font-display text-sm pb-1 border-b-2 cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'font-extrabold text-slate-900 border-cyan-500'
                    : 'font-semibold text-slate-400 border-transparent'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        {tab === 'contribution' && (
          <div className="px-5 py-2.5 flex items-center gap-2 border-b border-slate-50">
            {(['daily', 'weekly', 'total'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3.5 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  period === p ? 'bg-cyan-50 text-cyan-600' : 'text-slate-400 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5">
          {tab === 'online' &&
            onlineList.map((u) => (
              <div key={u.uid} className="flex items-center gap-3 py-1.5">
                <Avatar name={u.displayName} emoji={u.avatarEmoji} color={u.avatarColor} photoUrl={u.avatarPhotoUrl} size="sm" online />
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-sm truncate">{u.displayName}</p>
                  <p className="text-[11px] text-slate-400">Lv.{u.level}</p>
                </div>
                <span className="text-[11px] font-bold text-emerald-500">Live</span>
              </div>
            ))}

          {tab === 'members' &&
            membersList.map((m) => (
              <div key={m.uid} className="flex items-center gap-3 py-1.5">
                <Avatar name={m.name} emoji={m.emoji} color={m.color} photoUrl={m.photoUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-sm truncate">{m.name}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  m.role === 'Owner' ? 'bg-amber-100 text-amber-600' : m.role === 'Admin' ? 'bg-sky-50 text-sky-600' : 'bg-slate-100 text-slate-500'
                }`}>
                  {m.role}
                </span>
              </div>
            ))}

          {tab === 'contribution' &&
            (contribList.length === 0 ? (
              <div className="py-10 text-center space-y-1">
                <Trophy className="w-8 h-8 text-amber-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">No gifts sent yet</p>
                <p className="text-xs text-slate-400">Send a gift or Red Packet to climb the room board!</p>
              </div>
            ) : (
              contribList.map((c, idx) => (
                <div key={c.uid} className="flex items-center gap-3 py-1.5">
                  <span className={`w-6 text-center font-display font-black text-sm tabular-nums ${
                    idx === 0 ? 'text-amber-500' : idx === 1 ? 'text-slate-400' : idx === 2 ? 'text-orange-400' : 'text-slate-500'
                  }`}>
                    {idx < 3 ? <Crown className="w-4 h-4 mx-auto fill-current" /> : idx + 1}
                  </span>
                  <Avatar name={c.name} emoji={c.emoji} color={c.color} photoUrl={c.photoUrl} size="sm" />
                  <p className="font-display font-bold text-sm flex-1 truncate">{c.name}</p>
                  <span className="text-xs font-extrabold text-amber-600 tabular-nums">
                    {c.total.toLocaleString()} 🪙
                  </span>
                </div>
              ))
            ))}
        </div>

        {/* Pinned Bottom Self Row */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/90 flex items-center gap-3">
          <span className="text-xs font-extrabold text-slate-400 w-6 text-center tabular-nums">
            {myRankIdx >= 0 ? myRankIdx + 1 : '—'}
          </span>
          <Avatar name={profile.displayName} emoji={profile.avatarEmoji} color={profile.avatarColor} photoUrl={profile.avatarPhotoUrl} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-sm truncate">{profile.displayName}</p>
            <p className="text-[11px] text-slate-400">You · {period}</p>
          </div>
          <span className="text-xs font-extrabold text-amber-600 tabular-nums">{myContrib.toLocaleString()} 🪙</span>
        </div>
      </div>
    </div>
  );
}

/* ==================== 3. RED PACKET SEND & GRAB MODALS ==================== */
const PACKET_AMOUNTS = [600, 1800, 3000, 10000, 50000];

export function RedPacketSendModal({
  open,
  onClose,
  coins,
  onSend,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  coins: number;
  onSend: (amount: number, count: number, kind: 'normal' | 'code', message: string) => void;
  onToast?: (msg: string) => void;
}) {
  const [kind, setKind] = useState<'normal' | 'code'>('normal');
  const [amount, setAmount] = useState(600);
  const [count, setCount] = useState(5);
  const [note, setNote] = useState('Best wishes!');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-[28px] bg-gradient-to-b from-[#ff7a45] to-[#e11d48] text-white p-5 space-y-4 animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <div className="flex gap-2 bg-black/20 p-1 rounded-full">
            {(['normal', 'code'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  kind === k ? 'bg-amber-300 text-rose-900' : 'text-white/85'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {PACKET_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setAmount(amt)}
              className={`py-3 rounded-2xl border text-sm font-extrabold tabular-nums cursor-pointer transition-all ${
                amount === amt
                  ? 'bg-amber-300 border-amber-200 text-rose-900 shadow-lg'
                  : 'bg-black/20 border-white/15 text-white hover:bg-black/30'
              }`}
            >
              {amt.toLocaleString()} 🪙
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-white/80">Packets</span>
            <input
              type="number"
              min={1}
              max={20}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="w-full h-10 px-3 rounded-xl bg-black/20 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-white/80">Message</span>
            <input
              type="text"
              maxLength={40}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-black/20 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
          </label>
        </div>

        <div className="flex items-center justify-between text-xs text-white/85 pt-1">
          <span>Your Balance: <strong className="text-amber-200 tabular-nums">{coins.toLocaleString()} 🪙</strong></span>
          <span>≈ {Math.floor(amount / count)} / grab</span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (coins < amount) {
              sound.error();
              onToast?.(`Need ${amount.toLocaleString()} coins to send this Red Packet.`);
              return;
            }
            sound.gift();
            onSend(amount, count, kind, note.trim() || 'Best wishes!');
            onClose();
          }}
          className="w-full h-12 rounded-full bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 text-rose-900 font-display font-black text-base shadow-lg cursor-pointer active:scale-[0.98]"
        >
          Send Red Packet ({amount.toLocaleString()} 🪙)
        </button>
      </div>
    </div>
  );
}

export function RedPacketGrabModal({
  packet,
  myUid,
  onClose,
  onGrab,
}: {
  packet: RoomRedPacket | null;
  myUid: string;
  onClose: () => void;
  onGrab: (packetId: string) => void;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!packet) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [packet]);

  if (!packet) return null;
  const remainingSec = Math.max(0, Math.ceil((packet.expiresAt - now) / 1000));
  const alreadyClaimed = packet.claimedBy.includes(myUid);
  const full = packet.claimedBy.length >= packet.count;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-[28px] bg-gradient-to-b from-[#ff6a3d] via-[#ef4444] to-[#be123c] text-white p-6 text-center space-y-4 shadow-2xl animate-soft-pop relative"
      >
        <button type="button" onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/20 flex items-center justify-center cursor-pointer">
          <X className="w-4 h-4" />
        </button>
        <div className="flex justify-center">
          <Avatar name={packet.senderName} emoji={packet.senderEmoji} color="#0ea5e9" size="md" />
        </div>
        <div>
          <p className="font-display font-extrabold text-lg">{packet.senderName}</p>
          <p className="text-xs text-amber-100 mt-0.5">{packet.message || 'Sent a Red Packet!'}</p>
        </div>
        <div className="rounded-2xl bg-black/20 py-3 px-4 space-y-1">
          <p className="text-2xl font-display font-black text-amber-300 tabular-nums">
            {packet.amount.toLocaleString()} 🪙
          </p>
          <p className="text-[11px] text-white/80 tabular-nums">
            {packet.claimedBy.length}/{packet.count} grabbed · {remainingSec > 0 ? `${remainingSec}s left` : 'Expired'}
          </p>
        </div>
        <button
          type="button"
          disabled={alreadyClaimed || full || remainingSec <= 0}
          onClick={() => {
            sound.coin();
            onGrab(packet.id);
            onClose();
          }}
          className="w-24 h-24 rounded-full mx-auto bg-gradient-to-b from-amber-200 to-amber-500 text-rose-900 font-display font-black text-lg shadow-xl ring-4 ring-amber-200/40 flex items-center justify-center cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed active:scale-95 transition-transform"
        >
          {alreadyClaimed ? 'Claimed' : full ? 'Empty' : 'OPEN'}
        </button>
      </div>
    </div>
  );
}

/* ==================== 4. IN-ROOM BINGO SETUP & FLOATING 4-CARD PANEL ==================== */
export function BingoSetupModal({
  open,
  onClose,
  onStart,
}: {
  open: boolean;
  onClose: () => void;
  onStart: (opts: { price: number; mode: 'power' | 'normal'; reward: 'coin' | 'gift' }) => void;
}) {
  const [price, setPrice] = useState(20);
  const [mode, setMode] = useState<'power' | 'normal'>('power');
  const [reward, setReward] = useState<'coin' | 'gift'>('coin');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-3xl bg-white text-slate-900 p-5 space-y-4 animate-soft-pop">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-lg">Room Bingo Setup</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-500">Ticket Price</p>
          <div className="grid grid-cols-2 gap-2">
            {[20, 100].map((v) => (
              <button key={v} type="button" onClick={() => setPrice(v)} className={`py-2.5 rounded-xl text-sm font-bold border cursor-pointer ${price === v ? 'bg-indigo-50 border-indigo-500 text-indigo-600' : 'border-slate-200 text-slate-600'}`}>
                {v} Coins
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-500">Mode</p>
          <div className="grid grid-cols-2 gap-2">
            {(['power', 'normal'] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={`py-2.5 rounded-xl text-sm font-bold capitalize border cursor-pointer ${mode === m ? 'bg-indigo-50 border-indigo-500 text-indigo-600' : 'border-slate-200 text-slate-600'}`}>
                {m === 'power' ? 'Power-up' : 'Normal'}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-500">Reward</p>
          <div className="grid grid-cols-2 gap-2">
            {(['coin', 'gift'] as const).map((r) => (
              <button key={r} type="button" onClick={() => setReward(r)} className={`py-2.5 rounded-xl text-sm font-bold border cursor-pointer ${reward === r ? 'bg-indigo-50 border-indigo-500 text-indigo-600' : 'border-slate-200 text-slate-600'}`}>
                {r === 'coin' ? 'Bingo Coin' : 'Gift Box'}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onStart({ price, mode, reward });
            onClose();
          }}
          className="w-full py-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-display font-extrabold text-sm cursor-pointer shadow-md"
        >
          Start Bingo
        </button>
      </div>
    </div>
  );
}

function makeBingoCard(): number[] {
  const ranges = [
    [1, 15],
    [16, 30],
    [31, 45],
    [46, 60],
    [61, 75],
  ];
  const cols = ranges.map(([lo, hi]) => {
    const pool: number[] = [];
    for (let n = lo; n <= hi; n++) pool.push(n);
    const picked: number[] = [];
    while (picked.length < 5) {
      const i = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(i, 1)[0]);
    }
    return picked;
  });
  const grid: number[] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      grid.push(r === 2 && c === 2 ? 0 : cols[c][r]);
    }
  }
  return grid;
}

export function RoomBingoCardPanel({
  price,
  coins,
  onClose,
  onPlay,
  onWin,
}: {
  price: number;
  coins: number;
  onClose: () => void;
  onPlay: (cost: number) => boolean;
  onWin: (prize: number) => void;
}) {
  const [cards, setCards] = useState<number[][]>(() => [makeBingoCard(), makeBingoCard(), makeBingoCard(), makeBingoCard()]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [called, setCalled] = useState<number[]>([]);
  const [won, setWon] = useState(false);

  useEffect(() => {
    if (!playing || won) return;
    const pool = Array.from({ length: 75 }, (_, i) => i + 1).filter((n) => !called.includes(n));
    if (pool.length === 0) return;
    const timer = window.setTimeout(() => {
      const next = pool[Math.floor(Math.random() * pool.length)];
      const nextCalled = [...called, next];
      setCalled(nextCalled);
      // Check winning line on selected card
      const card = cards[selectedIdx];
      const hit = (i: number) => card[i] === 0 || nextCalled.includes(card[i]);
      const lines = [
        [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24],
        [0, 5, 10, 15, 20], [1, 6, 11, 16, 21], [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24],
        [0, 6, 12, 18, 24], [4, 8, 12, 16, 20],
      ];
      if (lines.some((ln) => ln.every(hit))) {
        setWon(true);
        sound.gift();
        onWin(price * 5);
      }
    }, 950);
    return () => clearTimeout(timer);
  }, [playing, won, called, cards, selectedIdx, price, onWin]);

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#4c1d95] via-[#3b0764] to-[#1e1b4b] border border-purple-400/35 text-white p-4 space-y-3 shadow-2xl animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-display font-black tracking-wider text-amber-300 text-base">BINGO</span>
            {playing && called.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 font-black text-xs tabular-nums">
                #{called[called.length - 1]}
              </span>
            )}
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {cards.map((card, cIdx) => (
            <button
              key={cIdx}
              type="button"
              disabled={playing}
              onClick={() => setSelectedIdx(cIdx)}
              className={`rounded-2xl p-1.5 bg-white text-slate-900 border-2 cursor-pointer transition-all ${
                selectedIdx === cIdx ? 'border-amber-400 ring-2 ring-amber-300/60' : 'border-transparent opacity-80'
              }`}
            >
              <div className="grid grid-cols-5 text-[9px] font-black text-purple-700 mb-0.5">
                {['B', 'I', 'N', 'G', 'O'].map((l) => <span key={l}>{l}</span>)}
              </div>
              <div className="grid grid-cols-5 gap-0.5">
                {card.map((n, i) => {
                  const active = n === 0 || called.includes(n);
                  return (
                    <span
                      key={i}
                      className={`h-5 rounded text-[9px] font-bold flex items-center justify-center tabular-nums ${
                        active ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {n === 0 ? '★' : n}
                    </span>
                  );
                })}
              </div>
            </button>
          ))}
        </div>

        {won ? (
          <div className="text-center space-y-2 py-1">
            <p className="font-display font-black text-lg text-amber-300">BINGO! +{price * 5} Coins</p>
            <button
              type="button"
              onClick={() => {
                setWon(false);
                setPlaying(false);
                setCalled([]);
                setCards([makeBingoCard(), makeBingoCard(), makeBingoCard(), makeBingoCard()]);
              }}
              className="px-6 py-2 rounded-full bg-amber-400 text-slate-900 text-xs font-black cursor-pointer"
            >
              Play Again
            </button>
          </div>
        ) : !playing ? (
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                sound.tap();
                setCards([makeBingoCard(), makeBingoCard(), makeBingoCard(), makeBingoCard()]);
              }}
              className="flex-1 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
            >
              Change Cards
            </button>
            <button
              type="button"
              onClick={() => {
                if (coins < price || !onPlay(price)) return;
                sound.spin();
                setCalled([]);
                setPlaying(true);
              }}
              className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 text-slate-900 text-xs font-black cursor-pointer"
            >
              Play ({price} 🪙)
            </button>
          </div>
        ) : (
          <p className="text-center text-xs text-purple-200 tabular-nums">
            Drawing numbers… ({called.length}/75)
          </p>
        )}
      </div>
    </div>
  );
}

/* ==================== 5. CREATE PK / PvP BATTLE MODAL ==================== */
export function CreatePkModal({
  open,
  onClose,
  onStart,
}: {
  open: boolean;
  onClose: () => void;
  onStart: (opts: { mode: RoomPkState['mode']; rule: RoomPkState['rule']; durationMin: number }) => void;
}) {
  const [mode, setMode] = useState<RoomPkState['mode']>('1v1');
  const [rule, setRule] = useState<RoomPkState['rule']>('gifts');
  const [durationMin, setDurationMin] = useState(5);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-[28px] bg-[#1a1d2b] border-t border-white/10 text-white p-5 space-y-4 animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-base flex items-center gap-2">
            <Flame className="w-4 h-4 text-rose-400" /> Create PvP / PK Battle
          </h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-400">Select PK Mode</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: '1v1', label: '1V1' },
                { id: 'multi', label: 'Multiplayer PK' },
                { id: 'clash', label: 'Fun Clash' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  mode === m.id
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-400">Select PK Rules</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'gifts', label: 'Based on gifts', icon: Gift },
                { id: 'votes', label: 'Based on votes', icon: Users },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setRule(id)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                  rule === id
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-400">Select PK Duration</p>
          <div className="grid grid-cols-4 gap-2">
            {[3, 5, 10, 25].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => setDurationMin(min)}
                className={`py-2 rounded-xl text-xs font-bold border cursor-pointer tabular-nums ${
                  durationMin === min
                    ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                {min} min
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.success();
            onStart({ mode, rule, durationMin });
            onClose();
          }}
          className="w-full h-12 rounded-full bg-gradient-to-r from-rose-500 via-pink-500 to-sky-500 text-white font-display font-extrabold text-sm shadow-lg cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-4 h-4" /> Initiate PvP
        </button>
      </div>
    </div>
  );
}
