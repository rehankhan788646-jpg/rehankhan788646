import { useEffect, useRef, useState } from 'react';
import {
  Film,
  Link2,
  Loader2,
  Play,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { sound } from '../lib/sound';

export type YouTubeSafeCategory =
  | 'all'
  | 'hindi_songs'
  | 'english_songs'
  | 'urdu_marwadi'
  | 'hindi_movies'
  | 'english_movies'
  | 'videos';

export interface YouTubeVideoItem {
  id: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
  views?: string;
  category: YouTubeSafeCategory;
}

const YT_TABS: Array<{ id: YouTubeSafeCategory; label: string; emoji: string }> = [
  { id: 'all', label: 'All', emoji: '🔥' },
  { id: 'hindi_songs', label: 'Hindi Songs', emoji: '🇮🇳' },
  { id: 'english_songs', label: 'English Songs', emoji: '🌍' },
  { id: 'urdu_marwadi', label: 'Urdu & Marwadi', emoji: '🌙' },
  { id: 'hindi_movies', label: 'Hindi Movies', emoji: '🎬' },
  { id: 'english_movies', label: 'English Movies', emoji: '🍿' },
  { id: 'videos', label: 'Videos & Comedy', emoji: '😂' },
];

const QUICK_CHIPS: Record<YouTubeSafeCategory, string[]> = {
  all: ['Arijit Singh', 'Bollywood Comedy Movie', 'Ed Sheeran', 'Kapil Sharma', 'Marwadi Song'],
  hindi_songs: ['Arijit Singh', 'Shreya Ghoshal', '90s Bollywood', 'Jubin Nautiyal', 'KK Hits'],
  english_songs: ['Ed Sheeran', 'The Weeknd', 'Taylor Swift', 'Alan Walker', 'Justin Bieber'],
  urdu_marwadi: ['Atif Aslam', 'Rahat Fateh Ali', 'Coke Studio', 'Seema Mishra', 'Kesariya Balam'],
  hindi_movies: ['Family Comedy Movie', 'South Hindi Dubbed', 'Akshay Kumar Comedy', 'Chillar Party', 'Classic Bollywood'],
  english_movies: ['Family Adventure Movie', 'Animated Full Movie', 'Sci-Fi Full Movie', 'Comedy Full Movie'],
  videos: ['Kapil Sharma Show', 'Cricket Highlights', 'Hindi Cartoons', 'Moral Stories', 'Travel Vlog'],
};

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const m = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function YouTubeSafeBrowser({
  open,
  onClose,
  currentVideoUrl,
  onSelectVideo,
  onClearVideo,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  currentVideoUrl?: string;
  onSelectVideo: (video: { url: string; title: string }) => void;
  onClearVideo: () => void;
  onToast?: (msg: string) => void;
}) {
  const [category, setCategory] = useState<YouTubeSafeCategory>('all');
  const [query, setQuery] = useState('');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [blockedMsg, setBlockedMsg] = useState('');
  const [showPasteUrl, setShowPasteUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const cacheRef = useRef<Map<string, YouTubeVideoItem[]>>(new Map());

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    const cacheKey = `${category}::${trimmed.toLowerCase()}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setVideos(cached);
      setErrorMsg('');
      setBlockedMsg('');
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMsg('');
      setBlockedMsg('');
      try {
        const params = new URLSearchParams({
          category,
          limit: '24',
        });
        if (trimmed) params.set('q', trimmed);
        const res = await fetch(`/api/youtube/search?${params.toString()}`);
        const data = (await res.json()) as {
          videos?: YouTubeVideoItem[];
          blocked?: boolean;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || data.blocked) {
          setVideos([]);
          setBlockedMsg(
            data.error || 'Family Safe Mode: Only clean songs, videos, and full movies are allowed.'
          );
          return;
        }
        const list = Array.isArray(data.videos) ? data.videos : [];
        cacheRef.current.set(cacheKey, list);
        setVideos(list);
        if (list.length === 0) {
          setErrorMsg('No videos found. Try another movie, song, or singer name.');
        }
      } catch {
        if (!cancelled) {
          setVideos([]);
          setErrorMsg('Could not load YouTube videos right now. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, trimmed ? 360 : 20);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, category, query]);

  if (!open) return null;

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(urlDraft);
    if (!id) {
      onToast?.('Paste a valid YouTube link or 11-character video ID.');
      return;
    }
    sound.success();
    onSelectVideo({
      url: `https://www.youtube.com/watch?v=${id}`,
      title: 'YouTube Watch Together',
    });
    setUrlDraft('');
    setShowPasteUrl(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl h-[88vh] sm:h-[84vh] bg-[linear-gradient(180deg,#0f172a_0%,#091620_60%,#050d14_100%)] border border-white/15 text-white rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-soft-pop"
      >
        {/* Header */}
        <div className="px-4 pt-4 pb-2.5 flex items-center justify-between gap-2 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-6 rounded-md bg-red-600 flex items-center justify-center shrink-0 shadow">
              <Play className="w-3.5 h-3.5 text-white fill-current ml-0.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display font-extrabold text-sm sm:text-base truncate">
                  YouTube Watch Together
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold shrink-0">
                  <ShieldCheck className="w-3 h-3" /> Safe Mode
                </span>
              </div>
              <p className="text-[10px] text-slate-300 truncate">
                Family-safe Hindi & English songs, videos & full movies
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowPasteUrl((v) => !v)}
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                showPasteUrl ? 'bg-red-600 text-white' : 'bg-white/10 hover:bg-white/18 text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" /> URL
            </button>
            {currentVideoUrl && (
              <button
                type="button"
                onClick={() => {
                  onClearVideo();
                  onClose();
                }}
                aria-label="Clear room video"
                className="w-8 h-8 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close YouTube browser"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Paste URL Form */}
        {showPasteUrl && (
          <form
            onSubmit={handlePasteSubmit}
            className="px-4 py-2.5 bg-red-950/35 border-b border-red-400/20 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="Paste YouTube link or 11-char video ID..."
              className="flex-1 h-9 px-3 rounded-xl bg-black/40 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-red-400"
            />
            <button
              type="submit"
              className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              Play
            </button>
          </form>
        )}

        {/* Search & Category Filter */}
        <div className="px-4 pt-2.5 pb-2 space-y-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Hindi/English songs, videos, full movies..."
              className="w-full h-10 pl-9 pr-9 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {YT_TABS.map((t) => {
              const active = category === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.tap();
                    setCategory(t.id);
                    setQuery('');
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer transition-colors ${
                    active
                      ? 'bg-red-600 text-white shadow'
                      : 'bg-white/10 text-slate-200 hover:bg-white/18'
                  }`}
                >
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_CHIPS[category].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  sound.tap();
                  setQuery(chip);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                  query.toLowerCase() === chip.toLowerCase()
                    ? 'border-red-400 bg-red-500/20 text-red-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Video Grid */}
        <div className="flex-1 overflow-y-auto px-4 pb-5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-cyan-200">
              <Loader2 className="w-6 h-6 animate-spin" />
              <p className="text-xs font-medium">Loading safe videos & movies...</p>
            </div>
          ) : blockedMsg ? (
            <div className="py-14 px-4 text-center space-y-2.5 max-w-sm mx-auto">
              <span className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </span>
              <p className="text-sm font-bold text-white">Blocked by Family Safe Mode</p>
              <p className="text-xs text-slate-300 leading-relaxed">{blockedMsg}</p>
            </div>
          ) : videos.length === 0 ? (
            <div className="py-16 text-center space-y-2 text-slate-400">
              <Film className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs">{errorMsg || 'No videos found.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {videos.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    sound.success();
                    onSelectVideo({
                      url: `https://www.youtube.com/watch?v=${v.id}`,
                      title: v.title,
                    });
                    onClose();
                  }}
                  className="group text-left rounded-2xl overflow-hidden bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute inset-0 bg-black/25 group-hover:bg-black/40 flex items-center justify-center transition-colors">
                      <span className="w-11 h-11 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-lg opacity-90 group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    </span>
                    <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-white tabular-nums">
                      {v.duration}
                    </span>
                  </div>
                  <div className="p-2.5 space-y-1">
                    <p className="text-xs font-bold text-white line-clamp-2 leading-snug">
                      {v.title}
                    </p>
                    <p className="text-[10px] text-slate-300 truncate">
                      {v.channel}
                      {v.views ? ` • ${v.views}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
