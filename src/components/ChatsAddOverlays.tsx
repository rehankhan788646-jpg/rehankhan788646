import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  Copy,
  Loader2,
  MessageCircle,
  Mic,
  QrCode,
  ScanLine,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { PresenceUser, RoomCategory, UserProfile, VoiceRoom } from '../types';
import { Avatar } from './Avatar';
import { sound } from '../lib/sound';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

// Deterministic 9-digit shareable numeric ID derived from any real user's uid
export function toShortUserId(uid: string): string {
  let h = 2166136261;
  for (let i = 0; i < uid.length; i += 1) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const num = (Math.abs(h) % 900_000_000) + 100_000_000;
  return String(num);
}

// Deterministic decorative QR matrix based on the user's 9-digit ID
function QrMatrixSvg({ seed }: { seed: string }) {
  const size = 21;
  const cells = useMemo(() => {
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || inner;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 5381;
    for (let i = 0; i < seed.length; i += 1) {
      hash = ((hash << 5) + hash + seed.charCodeAt(i)) >>> 0;
    }
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        if (inFinder) continue;
        hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
        grid[r][c] = (hash & 1) === 1;
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-44 h-44 bg-white rounded-xl p-2 shadow-inner">
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
}

/* ============ FULL-SCREEN ADD FRIENDS VIEW (with red checkmark UID search) ============ */
export function AddFriendsScreen({
  open,
  onClose,
  profile,
  presence,
  onAddFriend,
  onMessagePeer,
  onOpenUserProfile,
  onOpenMyQr,
  onOpenScan,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  presence: PresenceUser[];
  onAddFriend: (peer: PresenceUser) => void;
  onMessagePeer: (peer: PresenceUser) => void;
  onOpenUserProfile?: (peer: PresenceUser) => void;
  onOpenMyQr: () => void;
  onOpenScan: () => void;
  onToast?: (msg: string) => void;
}) {
  const [searchId, setSearchId] = useState('');
  const [directoryUsers, setDirectoryUsers] = useState<PresenceUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);

  // Load real registered accounts from Firestore once when screen opens (so offline UIDs are found too)
  useEffect(() => {
    if (!open) return;
    let active = true;
    const loadDirectory = async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'users'),
            where('role', 'in', ['member', 'moderator', 'owner']),
            limit(150)
          )
        );
        if (!active) return;
        const rows: PresenceUser[] = snap.docs
          .map((d) => d.data() as Partial<UserProfile>)
          .filter((u): u is UserProfile => Boolean(u.uid))
          .map((u) => {
            const live = presence.find((p) => p.uid === u.uid);
            return {
              uid: u.uid,
              displayName: live?.displayName || u.displayName || 'Player',
              handle: live?.handle || u.handle || 'player',
              avatarEmoji: live?.avatarEmoji || u.avatarEmoji || '🦊',
              avatarColor: live?.avatarColor || u.avatarColor || '#0ea5e9',
              avatarPhotoUrl: live?.avatarPhotoUrl || u.avatarPhotoUrl || '',
              avatarFrame: live?.avatarFrame || u.avatarFrame || 'none',
              vipTier: live?.vipTier || u.vipTier || 'none',
              level: live?.level || u.level || 1,
              country: live?.country || u.country || 'India',
              bio: live?.bio || u.bio || '',
              rankingScore: live?.rankingScore ?? u.rankingScore ?? 0,
              wins: live?.wins ?? u.wins ?? 0,
              currentRoomId: live?.currentRoomId || null,
              online: Boolean(live?.online),
            };
          });
        setDirectoryUsers(rows);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.LIST, 'users');
        } catch {
          // Signed-out fallback gracefully keeps live presence search working
        }
      }
    };
    loadDirectory();
    return () => {
      active = false;
    };
  }, [open, presence]);

  if (!open) return null;

  const myShortId = toShortUserId(profile.uid);

  // Merge live presence with Firestore registered users (no duplicates, no fake users)
  const allUsersMap = new Map<string, PresenceUser>();
  for (const u of directoryUsers) allUsersMap.set(u.uid, u);
  for (const p of presence) allUsersMap.set(p.uid, { ...allUsersMap.get(p.uid), ...p });
  const pool = Array.from(allUsersMap.values()).filter((p) => p.uid !== profile.uid);

  const q = searchId.trim().toLowerCase();
  const findMatches = (term: string) => {
    const clean = term.trim().toLowerCase().replace(/^id[:\s]*/i, '');
    if (!clean) return [];
    return pool.filter((p) => {
      const shortId = toShortUserId(p.uid).toLowerCase();
      return (
        shortId === clean ||
        shortId.includes(clean) ||
        p.uid.toLowerCase() === clean ||
        p.uid.toLowerCase().includes(clean) ||
        p.displayName.toLowerCase().includes(clean) ||
        p.handle.toLowerCase().includes(clean)
      );
    });
  };

  const matches = q ? findMatches(q) : [];

  const handleConfirmSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = searchId.trim().replace(/^id[:\s]*/i, '');
    if (!clean) return;
    sound.tap();
    setSearchedOnce(true);

    // Check own ID
    if (clean === myShortId || clean.toLowerCase() === profile.uid.toLowerCase()) {
      if (onOpenUserProfile) {
        onOpenUserProfile({
          uid: profile.uid,
          displayName: profile.displayName,
          handle: profile.handle,
          avatarEmoji: profile.avatarEmoji,
          avatarColor: profile.avatarColor,
          avatarPhotoUrl: profile.avatarPhotoUrl,
          avatarFrame: profile.avatarFrame,
          vipTier: profile.vipTier,
          level: profile.level,
          country: profile.country,
          bio: profile.bio,
          rankingScore: profile.rankingScore,
          wins: profile.wins,
          online: true,
        });
      }
      return;
    }

    let found = findMatches(clean);
    if (found.length === 0) {
      setSearching(true);
      try {
        const snap = await getDocs(
          query(
            collection(db, 'users'),
            where('role', 'in', ['member', 'moderator', 'owner']),
            limit(200)
          )
        );
        const fresh: PresenceUser[] = snap.docs
          .map((d) => d.data() as Partial<UserProfile>)
          .filter((u): u is UserProfile => Boolean(u.uid))
          .map((u) => {
            const live = presence.find((p) => p.uid === u.uid);
            return {
              uid: u.uid,
              displayName: live?.displayName || u.displayName || 'Player',
              handle: live?.handle || u.handle || 'player',
              avatarEmoji: live?.avatarEmoji || u.avatarEmoji || '🦊',
              avatarColor: live?.avatarColor || u.avatarColor || '#0ea5e9',
              avatarPhotoUrl: live?.avatarPhotoUrl || u.avatarPhotoUrl || '',
              avatarFrame: live?.avatarFrame || u.avatarFrame || 'none',
              vipTier: live?.vipTier || u.vipTier || 'none',
              level: live?.level || u.level || 1,
              country: live?.country || u.country || 'India',
              bio: live?.bio || u.bio || '',
              rankingScore: live?.rankingScore ?? u.rankingScore ?? 0,
              wins: live?.wins ?? u.wins ?? 0,
              currentRoomId: live?.currentRoomId || null,
              online: Boolean(live?.online),
            };
          });
        setDirectoryUsers(fresh);
        found = fresh.filter((p) => {
          if (p.uid === profile.uid) return false;
          const sid = toShortUserId(p.uid);
          const low = clean.toLowerCase();
          return (
            sid === clean ||
            sid.includes(clean) ||
            p.uid.toLowerCase().includes(low) ||
            p.displayName.toLowerCase().includes(low) ||
            p.handle.toLowerCase().includes(low)
          );
        });
      } catch {
        // Ignore network/auth error
      } finally {
        setSearching(false);
      }
    }

    if (found.length >= 1) {
      sound.success();
      if (onOpenUserProfile) {
        onOpenUserProfile(found[0]);
      } else {
        onMessagePeer(found[0]);
      }
    } else {
      sound.error();
      onToast?.(`No player found for ID ${clean}`);
    }
  };

  const handleCopyMyId = () => {
    sound.tap();
    navigator.clipboard?.writeText(myShortId).catch(() => {});
    onToast?.(`ID ${myShortId} copied!`);
  };

  const handleInviteFriends = () => {
    sound.tap();
    navigator.clipboard
      ?.writeText(`Add me on ITACHI WORLD! My User ID: ${myShortId}`)
      .catch(() => {});
    onToast?.(`Invite copied with your ID ${myShortId}!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-white text-slate-900 flex flex-col">
      {/* Header */}
      <header className="px-4 h-14 flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="w-9 h-9 -ml-1 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </button>
        <h2 className="font-display font-bold text-xl text-slate-900">Add Friends</h2>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pt-2 pb-10 max-w-lg w-full mx-auto space-y-6">
        {/* Search User ID Input with red checkmark (✓) submit button matching user request */}
        <form onSubmit={handleConfirmSearch} className="space-y-3">
          <div className="relative flex items-center">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              value={searchId}
              onChange={(e) => {
                setSearchId(e.target.value);
                setSearchedOnce(false);
              }}
              placeholder="Search User ID or Name"
              className="w-full h-12 pl-11 pr-20 rounded-full bg-[#f5f6f8] border-2 border-transparent focus:border-cyan-400 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors"
            />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchId && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchId('');
                    setSearchedOnce(false);
                  }}
                  aria-label="Clear search"
                  className="w-7 h-7 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                disabled={!searchId.trim() || searching}
                aria-label="Open player ID"
                title="Search & open profile"
                className="w-9 h-9 rounded-full bg-rose-500 hover:bg-rose-600 disabled:bg-slate-200 text-white disabled:text-slate-400 flex items-center justify-center shadow-sm transition active:scale-95 cursor-pointer"
              >
                {searching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-5 h-5 stroke-[2.8]" />
                )}
              </button>
            </div>
          </div>

          {/* Centered Own 9-Digit ID + Copy */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={handleCopyMyId}
              className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-700 tabular-nums cursor-pointer"
            >
              <span>ID: {myShortId}</span>
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        {/* 3 Circular Action Buttons */}
        <div className="grid grid-cols-3 gap-4 pt-1">
          <button
            type="button"
            onClick={() => {
              sound.tap();
              onOpenMyQr();
            }}
            className="flex flex-col items-center gap-2.5 cursor-pointer group"
          >
            <span className="w-16 h-16 rounded-full bg-[#f5f6f8] group-hover:bg-slate-200/70 flex items-center justify-center transition-colors">
              <QrCode className="w-6 h-6 text-slate-800 stroke-[1.9]" />
            </span>
            <span className="text-xs font-medium text-slate-800">My QR Code</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.tap();
              onOpenScan();
            }}
            className="flex flex-col items-center gap-2.5 cursor-pointer group"
          >
            <span className="w-16 h-16 rounded-full bg-[#f5f6f8] group-hover:bg-slate-200/70 flex items-center justify-center transition-colors">
              <ScanLine className="w-6 h-6 text-slate-800 stroke-[1.9]" />
            </span>
            <span className="text-xs font-medium text-slate-800">Scan to add</span>
          </button>

          <button
            type="button"
            onClick={handleInviteFriends}
            className="flex flex-col items-center gap-2.5 cursor-pointer group"
          >
            <span className="w-16 h-16 rounded-full bg-[#f5f6f8] group-hover:bg-slate-200/70 flex items-center justify-center transition-colors">
              <UserPlus className="w-6 h-6 text-slate-800 stroke-[1.9]" />
            </span>
            <span className="text-xs font-medium text-slate-800">Invite Friends</span>
          </button>
        </div>

        {/* Live Search Results */}
        {q && (
          <div className="space-y-2.5 pt-2">
            {matches.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-5 text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-700">
                  {searchedOnce
                    ? `No player found for “${searchId.trim()}”`
                    : `Tap the red ✓ button to search ID “${searchId.trim()}”`}
                </p>
                <p className="text-xs text-slate-400">
                  Share your ID ({myShortId}) so friends can find and add you anytime.
                </p>
              </div>
            ) : (
              matches.map((peer) => {
                const shortId = toShortUserId(peer.uid);
                return (
                  <div
                    key={peer.uid}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-sky-50/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        sound.tap();
                        if (onOpenUserProfile) onOpenUserProfile(peer);
                        else onMessagePeer(peer);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <Avatar
                        name={peer.displayName}
                        emoji={peer.avatarEmoji}
                        color={peer.avatarColor}
                        photoUrl={peer.avatarPhotoUrl}
                        frame={peer.avatarFrame || 'none'}
                        size="md"
                        online={peer.online}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-display font-bold text-sm text-slate-900 truncate">
                          {peer.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums flex items-center gap-1.5">
                          <span>ID: {shortId}</span>
                          {peer.currentRoomId && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold">
                              <Mic className="w-3 h-3" /> In room
                            </span>
                          )}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.success();
                        onAddFriend(peer);
                        onToast?.(`Friend request sent to ${peer.displayName}!`);
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.tap();
                        onClose();
                        onMessagePeer(peer);
                      }}
                      className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
                      aria-label="Message"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============ MY QR CODE MODAL ============ */
export function MyQrCodeModal({
  open,
  onClose,
  profile,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onToast?: (msg: string) => void;
}) {
  if (!open) return null;
  const myShortId = toShortUserId(profile.uid);
  return (
    <div className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs bg-white rounded-3xl p-6 text-center space-y-4 shadow-2xl animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-slate-900">My QR Code</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <Avatar
            name={profile.displayName}
            emoji={profile.avatarEmoji}
            color={profile.avatarColor}
            photoUrl={profile.avatarPhotoUrl}
            frame="none"
            size="lg"
          />
          <p className="font-display font-extrabold text-base text-slate-900">
            {profile.displayName}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">ID: {myShortId}</p>
        </div>

        <div className="flex justify-center">
          <div className="p-2 rounded-2xl bg-slate-50 border border-slate-200">
            <QrMatrixSvg seed={myShortId} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.tap();
            navigator.clipboard?.writeText(myShortId).catch(() => {});
            onToast?.(`ID ${myShortId} copied!`);
          }}
          className="w-full py-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Copy className="w-4 h-4" /> Copy My ID
        </button>
      </div>
    </div>
  );
}

/* ============ SCAN QR / ENTER USER ID MODAL ============ */
export function ScanAddModal({
  open,
  onClose,
  onSearchId,
}: {
  open: boolean;
  onClose: () => void;
  onSearchId: (id: string) => void;
}) {
  const [manualId, setManualId] = useState('');
  const [camError, setCamError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    setCamError('');
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(() => {
          setCamError('Camera unavailable — enter a friend User ID below.');
        });
    } else {
      setCamError('Enter a friend User ID below to add them.');
    }
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-slate-900 text-white rounded-3xl p-5 space-y-4 shadow-2xl animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-cyan-400" /> Scan QR Code
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative aspect-square max-h-56 w-full rounded-2xl overflow-hidden bg-black flex items-center justify-center border border-cyan-400/35">
          {!camError ? (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          ) : (
            <div className="p-4 text-center space-y-2 text-slate-300">
              <Camera className="w-8 h-8 mx-auto text-cyan-400 opacity-75" />
              <p className="text-xs leading-relaxed">{camError}</p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-8 border-2 border-cyan-400/80 rounded-2xl" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualId.trim()) return;
            onSearchId(manualId.trim());
            setManualId('');
            onClose();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={manualId}
            onChange={(e) => setManualId(e.target.value)}
            placeholder="Paste User ID (e.g. 775083907)"
            className="flex-1 h-10 px-3.5 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            className="px-4 h-10 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            Find
          </button>
        </form>
      </div>
    </div>
  );
}

/* ============ SEARCH GROUP / ROOM MODAL ============ */
export function SearchGroupModal({
  open,
  onClose,
  rooms,
  onJoinRoom,
}: {
  open: boolean;
  onClose: () => void;
  rooms: VoiceRoom[];
  onJoinRoom: (roomId: string) => void;
}) {
  const [q, setQ] = useState('');
  if (!open) return null;
  const term = q.trim().toLowerCase();
  const filtered = rooms.filter((r) => {
    if (!term) return true;
    const shortId = r.id.replace(/[^a-zA-Z0-9]/g, '').slice(-7).toLowerCase();
    return (
      r.title.toLowerCase().includes(term) ||
      shortId.includes(term) ||
      r.id.toLowerCase().includes(term)
    );
  });

  return (
    <div className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white text-slate-900 rounded-3xl p-5 space-y-4 shadow-2xl animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base">Search Group</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Group name or Room ID"
            className="w-full h-11 pl-10 pr-4 rounded-full bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
        </div>
        <div className="max-h-60 overflow-y-auto space-y-2">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-6">No matching groups found.</p>
          ) : (
            filtered.map((rm) => {
              const shortId = rm.id.replace(/[^a-zA-Z0-9]/g, '').slice(-7).toUpperCase();
              return (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => {
                    sound.tap();
                    onJoinRoom(rm.id);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-slate-50 border border-slate-100 text-left cursor-pointer"
                >
                  <span className={`w-10 h-10 rounded-xl bg-gradient-to-br ${rm.themeColor} text-white flex items-center justify-center shrink-0`}>
                    <Users className="w-4.5 h-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{rm.title}</p>
                    <p className="text-[10px] text-slate-500 tabular-nums">
                      ID: I{shortId} • {rm.listenerCount} online
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-cyan-50 text-cyan-600 text-[10px] font-bold">
                    Join
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

/* ============ CREATE GROUP MODAL ============ */
export function CreateGroupModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, category: RoomCategory) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<RoomCategory>('party');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (title.trim().length < 2) return;
          setSubmitting(true);
          try {
            await onCreate(title.trim(), cat);
            setTitle('');
            onClose();
          } finally {
            setSubmitting(false);
          }
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white text-slate-900 rounded-3xl p-5 space-y-4 shadow-2xl animate-soft-pop"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base">Create Group</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        <input
          type="text"
          required
          minLength={2}
          maxLength={40}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Group / room name"
          className="w-full h-11 px-4 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
        />

        <div className="grid grid-cols-4 gap-2">
          {([
            { id: 'party', label: 'Friends' },
            { id: 'music', label: 'Music' },
            { id: 'game', label: 'Game' },
            { id: 'chill', label: 'Chats' },
          ] as const).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                cat === c.id
                  ? 'border-cyan-400 bg-cyan-50 text-cyan-700'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={submitting || title.trim().length < 2}
          className="w-full py-3 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 text-white font-display font-bold text-sm cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Creating...' : 'Create Group'}
        </button>
      </form>
    </div>
  );
}
