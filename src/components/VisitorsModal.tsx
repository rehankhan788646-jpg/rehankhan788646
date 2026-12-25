import { useEffect, useState } from 'react';
import { ChevronLeft, Eye, MessageCircle, RefreshCw } from 'lucide-react';
import { PresenceUser } from '../types';
import { Avatar } from './Avatar';

export interface VisitorRecord {
  visitorUid: string;
  visitorName: string;
  visitorHandle: string;
  visitorEmoji: string;
  visitorColor: string;
  visitorPhotoUrl?: string;
  visitorLevel: number;
  visitCount: number;
  visitedAt: string;
}

function formatVisitAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

interface VisitorsModalProps {
  open: boolean;
  onClose: () => void;
  myUid: string;
  players?: PresenceUser[];
  onOpenUserProfile?: (user: PresenceUser) => void;
  onMessageUser?: (user: PresenceUser) => void;
}

export function VisitorsModal({
  open,
  onClose,
  myUid,
  players = [],
  onOpenUserProfile,
  onMessageUser,
}: VisitorsModalProps) {
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadVisitors = () => {
    if (!myUid) return;
    setLoading(true);
    fetch(`/api/visitors/${encodeURIComponent(myUid)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { visitors: [] }))
      .then((data) => {
        if (Array.isArray(data.visitors)) {
          setVisitors(data.visitors);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (open && myUid) {
      loadVisitors();
    }
  }, [open, myUid]);

  if (!open) return null;

  const toPresence = (v: VisitorRecord): PresenceUser => {
    const live = players.find((p) => p.uid === v.visitorUid);
    if (live) return live;
    return {
      uid: v.visitorUid,
      displayName: v.visitorName,
      handle: v.visitorHandle || 'player',
      avatarEmoji: v.visitorEmoji,
      avatarColor: v.visitorColor,
      avatarPhotoUrl: v.visitorPhotoUrl,
      level: v.visitorLevel || 1,
      country: 'India',
      bio: '',
      rankingScore: 0,
      wins: 0,
      currentRoomId: null,
      online: false,
    };
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-900/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col animate-soft-pop"
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-100 shrink-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="text-center">
            <h2 className="font-display font-bold text-[17px] text-slate-900">Visitors</h2>
            <p className="text-[10px] text-slate-400 tabular-nums">{visitors.length} visited your ID</p>
          </div>
          <button
            type="button"
            onClick={loadVisitors}
            disabled={loading}
            aria-label="Refresh visitors"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 pb-safe">
          {loading && visitors.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading visitors...</div>
          ) : visitors.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-400 flex items-center justify-center">
                <Eye className="w-7 h-7" />
              </div>
              <p className="font-display font-bold text-sm text-slate-800">No visitors yet</p>
              <p className="text-xs text-slate-400 max-w-[230px] mx-auto">
                When other players open your profile ID, their name and DP will show up right here!
              </p>
            </div>
          ) : (
            visitors.map((v) => {
              const peer = toPresence(v);
              return (
                <div
                  key={v.visitorUid}
                  className="px-3 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-2xl transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUserProfile?.(peer);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <Avatar
                      name={peer.displayName}
                      emoji={peer.avatarEmoji}
                      color={peer.avatarColor}
                      photoUrl={peer.avatarPhotoUrl}
                      size="md"
                      online={peer.online}
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-[15px] text-slate-900 truncate">
                        {peer.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span>Lv.{peer.level}</span>
                        <span>·</span>
                        <span>{formatVisitAgo(v.visitedAt)}</span>
                        {v.visitCount > 1 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-bold tabular-nums">
                            {v.visitCount}x
                          </span>
                        )}
                      </p>
                    </div>
                  </button>

                  {onMessageUser && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onMessageUser(peer);
                      }}
                      aria-label={`Message ${peer.displayName}`}
                      className="w-9 h-9 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
