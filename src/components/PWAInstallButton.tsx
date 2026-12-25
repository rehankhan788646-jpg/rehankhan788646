import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  FileJson,
  Maximize2,
  MessageCircle,
  Minimize2,
  RefreshCw,
  Server,
  Share2,
  Smartphone,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const SHARED_APP_URL =
  'https://ais-pre-zb4z2zwor5dg4m6vavw3qw-1030838681567.asia-northeast1.run.app';

interface LiveServerInfo {
  ok: boolean;
  status: string;
  name: string;
  packageId: string;
  version: string;
  display: string;
  uptimeSeconds: number;
  connectedUsers: number;
  activeRooms: number;
  serverUrl: string;
  wsUrl: string;
  sharedAppUrl: string;
  manifestUrl: string;
  twaManifestUrl: string;
  androidConfigUrl: string;
  assetLinksUrl: string;
  features: string[];
  latencyMs?: number;
}

function formatUptime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${s % 60}s`;
  return `${s}s`;
}

export function PWAInstallButton({
  variant = 'row',
}: {
  variant?: 'row' | 'pill';
}) {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'http' | 'ws' | 'link' | 'zip' | 'fullzip' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const [statusNote, setStatusNote] = useState('');
  const [zipBusy, setZipBusy] = useState(false);
  const [fullZipBusy, setFullZipBusy] = useState(false);
  const [serverInfo, setServerInfo] = useState<LiveServerInfo | null>(null);
  const [serverLoading, setServerLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const fetchServerInfo = useCallback(async () => {
    setServerLoading(true);
    setServerError('');
    const startedAt = performance.now();
    try {
      const res = await fetch('/api/server/info', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as LiveServerInfo;
      setServerInfo({
        ...data,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      });
    } catch {
      setServerError('Unable to reach live server right now. Check connection and retry.');
    } finally {
      setServerLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchServerInfo();
    }
  }, [open, fetchServerInfo]);

  const activeServerUrl = serverInfo?.serverUrl || SHARED_APP_URL;
  const activeWsUrl =
    serverInfo?.wsUrl || SHARED_APP_URL.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');

  const handleInstallNow = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        setStatusNote('ITACHI WORLD is now installed in standalone Phone App Mode!');
        return;
      }
    }
    setStatusNote(
      isIOS
        ? 'Tap Share → Add to Home Screen in Safari to install the phone app.'
        : 'Open Chrome ⋮ menu → Install app / Add to Home screen to install.'
    );
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        setIsFullscreen(true);
        setStatusNote('Switched to Full-Screen App Mode.');
      } else {
        await document.exitFullscreen?.();
        setIsFullscreen(false);
        setStatusNote('Exited Full-Screen mode.');
      }
    } catch {
      setStatusNote('Full-screen mode is controlled by your browser/device.');
    }
  };

  const currentOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : SHARED_APP_URL;
  const activeZipUrl = `${currentOrigin}/ITACHI-WORLD-Android-Project.zip`;
  const activeApiZipUrl = `${currentOrigin}/api/apk/download-project`;
  const activeFullZipUrl = `${currentOrigin}/ITACHI-WORLD-FULL-SOURCE-CODE.zip`;
  const activeApiFullZipUrl = `${currentOrigin}/api/apk/download-full-project`;

  const handleCopy = (value: string, field: 'http' | 'ws' | 'link' | 'zip' | 'fullzip') => {
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // ignore
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleDownloadProjectZip = async () => {
    setZipBusy(true);
    try {
      let res = await fetch('/api/apk/download-project', { cache: 'no-store' });
      if (!res.ok) {
        res = await fetch('/ITACHI-WORLD-Android-Project.zip', { cache: 'no-store' });
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();

      // 1) Try native Android Share sheet (works inside mobile WebViews & saves to Files/Drive)
      const zipFile = new File([blob], 'ITACHI-WORLD-Android-Project.zip', {
        type: 'application/zip',
      });
      const nav = navigator as Navigator & {
        canShare?: (data: { files?: File[] }) => boolean;
        share?: (data: { files?: File[]; title?: string }) => Promise<void>;
      };
      if (isInIframe && nav.canShare?.({ files: [zipFile] }) && nav.share) {
        try {
          await nav.share({
            files: [zipFile],
            title: 'ITACHI WORLD Android Studio Project',
          });
          setStatusNote('Share menu khul gaya! "Save to Files" ya Drive chuno.');
          return;
        } catch {
          // User cancelled or blocked — fall through to normal download
        }
      }

      // 2) Standard Blob download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ITACHI-WORLD-Android-Project.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatusNote(
        isInIframe
          ? 'Agar preview me file save na ho, to neeche "Open Direct Link" ya AI Studio Files tab se ITACHI-WORLD-Android-Project.zip download karein.'
          : 'ITACHI-WORLD-Android-Project.zip download shuru ho gaya!'
      );
    } catch {
      handleCopy(activeZipUrl, 'zip');
      setStatusNote(
        'Direct download fail hua — link copy ho gaya hai. Chrome me kholne se pehle AI Studio me Publish / Share update karein.'
      );
    } finally {
      setZipBusy(false);
    }
  };

  const handleDownloadFullZip = async () => {
    setFullZipBusy(true);
    try {
      let res = await fetch('/api/apk/download-full-project', { cache: 'no-store' });
      if (!res.ok) {
        res = await fetch('/ITACHI-WORLD-FULL-SOURCE-CODE.zip', { cache: 'no-store' });
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();

      const zipFile = new File([blob], 'ITACHI-WORLD-FULL-SOURCE-CODE.zip', {
        type: 'application/zip',
      });
      const nav = navigator as Navigator & {
        canShare?: (data: { files?: File[] }) => boolean;
        share?: (data: { files?: File[]; title?: string }) => Promise<void>;
      };
      if (isInIframe && nav.canShare?.({ files: [zipFile] }) && nav.share) {
        try {
          await nav.share({
            files: [zipFile],
            title: 'ITACHI WORLD Full Project Source Code',
          });
          setStatusNote('Share menu khul gaya! "Save to Files" ya Drive chuno.');
          return;
        } catch {
          // fall through to normal download
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ITACHI-WORLD-FULL-SOURCE-CODE.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatusNote(
        isInIframe
          ? 'Agar preview me file save na ho, to AI Studio Files tab → public → ITACHI-WORLD-FULL-SOURCE-CODE.zip se download karein.'
          : 'ITACHI-WORLD-FULL-SOURCE-CODE.zip download shuru ho gaya!'
      );
    } catch {
      handleCopy(activeFullZipUrl, 'fullzip');
      setStatusNote(
        'Direct download fail hua — Full ZIP link copy ho gaya hai. Chrome me kholne se pehle Publish / Share update karein.'
      );
    } finally {
      setFullZipBusy(false);
    }
  };

  return (
    <>
      {variant === 'pill' ? (
        <button
          type="button"
          onClick={() => {
            setStatusNote('');
            setOpen(true);
          }}
          className="h-9 px-3 rounded-xl bg-gradient-to-r from-cyan-50 to-sky-50 hover:from-cyan-100 hover:to-sky-100 border border-cyan-200/70 text-cyan-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{isInstalled ? 'App Active' : 'APK Mode'}</span>
          <span className="sm:hidden">APK</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            setStatusNote('');
            setOpen(true);
          }}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 bg-gradient-to-r from-cyan-50/90 via-sky-50/80 to-indigo-50/70 hover:brightness-98 transition-all cursor-pointer text-left"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Smartphone className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display font-bold text-[15px] text-slate-900 truncate">
                {isInstalled ? 'Phone App Mode Active' : 'Install ITACHI on Phone'}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {isInIframe
                  ? 'Link copy karke Chrome me kholo → App icon phone me lag jayega'
                  : 'One-tap phone install · Home screen icon · Live server'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-sky-600 text-white text-xs font-bold shrink-0">
            {isInstalled ? 'Manage' : 'Install'}
          </span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white text-slate-900 rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-soft-pop"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 text-white p-5 flex items-start justify-between gap-3 shrink-0">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider mb-1.5">
                  <Sparkles className="w-3 h-3" />
                  ITACHI WORLD · App &amp; Server
                </div>
                <h3 className="font-display font-extrabold text-xl leading-tight">
                  Phone App Mode &amp; APK Server
                </h3>
                <p className="text-xs text-white/90 mt-1">
                  Run fullscreen like a native app backed by your live WebSocket server.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close APK Mode dialog"
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 overflow-y-auto pb-safe">
              {/* Real Home Screen Icon Preview + Chrome Install Guide */}
              <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-sky-50 p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-3.5">
                  <div className="flex flex-col items-center shrink-0">
                    <img
                      src="/pwa-192x192.png"
                      alt="ITACHI app icon"
                      className="w-14 h-14 rounded-2xl shadow-md ring-2 ring-white"
                    />
                    <span className="text-[10px] font-bold text-slate-700 mt-1">ITACHI</span>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-display font-extrabold text-sm text-slate-900 leading-snug">
                      {isInIframe
                        ? 'Phone App Drawer me Icon kaise layein'
                        : 'Add ITACHI Icon to Your Phone'}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {isInIframe
                        ? 'Abhi aap AI Studio preview ke andar ho, isliye yahan se seedha icon nahi ban sakta. Neeche ka link Copy karke Google Chrome me kholo.'
                        : 'Install dabao ya Chrome ⋮ menu se "Add to Home screen / Install app" chuno.'}
                    </p>
                  </div>
                </div>

                {isInIframe ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={SHARED_APP_URL}
                        className="flex-1 min-w-0 rounded-xl border border-cyan-200 bg-white px-3 py-2 text-[11px] text-slate-800 truncate font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          handleCopy(SHARED_APP_URL, 'link');
                          setStatusNote(
                            'Link copy ho gaya! Ab phone ka Google Chrome kholo, paste karo, phir ⋮ → Install app dabao.'
                          );
                        }}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 hover:brightness-105 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                      >
                        {copiedField === 'link' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedField === 'link' ? 'Copied' : 'Copy Link'}
                      </button>
                    </div>
                    <ol className="text-[11px] text-slate-700 space-y-1 list-decimal pl-4">
                      <li>Upar <strong>Copy Link</strong> button dabao.</li>
                      <li>Phone me <strong>Google Chrome</strong> open karke link paste &amp; open karo.</li>
                      <li>Upar <strong>⋮ menu → Install app / Add to Home screen</strong> dabao — <strong>ITACHI</strong> icon aapke phone me aa jayega!</li>
                    </ol>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleInstallNow}
                      className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-600 hover:brightness-105 text-white text-sm font-display font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      {isInstalled ? 'Installed on Phone' : 'Install Phone App'}
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-display font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isFullscreen ? (
                        <>
                          <Minimize2 className="w-4 h-4" /> Exit Full-Screen
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-4 h-4" /> Full-Screen App
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Zero-Warning Friend Share & WhatsApp APK Guide */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Share2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-xs text-emerald-950">
                      Dusre Phone me Install Karein (Bina Warning)
                    </p>
                    <p className="text-[11px] text-emerald-900/85 leading-relaxed">
                      WhatsApp par <code>.apk</code> file bhejne par <b>&quot;This file may be harmful&quot;</b> warning Android khud dikhata hai — usme green <b>&quot;Open file&quot;</b> → <b>Allow → Install anyway</b> tap karein.
                      Bina kisi warning ke aur sahi Gmail login ke liye dosto ko seedha <b>App Link</b> share karein:
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `ITACHI WORLD join karo! Bina warning install karne ke liye link Chrome me kholo aur ⋮ → Install app dabao:\n${SHARED_APP_URL}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3 rounded-xl bg-[#25D366] hover:brightness-105 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Share on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      handleCopy(SHARED_APP_URL, 'link');
                      setStatusNote(
                        'App link copy ho gaya! Kisi bhi phone ke Chrome me kholkar ⋮ → Install app dabao.'
                      );
                    }}
                    className="py-2.5 px-3 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedField === 'link' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedField === 'link' ? 'Copied!' : 'Copy App Link'}
                  </button>
                </div>
              </div>

              {statusNote && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                  {statusNote}
                </div>
              )}

              {/* Live Server Status Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-950 text-slate-100 p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                      <Server className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                        {serverError ? 'Server Unreachable' : 'Live Server Online'}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        Package: {serverInfo?.packageId || 'com.itachiworld.app'} · v
                        {serverInfo?.version || '1.0.0'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={fetchServerInfo}
                    disabled={serverLoading}
                    aria-label="Refresh server status"
                    className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${serverLoading ? 'animate-spin' : ''}`} />
                    Check
                  </button>
                </div>

                {serverError ? (
                  <p className="text-[11px] text-rose-300 bg-rose-500/15 border border-rose-400/20 rounded-xl px-3 py-2">
                    {serverError}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-2 text-center">
                      <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                        <Activity className="w-3 h-3 text-emerald-400" /> Ping
                      </p>
                      <p className="font-display font-bold text-sm text-white tabular-nums mt-0.5">
                        {serverInfo?.latencyMs ? `${serverInfo.latencyMs}ms` : '—'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-2 text-center">
                      <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                        <Wifi className="w-3 h-3 text-cyan-400" /> Users
                      </p>
                      <p className="font-display font-bold text-sm text-white tabular-nums mt-0.5">
                        {serverInfo ? serverInfo.connectedUsers : '—'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-2 text-center">
                      <p className="text-[10px] text-slate-400">Rooms</p>
                      <p className="font-display font-bold text-sm text-white tabular-nums mt-0.5">
                        {serverInfo ? serverInfo.activeRooms : '—'}
                        {serverInfo ? (
                          <span className="text-[9px] text-slate-400 font-normal block">
                            Up {formatUptime(serverInfo.uptimeSeconds)}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                )}

                {/* Copyable HTTPS & WSS Endpoints */}
                <div className="space-y-2 pt-1">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      HTTPS Server URL (for APK / Phone)
                    </p>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={activeServerUrl}
                        className="flex-1 min-w-0 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] text-cyan-200 truncate"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopy(activeServerUrl, 'http')}
                        className="px-2.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedField === 'http' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedField === 'http' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Live WebSocket URL (Voice &amp; Chat)
                    </p>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={activeWsUrl}
                        className="flex-1 min-w-0 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] text-emerald-200 truncate"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopy(activeWsUrl, 'ws')}
                        className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedField === 'ws' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedField === 'ws' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Honest Direct Install, Play Store & Server Info */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-3.5 space-y-2.5">
                <p className="font-display font-bold text-xs text-indigo-950">
                  Direct Phone Install (No Extra App Needed)
                </p>
                <p className="text-[11px] text-indigo-900/85 leading-relaxed">
                  Tap <strong>Install Phone App</strong> above to add <strong>ITACHI WORLD</strong>{' '}
                  straight to your phone&apos;s home screen in full-screen standalone mode — completely
                  free, zero external apps required, and connected live to this server.
                </p>
                <div className="rounded-xl bg-white/90 border border-indigo-200/70 p-2.5 text-[11px] text-slate-700 space-y-1">
                  <p>
                    <strong>Play Store Note:</strong> No website can compile/upload directly to
                    Google Play Store for free. Google Play requires a one-time <strong>$25 USD</strong>{' '}
                    Developer account and a signed Android <code>.aab</code> bundle.
                  </p>
                  <p>
                    <strong>Server Note:</strong> An AI cannot run as a free server, so this app
                    already runs on its built-in live server right here (and you can also host on
                    free tiers like Render, Railway, or Firebase Spark later).
                  </p>
                </div>
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 space-y-2">
                    <p className="text-[11px] font-display font-bold text-emerald-950">
                      Complete App Project (.zip · Frontend + Server + Android + Firebase)
                    </p>
                    <button
                      type="button"
                      disabled={fullZipBusy}
                      onClick={handleDownloadFullZip}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-105 text-white text-xs font-display font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-4 h-4" />
                      {fullZipBusy
                        ? 'Preparing Full Project ZIP...'
                        : 'Download Full App Project (.zip · ~6.7 MB)'}
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={activeApiFullZipUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-3 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Open Full ZIP Link
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          handleCopy(activeFullZipUrl, 'fullzip');
                          setStatusNote('Full Project ZIP link copy ho gaya! Chrome me paste karke download karein.');
                        }}
                        className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedField === 'fullzip' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedField === 'fullzip' ? 'Copied!' : 'Copy Full ZIP Link'}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={zipBusy}
                    onClick={handleDownloadProjectZip}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-105 text-white text-xs font-display font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    {zipBusy
                      ? 'Preparing ZIP...'
                      : 'Download / Save Android Project (.zip)'}
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={activeApiZipUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-50 text-indigo-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Open Direct Link
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        handleCopy(activeZipUrl, 'zip');
                        setStatusNote('ZIP link copy ho gaya! Chrome me paste karke download karein.');
                      }}
                      className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedField === 'zip' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedField === 'zip' ? 'Copied!' : 'Copy ZIP Link'}
                    </button>
                  </div>
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
                    <strong>Best Way (100% Working):</strong> AI Studio me neeche <strong>Files</strong> tab (📁) kholo → <code>public</code> folder → <strong>ITACHI-WORLD-FULL-SOURCE-CODE.zip</strong> (pura project) ya <strong>ITACHI-WORLD-Android-Project.zip</strong> (Android APK project) par tap karke download karo. (Ya Share/Publish update karne ke baad Chrome me link kholo.)
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href="/api/apk/download-manifest"
                    download="twa-manifest.json"
                    className="py-2.5 px-3 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-100/60 text-indigo-900 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5 text-indigo-600" />
                    twa-manifest.json
                  </a>
                  <a
                    href="/api/apk/config?download=1"
                    download="itachi-world-android-config.json"
                    className="py-2.5 px-3 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-100/60 text-indigo-900 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-indigo-600" />
                    Android Config
                  </a>
                </div>
              </div>

              {/* APK File via PWABuilder */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-1.5">
                <p className="font-display font-bold text-xs text-slate-900">
                  Real .APK File Chahiye? (PWABuilder — Free)
                </p>
                <ol className="text-[11px] text-slate-600 space-y-1 list-decimal pl-4">
                  <li>Chrome me <strong>pwabuilder.com</strong> open karo.</li>
                  <li>Upar wala app link paste karke <strong>Start</strong> dabao.</li>
                  <li><strong>Package for Stores → Android</strong> select karke <strong>.APK</strong> download aur install karo (live server connected rahega).</li>
                </ol>
              </div>

              {/* Live Auto-Update Assurance */}
              <div className="rounded-2xl bg-sky-50 border border-sky-200/70 p-3.5 flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <RefreshCw className="w-4 h-4" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-display font-bold text-xs text-slate-900">
                    Live Auto-Update Enabled
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Even after installing App Mode or the APK, whenever you message here to add new
                    features or fixes, the app updates automatically from your live server.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AutoInstallBanner() {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('itachi_install_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });

  if (!isInstallable || isInstalled || dismissed) return null;

  return (
    <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[65] w-[calc(100%-24px)] max-w-md rounded-2xl bg-gradient-to-r from-cyan-600 via-sky-600 to-indigo-600 text-white px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-2.5 animate-soft-pop">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <Smartphone className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="font-display font-bold text-xs truncate">Install ITACHI WORLD App</p>
          <p className="text-[10px] text-white/85 truncate">One tap · Full-screen phone mode</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={async () => {
            await install();
          }}
          className="px-3 py-1.5 rounded-full bg-white text-indigo-700 text-[11px] font-display font-extrabold cursor-pointer shadow-xs"
        >
          Install
        </button>
        <button
          type="button"
          aria-label="Dismiss install banner"
          onClick={() => {
            setDismissed(true);
            try {
              sessionStorage.setItem('itachi_install_banner_dismissed', '1');
            } catch {
              // ignore
            }
          }}
          className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
