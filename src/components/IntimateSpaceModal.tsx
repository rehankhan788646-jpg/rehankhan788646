import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  Gift,
  Heart,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { CpTierId, PresenceUser, UserProfile } from '../types';
import { CP_RATE_PLANS } from '../lib/catalog';
import { RELATION_TAGS, RelationTagId, RelationTagRecord } from '../lib/relationTags';
import { Avatar } from './Avatar';

export type RelationshipSlotKind = RelationTagId;

interface IntimateLink {
  slot: RelationshipSlotKind;
  peerUid: string;
  peerName: string;
  peerEmoji: string;
  peerColor: string;
  peerPhotoUrl?: string;
  cpTier?: CpTierId;
  points: number;
  linkedAt: string;
}

interface IntimateSpaceModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  candidates: PresenceUser[];
  onActivateCpTier?: (tierId: CpTierId, peerName: string) => Promise<boolean>;
  onOpenWallet?: () => void;
  onMessagePeer: (peer: PresenceUser) => void;
  onGiftPeer: (peer: PresenceUser) => void;
  onToast?: (msg: string) => void;
}

function getStorageKey(uid: string): string {
  return `itachi_intimate_space_${uid}`;
}

export function IntimateSpaceModal({
  open,
  onClose,
  profile,
  candidates,
  onActivateCpTier,
  onOpenWallet,
  onMessagePeer,
  onGiftPeer,
  onToast,
}: IntimateSpaceModalProps) {
  const [links, setLinks] = useState<Partial<Record<RelationshipSlotKind, IntimateLink>>>({});
  const [pickingSlot, setPickingSlot] = useState<RelationshipSlotKind | null>(null);
  const [selectedCpTier, setSelectedCpTier] = useState<CpTierId>('classic');

  useEffect(() => {
    if (!open) return;
    let initial: Partial<Record<RelationshipSlotKind, IntimateLink>> = {};
    try {
      const raw = localStorage.getItem(getStorageKey(profile.uid));
      if (raw) initial = JSON.parse(raw);
    } catch {
      initial = {};
    }
    setLinks(initial);

    let cancelled = false;
    fetch(`/api/relation-tags?uid=${encodeURIComponent(profile.uid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.tags)) return;
        const next: Partial<Record<RelationshipSlotKind, IntimateLink>> = { ...initial };
        for (const r of data.tags as RelationTagRecord[]) {
          if (r.fromUid === profile.uid) {
            next[r.tagId] = {
              slot: r.tagId,
              peerUid: r.toUid,
              peerName: r.toName,
              peerEmoji: r.toEmoji,
              peerColor: r.toColor,
              peerPhotoUrl: r.toPhotoUrl,
              cpTier: r.cpTier as CpTierId | undefined,
              points: r.points,
              linkedAt: r.createdAt,
            };
          }
        }
        setLinks(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, profile.uid]);

  if (!open) return null;

  const persistLinks = (next: Partial<Record<RelationshipSlotKind, IntimateLink>>) => {
    setLinks(next);
    try {
      localStorage.setItem(getStorageKey(profile.uid), JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const realCandidates = candidates.filter(
    (c) => c.uid !== profile.uid && c.uid !== 'official-saanu'
  );

  const handleAssign = async (slot: RelationshipSlotKind, peer: PresenceUser) => {
    if (slot === 'cp' && onActivateCpTier) {
      const ok = await onActivateCpTier(selectedCpTier, peer.displayName);
      if (!ok) return;
    }
    const points = Math.max(
      100,
      peer.rankingScore > 0 ? Math.min(2500, Math.round(peer.rankingScore / 2)) : 120
    );
    const next = {
      ...links,
      [slot]: {
        slot,
        peerUid: peer.uid,
        peerName: peer.displayName,
        peerEmoji: peer.avatarEmoji,
        peerColor: peer.avatarColor,
        peerPhotoUrl: peer.avatarPhotoUrl,
        cpTier: slot === 'cp' ? selectedCpTier : undefined,
        points,
        linkedAt: new Date().toISOString(),
      },
    };
    persistLinks(next);
    fetch('/api/relation-tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tagId: slot,
        fromUid: profile.uid,
        fromName: profile.displayName,
        fromEmoji: profile.avatarEmoji,
        fromColor: profile.avatarColor,
        fromPhotoUrl: profile.avatarPhotoUrl,
        toUid: peer.uid,
        toName: peer.displayName,
        toEmoji: peer.avatarEmoji,
        toColor: peer.avatarColor,
        toPhotoUrl: peer.avatarPhotoUrl,
        cpTier: slot === 'cp' ? selectedCpTier : undefined,
        points,
      }),
    }).catch(() => {});
    setPickingSlot(null);
    const def = RELATION_TAGS.find((s) => s.id === slot);
    if (slot !== 'cp') {
      onToast?.(`${def?.icon || '✨'} ${peer.displayName} tagged as ${def?.label || slot}!`);
    }
  };

  const handleRemove = (slot: RelationshipSlotKind) => {
    const next = { ...links };
    delete next[slot];
    persistLinks(next);
    fetch('/api/relation-tags', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromUid: profile.uid, tagId: slot }),
    }).catch(() => {});
    onToast?.('Relationship tag removed.');
  };

  const toPresence = (link: IntimateLink): PresenceUser =>
    candidates.find((c) => c.uid === link.peerUid) || {
      uid: link.peerUid,
      displayName: link.peerName,
      handle: link.peerName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'player',
      avatarEmoji: link.peerEmoji,
      avatarColor: link.peerColor,
      avatarPhotoUrl: link.peerPhotoUrl,
      level: 1,
      country: 'India',
      bio: '',
      rankingScore: link.points,
      wins: 0,
      currentRoomId: null,
      online: false,
    };

  const activeCp = links.cp;

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#f7f8fc] rounded-t-[30px] sm:rounded-[30px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-soft-pop"
      >
        {/* Soft Romantic / Pastel Sky Header */}
        <div className="bg-gradient-to-br from-rose-400 via-pink-400 to-indigo-400 text-white px-4 pt-4 pb-6 relative shrink-0">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back"
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-center">
              <h3 className="font-display font-extrabold text-lg flex items-center gap-1.5 justify-center">
                <Sparkles className="w-4 h-4" />
                Intimate Space
              </h3>
              <p className="text-[11px] text-white/90">CP · Brother · Sister · Dost · Bestie · Chai · Coffee</p>
            </div>
            <span className="w-9" />
          </div>

          {/* Center CP Showcase Ring */}
          <div className="flex items-center justify-center gap-4">
            <div className="flex flex-col items-center gap-1">
              <Avatar
                name={profile.displayName}
                emoji={profile.avatarEmoji}
                color={profile.avatarColor}
                photoUrl={profile.avatarPhotoUrl}
                frame={profile.avatarFrame}
                vipTier={profile.vipTier}
                size="lg"
              />
              <span className="text-xs font-bold truncate max-w-[92px]">
                {profile.displayName}
              </span>
            </div>

            <div className="flex flex-col items-center">
              <span className="w-11 h-11 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center text-xl shadow-inner animate-pulse">
                <Heart className="w-5 h-5 fill-white text-white" />
              </span>
              {activeCp && (
                <span className="mt-1 px-2 py-0.5 rounded-full bg-white/25 text-[10px] font-bold tabular-nums">
                  {activeCp.points} pts
                </span>
              )}
            </div>

            {activeCp ? (
              <div className="flex flex-col items-center gap-1">
                <Avatar
                  name={activeCp.peerName}
                  emoji={activeCp.peerEmoji}
                  color={activeCp.peerColor}
                  photoUrl={activeCp.peerPhotoUrl}
                  size="lg"
                />
                <span className="text-xs font-bold truncate max-w-[92px]">
                  {activeCp.peerName}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPickingSlot('cp')}
                className="flex flex-col items-center gap-1 cursor-pointer group"
              >
                <span className="w-16 h-16 rounded-full border-2 border-dashed border-white/75 bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-colors">
                  <Plus className="w-6 h-6 text-white" />
                </span>
                <span className="text-xs font-semibold text-white/90">Add CP</span>
              </button>
            )}
          </div>
        </div>

        {/* Relationship Cards */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-safe">
          {/* Official CP Rate Tiers */}
          <div className="bg-white rounded-2xl border border-rose-100 p-3.5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display font-bold text-xs text-slate-900">
                CP Bond Rates (Gold Coins)
              </p>
              <button
                type="button"
                onClick={() => onOpenWallet?.()}
                className="text-[11px] font-bold text-amber-600 hover:underline cursor-pointer tabular-nums"
              >
                Balance: {profile.coins.toLocaleString()} 🪙
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CP_RATE_PLANS.map((plan) => {
                const active = selectedCpTier === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedCpTier(plan.id)}
                    className={`rounded-xl p-2 text-center border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-rose-500 bg-rose-50'
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <p className="text-[10px] font-bold text-slate-600 truncate">{plan.title}</p>
                    <p className="font-display font-extrabold text-xs text-rose-600 tabular-nums mt-0.5">
                      {plan.costGold.toLocaleString()}
                    </p>
                    <p className="text-[9px] text-slate-400">{plan.durationDays}d</p>
                  </button>
                );
              })}
            </div>
          </div>

          {RELATION_TAGS.map((slot) => {
            const link = links[slot.id];
            const level = link ? Math.min(10, Math.max(1, Math.floor(link.points / 250) + 1)) : 0;
            const pct = link ? Math.min(100, Math.round(((link.points % 250) / 250) * 100)) : 0;
            return (
              <div
                key={slot.id}
                className="bg-white rounded-2xl border border-slate-100 p-3.5 shadow-2xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl bg-gradient-to-br ${slot.gradient} text-white flex items-center justify-center text-base shrink-0 shadow-xs`}
                    >
                      {slot.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-slate-900 truncate">
                        {slot.label}{' '}
                        <span className="text-[11px] font-medium text-slate-400">
                          · {slot.hindiLabel}
                        </span>
                      </p>
                      <p className="text-[10px] font-semibold text-slate-400">
                        {link
                          ? `Lv.${level} · ${slot.badge}`
                          : slot.paidCp
                            ? 'Love / CP bond · 5k / 10k / 20k Gold'
                            : 'Free tag — link a friend'}
                      </p>
                    </div>
                  </div>
                  {link ? (
                    <button
                      type="button"
                      onClick={() => handleRemove(slot.id)}
                      aria-label={`Remove ${slot.label}`}
                      className="w-8 h-8 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPickingSlot(slot.id)}
                      className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Link
                    </button>
                  )}
                </div>

                {link && (
                  <>
                    <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-50">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={link.peerName}
                          emoji={link.peerEmoji}
                          color={link.peerColor}
                          photoUrl={link.peerPhotoUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {link.peerName}
                          </p>
                          <p className="text-[10px] text-rose-500 font-semibold tabular-nums">
                            {link.points.toLocaleString()} intimacy points
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onMessagePeer(toPresence(link));
                          }}
                          aria-label="Chat"
                          className="w-8 h-8 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-600 flex items-center justify-center cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onGiftPeer(toPresence(link));
                          }}
                          aria-label="Send Gift"
                          className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 flex items-center justify-center cursor-pointer"
                        >
                          <Gift className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${slot.gradient}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Friend Picker Sub-Modal */}
        {pickingSlot && (
          <div
            className="fixed inset-0 z-[80] bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setPickingSlot(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-sm bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-3 max-h-[70vh] flex flex-col animate-soft-pop"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-base text-slate-900">
                  Choose a Friend for {RELATION_TAGS.find((s) => s.id === pickingSlot)?.label}
                </h4>
                <button
                  type="button"
                  onClick={() => setPickingSlot(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4 text-slate-600" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {realCandidates.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">
                    No friends or online players found yet. Add friends via Chats or Voice Rooms first!
                  </p>
                ) : (
                  realCandidates.map((peer) => (
                    <button
                      key={peer.uid}
                      type="button"
                      onClick={() => handleAssign(pickingSlot, peer)}
                      className="w-full py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-1 rounded-xl cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={peer.displayName}
                          emoji={peer.avatarEmoji}
                          color={peer.avatarColor}
                          photoUrl={peer.avatarPhotoUrl}
                          size="sm"
                          online={peer.online}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {peer.displayName}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            Lv.{peer.level} · {peer.online ? 'Online' : 'Offline'}
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-[11px] font-bold shrink-0">
                        {pickingSlot === 'cp'
                          ? `${(CP_RATE_PLANS.find((p) => p.id === selectedCpTier)?.costGold || 5000).toLocaleString()} 🪙`
                          : 'Select'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
