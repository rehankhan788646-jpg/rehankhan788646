import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Camera,
  ChevronLeft,
  ChevronRight,
  Crown,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MoreHorizontal,
  Play,
  Radio,
  Send,
  Share2,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { PresenceUser, UserProfile, VipTier } from '../types';
import { Avatar } from './Avatar';

export interface MomentComment {
  id: string;
  uid: string;
  name: string;
  emoji: string;
  color: string;
  photoUrl?: string;
  text: string;
  createdAt: string;
}

export interface MomentPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorHandle: string;
  authorEmoji: string;
  authorColor: string;
  authorPhotoUrl?: string;
  authorVipTier?: VipTier;
  kind: 'moment' | 'broadcast';
  text: string;
  mediaType: 'none' | 'image' | 'video';
  mediaUrl?: string;
  likes: Array<{ uid: string; name: string }>;
  comments: MomentComment[];
  createdAt: string;
}

function formatTimeAgo(iso: string): string {
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} minute${min === 1 ? '' : 's'} ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Read failed'));
    reader.readAsDataURL(file);
  });
}

interface MomentsModalProps {
  open: boolean;
  onClose: () => void;
  myProfile: UserProfile;
  filterAuthorUid?: string;
  filterAuthorName?: string;
  onOpenUserProfile?: (user: PresenceUser) => void;
  onToast?: (msg: string) => void;
}

export function MomentsModal({
  open,
  onClose,
  myProfile,
  filterAuthorUid,
  filterAuthorName,
  onOpenUserProfile,
  onToast,
}: MomentsModalProps) {
  const [moments, setMoments] = useState<MomentPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [showBroadcastOnly, setShowBroadcastOnly] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [kind, setKind] = useState<'moment' | 'broadcast'>('moment');
  const [mediaType, setMediaType] = useState<'none' | 'image' | 'video'>('none');
  const [mediaUrl, setMediaUrl] = useState('');
  const [videoLinkInput, setVideoLinkInput] = useState('');
  const [posting, setPosting] = useState(false);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadMoments = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterAuthorUid) params.set('authorUid', filterAuthorUid);
    if (showBroadcastOnly) params.set('kind', 'broadcast');
    const qs = params.toString();
    fetch(`/api/moments${qs ? `?${qs}` : ''}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { moments: [] }))
      .then((data) => {
        if (Array.isArray(data.moments)) setMoments(data.moments);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open) return;
    loadMoments();
  }, [open, filterAuthorUid, showBroadcastOnly]);

  if (!open) return null;

  const handlePhotoPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setMediaType('image');
      setMediaUrl(dataUrl);
      setVideoLinkInput('');
    } catch {
      onToast?.('Could not read that image. Try another photo.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handlePost = async () => {
    const finalMediaType =
      mediaType === 'image' && mediaUrl
        ? 'image'
        : videoLinkInput.trim()
          ? 'video'
          : 'none';
    const finalMediaUrl =
      finalMediaType === 'image' ? mediaUrl : videoLinkInput.trim();
    if (!caption.trim() && !finalMediaUrl) {
      onToast?.('Write a message or attach a photo/video first!');
      return;
    }
    setPosting(true);
    try {
      const res = await fetch('/api/moments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorUid: myProfile.uid,
          authorName: myProfile.displayName,
          authorHandle: myProfile.handle,
          authorEmoji: myProfile.avatarEmoji,
          authorColor: myProfile.avatarColor,
          authorPhotoUrl: myProfile.avatarPhotoUrl,
          authorVipTier: myProfile.vipTier,
          kind,
          text: caption.trim(),
          mediaType: finalMediaType,
          mediaUrl: finalMediaUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast?.(data?.error || 'Could not post moment.');
        return;
      }
      if (data.moment) {
        setMoments((prev) => [data.moment, ...prev]);
      }
      setCaption('');
      setMediaType('none');
      setMediaUrl('');
      setVideoLinkInput('');
      setKind('moment');
      setComposerOpen(false);
      onToast?.(kind === 'broadcast' ? 'Broadcast posted to Moments!' : 'Moment posted live!');
    } catch {
      onToast?.('Network error while posting moment.');
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (post: MomentPost) => {
    try {
      const res = await fetch(`/api/moments/${encodeURIComponent(post.id)}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: myProfile.uid, name: myProfile.displayName }),
      });
      const data = await res.json();
      if (res.ok && data.moment) {
        setMoments((prev) => prev.map((m) => (m.id === post.id ? data.moment : m)));
      }
    } catch {
      // ignore
    }
  };

  const handleComment = async (post: MomentPost) => {
    const clean = commentText.trim();
    if (!clean) return;
    try {
      const res = await fetch(`/api/moments/${encodeURIComponent(post.id)}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: myProfile.uid,
          name: myProfile.displayName,
          emoji: myProfile.avatarEmoji,
          color: myProfile.avatarColor,
          photoUrl: myProfile.avatarPhotoUrl,
          text: clean,
        }),
      });
      const data = await res.json();
      if (res.ok && data.moment) {
        setMoments((prev) => prev.map((m) => (m.id === post.id ? data.moment : m)));
        setCommentText('');
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async (post: MomentPost) => {
    try {
      const res = await fetch(
        `/api/moments/${encodeURIComponent(post.id)}?uid=${encodeURIComponent(myProfile.uid)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setMoments((prev) => prev.filter((m) => m.id !== post.id));
        onToast?.('Moment deleted.');
      }
    } finally {
      setMenuId(null);
    }
  };

  const openAuthor = (post: MomentPost) => {
    if (!onOpenUserProfile) return;
    onOpenUserProfile({
      uid: post.authorUid,
      displayName: post.authorName,
      handle: post.authorHandle || 'player',
      avatarEmoji: post.authorEmoji,
      avatarColor: post.authorColor,
      avatarPhotoUrl: post.authorPhotoUrl,
      vipTier: post.authorVipTier || 'none',
      level: 1,
      country: 'India',
      bio: '',
      rankingScore: 0,
      wins: 0,
      currentRoomId: null,
      online: true,
    });
  };

  const myActivity = moments.flatMap((m) => {
    if (m.authorUid !== myProfile.uid) return [];
    const likeNotes = m.likes
      .filter((l) => l.uid !== myProfile.uid)
      .map((l) => ({ id: `${m.id}-l-${l.uid}`, text: `${l.name} liked your moment` }));
    const commentNotes = m.comments
      .filter((c) => c.uid !== myProfile.uid)
      .map((c) => ({ id: c.id, text: `${c.name} commented: "${c.text}"` }));
    return [...likeNotes, ...commentNotes];
  });

  return (
    <div className="fixed inset-0 z-[72] bg-white flex flex-col animate-soft-pop">
      {/* Crisp White Header matching Screenshot 2 */}
      <header className="h-14 px-3.5 flex items-center justify-between border-b border-slate-100 bg-white shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="text-center min-w-0">
          <h2 className="font-display font-bold text-[18px] text-slate-900 truncate">
            {showBroadcastOnly
              ? 'All Broadcasts'
              : filterAuthorName
                ? `${filterAuthorName}'s Moments`
                : 'Moments'}
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Moments notifications"
            className="relative w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {myActivity.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            aria-label="Post Moment"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-800 cursor-pointer"
          >
            <Camera className="w-5 h-5" />
          </button>
        </div>
      </header>

      {showBroadcastOnly && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
          <span className="text-xs font-bold text-amber-800">Showing Broadcast posts only</span>
          <button
            type="button"
            onClick={() => setShowBroadcastOnly(false)}
            className="text-xs font-bold text-amber-700 underline cursor-pointer"
          >
            Show all
          </button>
        </div>
      )}

      {notifOpen && (
        <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-display font-bold text-indigo-900">Activity</span>
            <button
              type="button"
              onClick={() => setNotifOpen(false)}
              className="text-xs text-indigo-600 cursor-pointer"
            >
              Close
            </button>
          </div>
          {myActivity.length === 0 ? (
            <p className="text-xs text-slate-500">No likes or comments on your moments yet.</p>
          ) : (
            myActivity.slice(0, 6).map((n) => (
              <p key={n.id} className="text-xs text-slate-700">
                • {n.text}
              </p>
            ))
          )}
        </div>
      )}

      {/* Moments Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 bg-white pb-20">
        {loading && moments.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading moments...</div>
        ) : moments.length === 0 ? (
          <div className="py-20 px-6 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-tr from-sky-100 via-pink-100 to-amber-100 flex items-center justify-center text-3xl">
              📸
            </div>
            <p className="font-display font-bold text-base text-slate-800">No moments posted yet</p>
            <p className="text-xs text-slate-400 max-w-[240px] mx-auto">
              Share a photo, video link, status, or Broadcast — everyone in ITACHI WORLD will see it here!
            </p>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-display font-bold cursor-pointer shadow-sm"
            >
              Post First Moment
            </button>
          </div>
        ) : (
          moments.map((post) => {
            const isLiked = post.likes.some((l) => l.uid === myProfile.uid);
            const isBroadcast = post.kind === 'broadcast';
            const vipLabel =
              post.authorVipTier === 'diamond'
                ? 'V3'
                : post.authorVipTier === 'gold'
                  ? 'V2'
                  : post.authorVipTier === 'silver'
                    ? 'V1'
                    : null;

            return (
              <article
                key={post.id}
                className={`px-4 py-4 relative ${
                  isBroadcast
                    ? 'bg-gradient-to-r from-[#ffefc8] via-[#fff4df] to-[#ffe6e6]'
                    : 'bg-white'
                }`}
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openAuthor(post)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <Avatar
                      name={post.authorName}
                      emoji={post.authorEmoji}
                      color={post.authorColor}
                      photoUrl={post.authorPhotoUrl}
                      vipTier={post.authorVipTier || 'none'}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`font-display font-bold text-[15px] truncate ${
                            isBroadcast ? 'text-amber-700' : 'text-slate-900'
                          }`}
                        >
                          {post.authorName}
                        </span>
                        {vipLabel && (
                          <span className="px-1.5 py-0.5 rounded-md bg-gradient-to-r from-sky-400 to-indigo-600 text-white text-[9px] font-black inline-flex items-center gap-0.5">
                            <Crown className="w-2.5 h-2.5 fill-current" />
                            {vipLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatTimeAgo(post.createdAt)}
                      </p>
                    </div>
                  </button>

                  {isBroadcast ? (
                    <button
                      type="button"
                      onClick={() => setShowBroadcastOnly(true)}
                      className="text-[12px] font-semibold text-amber-700 hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer mt-1"
                    >
                      All Broadcasts
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setMenuId((cur) => (cur === post.id ? null : post.id))}
                        aria-label="Post options"
                        className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer"
                      >
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                      {menuId === post.id && (
                        <div className="absolute right-0 top-9 z-20 w-32 rounded-xl bg-white shadow-lg border border-slate-100 py-1">
                          {post.authorUid === myProfile.uid ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(post)}
                              className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                openAuthor(post);
                                setMenuId(null);
                              }}
                              className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              View ID
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Caption */}
                {post.text && (
                  <p className="mt-2.5 text-[15px] text-slate-800 leading-relaxed whitespace-pre-wrap break-words pl-[52px]">
                    {post.text}
                  </p>
                )}

                {/* Media Attachment */}
                {post.mediaType === 'image' && post.mediaUrl && (
                  <div className="mt-2.5 pl-[52px]">
                    <img
                      src={post.mediaUrl}
                      alt={post.text || 'Moment photo'}
                      className="rounded-2xl max-h-80 w-auto max-w-full object-cover border border-slate-100 shadow-2xs"
                    />
                  </div>
                )}

                {post.mediaType === 'video' && post.mediaUrl && (
                  <div className="mt-2.5 pl-[52px]">
                    <a
                      href={post.mediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-2xl bg-slate-900 text-white px-4 py-3.5 max-w-[260px] hover:brightness-110 transition"
                    >
                      <span className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-display font-bold truncate">Watch Video</p>
                        <p className="text-[10px] text-white/70 truncate">{post.mediaUrl}</p>
                      </div>
                    </a>
                  </div>
                )}

                {/* Action Icons: Heart | Comment | Share */}
                {!isBroadcast && (
                  <div className="mt-3 pl-[52px] flex items-center gap-7 text-slate-500">
                    <button
                      type="button"
                      onClick={() => handleLike(post)}
                      className={`inline-flex items-center gap-1.5 text-sm font-medium cursor-pointer transition-colors ${
                        isLiked ? 'text-rose-500' : 'hover:text-rose-500'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                      {post.likes.length > 0 && (
                        <span className="tabular-nums text-xs">{post.likes.length}</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenCommentsId((cur) => (cur === post.id ? null : post.id))
                      }
                      className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-indigo-600 cursor-pointer"
                    >
                      <MessageCircle className="w-5 h-5" />
                      {post.comments.length > 0 && (
                        <span className="tabular-nums text-xs">{post.comments.length}</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard
                          ?.writeText(`${post.authorName}: ${post.text || post.mediaUrl || ''}`)
                          .catch(() => {});
                        onToast?.('Moment copied to share!');
                      }}
                      aria-label="Share moment"
                      className="hover:text-sky-600 cursor-pointer"
                    >
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>
                )}

                {/* Liked By Row matching Screenshot 2 */}
                {!isBroadcast && post.likes.length > 0 && (
                  <p className="mt-2.5 pl-[52px] text-[12px] text-slate-600 flex items-center gap-1.5 flex-wrap">
                    <Heart className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {post.likes.map((l) => l.name).join(', ')}
                    </span>
                  </p>
                )}

                {/* Comments Drawer */}
                {openCommentsId === post.id && (
                  <div className="mt-3 pl-[52px] space-y-2">
                    {post.comments.length > 0 && (
                      <div className="rounded-2xl bg-slate-50 p-3 space-y-2">
                        {post.comments.map((c) => (
                          <div key={c.id} className="text-xs text-slate-700 leading-snug">
                            <span className="font-display font-bold text-slate-900 mr-1.5">
                              {c.name}
                            </span>
                            <span>{c.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleComment(post)}
                        placeholder="Write a comment..."
                        className="flex-1 h-9 px-3.5 rounded-full bg-slate-100 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                      <button
                        type="button"
                        onClick={() => handleComment(post)}
                        className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Composer Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setComposerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl animate-soft-pop"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">Post a Moment</h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            {/* Post Mode: Moment vs Broadcast */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setKind('moment')}
                className={`flex-1 py-2 rounded-xl text-xs font-display font-bold cursor-pointer border ${
                  kind === 'moment'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                📸 Moment Post
              </button>
              <button
                type="button"
                onClick={() => setKind('broadcast')}
                className={`flex-1 py-2 rounded-xl text-xs font-display font-bold inline-flex items-center justify-center gap-1 cursor-pointer border ${
                  kind === 'broadcast'
                    ? 'bg-gradient-to-r from-amber-400 to-rose-400 text-white border-transparent'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                <Radio className="w-3.5 h-3.5" /> Broadcast
              </button>
            </div>

            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={3}
              maxLength={600}
              placeholder="What's on your mind? Share it with everyone..."
              className="w-full rounded-2xl border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
            />

            {mediaType === 'image' && mediaUrl && (
              <div className="relative inline-block">
                <img
                  src={mediaUrl}
                  alt="Preview"
                  className="max-h-40 rounded-xl border border-slate-200 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMediaType('none');
                    setMediaUrl('');
                  }}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoPick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" /> Photo
              </button>
              <div className="flex-1 relative">
                <Video className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={videoLinkInput}
                  onChange={(e) => {
                    setVideoLinkInput(e.target.value);
                    if (e.target.value.trim()) {
                      setMediaType('video');
                      setMediaUrl('');
                    }
                  }}
                  placeholder="Optional video URL..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handlePost}
              disabled={posting}
              className="w-full h-11 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-105 text-white font-display font-bold text-sm shadow-md cursor-pointer disabled:opacity-60"
            >
              {posting ? 'Posting...' : kind === 'broadcast' ? 'Send Broadcast' : 'Post Moment'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
