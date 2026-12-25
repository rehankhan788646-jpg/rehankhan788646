import { useEffect, useRef, useState } from 'react';
import {
  Heart,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
  Loader2,
  Link2,
  Sparkles,
  Disc3,
} from 'lucide-react';
import { RoomMusicState, RoomSong, SongCategory } from '../types';
import { sound } from '../lib/sound';

const FAVORITES_KEY = 'itachi_saved_songs_v1';

const CATEGORY_TABS: Array<{ id: SongCategory | 'queue' | 'saved'; label: string; emoji: string }> = [
  { id: 'all', label: 'All Hits', emoji: '🔥' },
  { id: 'hindi', label: 'Hindi', emoji: '🇮🇳' },
  { id: 'bollywood', label: 'Bollywood', emoji: '🎬' },
  { id: 'english', label: 'English', emoji: '🌍' },
  { id: 'urdu', label: 'Urdu', emoji: '🌙' },
  { id: 'marwadi', label: 'Marwadi', emoji: '🏜️' },
  { id: 'queue', label: 'Queue', emoji: '📋' },
  { id: 'saved', label: 'Saved', emoji: '❤️' },
];

const QUICK_SEARCH_CHIPS: Record<SongCategory, string[]> = {
  all: ['Arijit Singh', 'Atif Aslam', 'Kishore Kumar', 'Ed Sheeran', 'Marwadi DJ'],
  hindi: ['Arijit Singh', 'Shreya Ghoshal', 'Jubin Nautiyal', 'Sonu Nigam', 'KK'],
  bollywood: ['Bollywood Party', 'Shah Rukh Khan', '90s Bollywood', 'Romantic Hindi', 'Pritam'],
  english: ['The Weeknd', 'Taylor Swift', 'Alan Walker', 'Justin Bieber', 'Ed Sheeran'],
  urdu: ['Rahat Fateh Ali', 'Nusrat Fateh', 'Atif Aslam', 'Coke Studio', 'Ghazal'],
  marwadi: ['Marwadi Folk', 'Rajasthani DJ', 'Kesariya Balam', 'Seema Mishra', 'Veena Marwadi'],
  custom: [],
};

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const m = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function loadSavedSongs(): RoomSong[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RoomSong[]).slice(0, 60) : [];
  } catch {
    return [];
  }
}

function saveSavedSongs(songs: RoomSong[]) {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(songs.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export type MusicControlAction =
  | 'play'
  | 'toggle'
  | 'queue'
  | 'remove'
  | 'next'
  | 'prev'
  | 'clear'
  | 'volume';

export interface MusicProgress {
  currentTime: number;
  duration: number;
}

/* ============ AUDIO ENGINE (persists across tabs when mounted in App) ============ */
export function RoomAudioEngine({
  music,
  speakerOn,
  localAudioMap,
  onEnded,
  onProgress,
}: {
  music?: RoomMusicState;
  speakerOn: boolean;
  localAudioMap: Map<string, string>;
  onEnded: () => void;
  onProgress?: (p: MusicProgress) => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onEndedRef = useRef(onEnded);
  const onProgressRef = useRef(onProgress);
  onEndedRef.current = onEnded;
  onProgressRef.current = onProgress;

  const song = music?.current || null;
  const resolvedSrc =
    song && song.source !== 'youtube'
      ? song.source === 'local'
        ? localAudioMap.get(song.id) || ''
        : song.audioUrl || ''
      : '';
  const shouldPlay = Boolean(resolvedSrc && music?.isPlaying && speakerOn);
  const volume = Math.max(0, Math.min(1, music?.volume ?? 0.8));

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = speakerOn ? volume : 0;
  }, [volume, speakerOn]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!resolvedSrc) {
      el.pause();
      el.removeAttribute('src');
      el.load();
      onProgressRef.current?.({ currentTime: 0, duration: 0 });
      return;
    }
    if (el.getAttribute('data-song-src') !== resolvedSrc) {
      el.src = resolvedSrc;
      el.setAttribute('data-song-src', resolvedSrc);
      el.currentTime = 0;
    }
    if (shouldPlay) {
      el.play().catch(() => {
        // Browser autoplay guard — user can press Play inside the music drawer
      });
    } else {
      el.pause();
    }
  }, [resolvedSrc, shouldPlay, song?.id]);

  // Listen for manual seek events dispatched from the drawer
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ time: number }>).detail;
      const el = audioRef.current;
      if (el && Number.isFinite(detail?.time)) {
        el.currentTime = Math.max(0, Math.min(el.duration || 0, detail.time));
      }
    };
    window.addEventListener('itachi:music-seek', handler);
    return () => window.removeEventListener('itachi:music-seek', handler);
  }, []);

  return (
    <audio
      ref={audioRef}
      preload="auto"
      onTimeUpdate={(e) => {
        const el = e.currentTarget;
        onProgressRef.current?.({
          currentTime: el.currentTime || 0,
          duration: el.duration || (song?.durationMs ? song.durationMs / 1000 : 0),
        });
      }}
      onLoadedMetadata={(e) => {
        const el = e.currentTarget;
        onProgressRef.current?.({
          currentTime: el.currentTime || 0,
          duration: el.duration || 0,
        });
      }}
      onEnded={() => onEndedRef.current()}
      className="hidden"
    />
  );
}

/* ============ COMPACT IN-ROOM "NO SONGS" / NOW PLAYING PILL ============ */
export function RoomMusicPill({
  music,
  onClick,
  className = '',
}: {
  music?: RoomMusicState;
  onClick: () => void;
  className?: string;
}) {
  const active = Boolean(music?.current);
  const playing = Boolean(music?.current && music.isPlaying);
  return (
    <button
      type="button"
      onClick={() => {
        sound.tap();
        onClick();
      }}
      className={`flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-l-full rounded-r-lg border text-[10px] font-medium cursor-pointer max-w-[138px] transition-all ${
        active
          ? 'bg-gradient-to-r from-cyan-950/90 via-slate-900/90 to-fuchsia-950/80 border-cyan-300/45 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
          : 'bg-black/38 border-white/10 text-white/90 hover:bg-black/50'
      } ${className}`}
    >
      <span
        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 overflow-hidden ${
          active ? 'bg-cyan-500/25 ring-1 ring-cyan-300/60' : 'bg-white/15'
        } ${playing ? 'animate-[spin_6s_linear_infinite]' : ''}`}
      >
        {music?.current?.artworkUrl ? (
          <img
            src={music.current.artworkUrl}
            alt={music.current.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <Music className={`w-3 h-3 ${active ? 'text-cyan-300' : 'text-white/75'}`} />
        )}
      </span>
      <span className="truncate leading-tight">
        {music?.current ? music.current.title : 'No Songs'}
      </span>
      {playing && (
        <span className="flex items-end gap-[2px] h-2.5 shrink-0">
          <span className="w-[2px] bg-cyan-300 rounded-full animate-pulse h-2" />
          <span className="w-[2px] bg-fuchsia-300 rounded-full animate-pulse h-2.5 [animation-delay:120ms]" />
          <span className="w-[2px] bg-cyan-200 rounded-full animate-pulse h-1.5 [animation-delay:240ms]" />
        </span>
      )}
    </button>
  );
}

/* ============ FULL MUSIC PLAYER & SONG LIBRARY DRAWER ============ */
export function RoomMusicDrawer({
  open,
  onClose,
  music,
  speakerOn,
  progress,
  localAudioMap,
  onControl,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  music?: RoomMusicState;
  speakerOn: boolean;
  progress: MusicProgress;
  localAudioMap: Map<string, string>;
  onControl: (action: MusicControlAction, payload?: { song?: RoomSong; index?: number; volume?: number }) => void;
  onToast?: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<SongCategory | 'queue' | 'saved'>('all');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RoomSong[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedSongs, setSavedSongs] = useState<RoomSong[]>(() => loadSavedSongs());
  const [showAddForm, setShowAddForm] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customArtist, setCustomArtist] = useState('');
  const [customCategory, setCustomCategory] = useState<SongCategory>('hindi');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cacheRef = useRef<Map<string, RoomSong[]>>(new Map());

  const currentSong = music?.current || null;
  const queue = music?.queue || [];
  const isPlaying = Boolean(music?.isPlaying);
  const volume = music?.volume ?? 0.8;

  const isSaved = (id: string) => savedSongs.some((s) => s.id === id);

  const toggleSaveSong = (song: RoomSong) => {
    sound.tap();
    setSavedSongs((prev) => {
      const exists = prev.some((s) => s.id === song.id);
      const next = exists ? prev.filter((s) => s.id !== song.id) : [song, ...prev];
      saveSavedSongs(next);
      onToast?.(exists ? 'Removed from Saved' : `Saved "${song.title}"`);
      return next;
    });
  };

  // Fetch songs whenever category tab or debounced search query changes
  useEffect(() => {
    if (!open) return;
    if (activeTab === 'queue' || activeTab === 'saved') return;

    const trimmed = query.trim();
    const cat: SongCategory = activeTab;
    const cacheKey = `${cat}::${trimmed.toLowerCase()}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setResults(cached);
      setErrorMsg('');
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const params = new URLSearchParams({
          category: cat,
          limit: '30',
        });
        if (trimmed) params.set('q', trimmed);
        const res = await fetch(`/api/music/search?${params.toString()}`);
        if (!res.ok) throw new Error('Search failed');
        const data = (await res.json()) as { songs?: RoomSong[] };
        const songs = Array.isArray(data.songs) ? data.songs : [];
        if (!cancelled) {
          cacheRef.current.set(cacheKey, songs);
          setResults(songs);
          if (songs.length === 0) {
            setErrorMsg('No songs found. Try another singer or song title.');
          }
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setErrorMsg('Could not load songs right now. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, trimmed ? 320 : 20);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, activeTab, query]);

  if (!open) return null;

  const handlePlaySong = (song: RoomSong) => {
    sound.success();
    onControl('play', { song });
  };

  const handleQueueSong = (song: RoomSong) => {
    sound.tap();
    onControl('queue', { song });
    onToast?.(`Added "${song.title}" to queue`);
  };

  const handleAddCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = customUrl.trim();
    if (!url) return;
    const ytId = extractYouTubeId(url);
    if (ytId) {
      const song: RoomSong = {
        id: `yt-${ytId}`,
        title: customTitle.trim() || 'YouTube Song',
        artist: customArtist.trim() || 'Full YouTube Track',
        category: customCategory,
        youtubeId: ytId,
        artworkUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        source: 'youtube',
      };
      handlePlaySong(song);
      setCustomUrl('');
      setCustomTitle('');
      setCustomArtist('');
      setShowAddForm(false);
      return;
    }
    if (/^https?:\/\/.+/i.test(url)) {
      const song: RoomSong = {
        id: `direct-${Date.now()}`,
        title: customTitle.trim() || 'Custom Audio Track',
        artist: customArtist.trim() || 'Direct Stream',
        category: customCategory,
        audioUrl: url,
        source: 'direct',
      };
      handlePlaySong(song);
      setCustomUrl('');
      setCustomTitle('');
      setCustomArtist('');
      setShowAddForm(false);
      return;
    }
    onToast?.('Enter a valid YouTube link or MP3 URL');
  };

  const handleLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const id = `local-${Date.now()}`;
    localAudioMap.set(id, objectUrl);
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    const song: RoomSong = {
      id,
      title: cleanName || 'My Song',
      artist: 'Local Device Track',
      category: 'custom',
      source: 'local',
    };
    handlePlaySong(song);
    setShowAddForm(false);
    e.target.value = '';
  };

  const displayList =
    activeTab === 'queue' ? queue : activeTab === 'saved' ? savedSongs : results;

  const pct =
    progress.duration > 0
      ? Math.max(0, Math.min(100, (progress.currentTime / progress.duration) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg h-[86vh] sm:h-[82vh] bg-[linear-gradient(180deg,#0f172a_0%,#091c28_55%,#05131a_100%)] border border-cyan-300/20 text-white rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-soft-pop"
      >
        {/* Top Bar */}
        <div className="px-4 pt-4 pb-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-fuchsia-500 flex items-center justify-center shadow">
              <Music className="w-4 h-4 text-white" />
            </span>
            <div>
              <h3 className="font-display font-extrabold text-base leading-tight">
                ITACHI Songs
              </h3>
              <p className="text-[10px] text-cyan-200/80 leading-tight">
                Hindi • Bollywood • English • Urdu • Marwadi
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                showAddForm
                  ? 'bg-cyan-400 text-slate-900'
                  : 'bg-white/10 hover:bg-white/18 text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Add Song
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close music player"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Now Playing Deck */}
        <div className="px-4 py-3 bg-black/25 border-b border-white/10 shrink-0 space-y-2.5">
          {currentSong?.source === 'youtube' && currentSong.youtubeId && (
            <div className="rounded-xl overflow-hidden bg-black aspect-video max-h-[168px] mx-auto ring-1 ring-cyan-300/30">
              <iframe
                src={`https://www.youtube.com/embed/${currentSong.youtubeId}?autoplay=${isPlaying && speakerOn ? 1 : 0}&rel=0&modestbranding=1`}
                title={currentSong.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          )}

          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl overflow-hidden shrink-0 bg-gradient-to-br from-cyan-500/40 to-fuchsia-500/40 flex items-center justify-center ring-1 ring-white/20 ${
                currentSong && isPlaying ? 'shadow-[0_0_18px_rgba(34,211,238,0.45)]' : ''
              }`}
            >
              {currentSong?.artworkUrl ? (
                <img
                  src={currentSong.artworkUrl}
                  alt={currentSong.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Disc3 className={`w-6 h-6 text-cyan-200 ${currentSong && isPlaying ? 'animate-spin' : ''}`} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-display font-bold text-sm truncate">
                {currentSong ? currentSong.title : 'Pick any song to play'}
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                {currentSong
                  ? `${currentSong.artist}${currentSong.source === 'itunes' ? ' • 30s Preview' : currentSong.source === 'youtube' ? ' • Full YouTube' : currentSong.source === 'local' ? ' • Local File' : ''}`
                  : 'Search Hindi, Bollywood, English, Urdu or Marwadi'}
              </p>
            </div>

            {currentSong && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleSaveSong(currentSong)}
                  aria-label="Save song"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      isSaved(currentSong.id) ? 'fill-rose-500 text-rose-500' : 'text-white/80'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onControl('clear')}
                  aria-label="Stop and clear song"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-rose-500/30 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-white/75" />
                </button>
              </div>
            )}
          </div>

          {/* Progress Bar (for direct/preview/local audio) */}
          {currentSong && currentSong.source !== 'youtube' && (
            <div className="space-y-1">
              <div
                onClick={(e) => {
                  if (!progress.duration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  window.dispatchEvent(
                    new CustomEvent('itachi:music-seek', {
                      detail: { time: ratio * progress.duration },
                    })
                  );
                }}
                className="h-1.5 w-full rounded-full bg-white/15 cursor-pointer overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-[width] duration-150"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
                <span>{formatTime(progress.currentTime)}</span>
                <span>{formatTime(progress.duration)}</span>
              </div>
            </div>
          )}

          {/* Playback Controls + Volume */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 max-w-[145px]">
              {volume === 0 || !speakerOn ? (
                <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 text-cyan-300 shrink-0" />
              )}
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => onControl('volume', { volume: Number(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer h-1"
                aria-label="Music volume"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onControl('prev')}
                disabled={!currentSong}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                aria-label="Previous song"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentSong && displayList[0]) {
                    handlePlaySong(displayList[0]);
                  } else {
                    onControl('toggle');
                  }
                }}
                className="w-10 h-10 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 flex items-center justify-center shadow-md cursor-pointer"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <Pause className="w-4.5 h-4.5 fill-current" />
                ) : (
                  <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onControl('next')}
                disabled={!currentSong && queue.length === 0}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                aria-label="Next song"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('queue')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer shrink-0"
            >
              <ListMusic className="w-3.5 h-3.5 text-cyan-300" />
              <span className="tabular-nums">{queue.length}</span>
            </button>
          </div>
        </div>

        {/* Add Custom Song Form (YouTube / Direct MP3 / Local File) */}
        {showAddForm && (
          <form
            onSubmit={handleAddCustomUrl}
            className="px-4 py-3 bg-cyan-950/55 border-b border-cyan-300/20 space-y-2.5 shrink-0"
          >
            <p className="text-[11px] font-bold text-cyan-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Add Full YouTube Song, MP3 Link, or Local Audio
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="Paste YouTube link or MP3 URL"
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-black/35 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 h-9 rounded-xl bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
              >
                Play
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Song title"
                className="h-8 px-2.5 rounded-lg bg-black/30 border border-white/10 text-[11px] text-white placeholder:text-slate-400"
              />
              <input
                type="text"
                value={customArtist}
                onChange={(e) => setCustomArtist(e.target.value)}
                placeholder="Singer"
                className="h-8 px-2.5 rounded-lg bg-black/30 border border-white/10 text-[11px] text-white placeholder:text-slate-400"
              />
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as SongCategory)}
                className="h-8 px-2 rounded-lg bg-slate-900 border border-white/15 text-[11px] text-white"
              >
                <option value="hindi">Hindi</option>
                <option value="bollywood">Bollywood</option>
                <option value="english">English</option>
                <option value="urdu">Urdu</option>
                <option value="marwadi">Marwadi</option>
              </select>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleLocalFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-300" /> Upload MP3 / Audio from Device
              </button>
              <span className="text-[10px] text-slate-400">Plays full track</span>
            </div>
          </form>
        )}

        {/* Search Input & Category Pills */}
        <div className="px-4 pt-2.5 pb-2 space-y-2 shrink-0">
          {activeTab !== 'queue' && activeTab !== 'saved' && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any Hindi, Bollywood, English, Urdu or Marwadi song..."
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
          )}

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORY_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    sound.tap();
                    setActiveTab(tab.id);
                    if (tab.id === 'queue' || tab.id === 'saved') setQuery('');
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 shadow'
                      : 'bg-white/10 text-slate-200 hover:bg-white/18'
                  }`}
                >
                  <span>{tab.emoji}</span>
                  <span>{tab.label}</span>
                  {tab.id === 'queue' && queue.length > 0 && (
                    <span className="ml-0.5 text-[10px] opacity-80">({queue.length})</span>
                  )}
                  {tab.id === 'saved' && savedSongs.length > 0 && (
                    <span className="ml-0.5 text-[10px] opacity-80">({savedSongs.length})</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Singer/Mood Chips */}
          {activeTab !== 'queue' && activeTab !== 'saved' && QUICK_SEARCH_CHIPS[activeTab].length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_SEARCH_CHIPS[activeTab].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    sound.tap();
                    setQuery(chip);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                    query.toLowerCase() === chip.toLowerCase()
                      ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Song List */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1.5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-cyan-200">
              <Loader2 className="w-6 h-6 animate-spin" />
              <p className="text-xs font-medium">Loading songs...</p>
            </div>
          ) : displayList.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-slate-400">
              <Music className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs font-medium">
                {activeTab === 'queue'
                  ? 'Queue is empty. Tap + on any song to queue it.'
                  : activeTab === 'saved'
                  ? 'No saved songs yet. Tap the heart on any song to save it.'
                  : errorMsg || 'No songs found.'}
              </p>
            </div>
          ) : (
            displayList.map((song, idx) => {
              const isCurrent = currentSong?.id === song.id;
              return (
                <div
                  key={`${song.id}-${idx}`}
                  className={`flex items-center gap-2.5 p-2 rounded-2xl border transition-colors ${
                    isCurrent
                      ? 'bg-cyan-500/20 border-cyan-300/45'
                      : 'bg-white/5 hover:bg-white/10 border-white/5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePlaySong(song)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-slate-800 flex items-center justify-center">
                      {song.artworkUrl ? (
                        <img
                          src={song.artworkUrl}
                          alt={song.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Music className="w-5 h-5 text-cyan-300" />
                      )}
                      <span
                        className={`absolute inset-0 bg-black/35 flex items-center justify-center ${
                          isCurrent ? 'opacity-100' : 'opacity-0 hover:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 text-white fill-current" />
                        ) : (
                          <Play className="w-4 h-4 text-white fill-current ml-0.5" />
                        )}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs sm:text-[13px] font-bold truncate ${isCurrent ? 'text-cyan-200' : 'text-white'}`}>
                        {song.title}
                      </p>
                      <p className="text-[11px] text-slate-300 truncate">{song.artist}</p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-bold uppercase text-cyan-200/90">
                      {song.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSaveSong(song)}
                      aria-label="Favorite song"
                      className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          isSaved(song.id) ? 'fill-rose-500 text-rose-500' : 'text-slate-400'
                        }`}
                      />
                    </button>
                    {activeTab === 'queue' ? (
                      <button
                        type="button"
                        onClick={() => onControl('remove', { index: idx })}
                        aria-label="Remove from queue"
                        className="w-7 h-7 rounded-full hover:bg-rose-500/25 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleQueueSong(song)}
                        aria-label="Add to queue"
                        className="w-7 h-7 rounded-full bg-white/10 hover:bg-cyan-400/30 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-cyan-200" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
