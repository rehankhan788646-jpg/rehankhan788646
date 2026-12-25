import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getLastAuthMethod,
  isAndroidWebView,
  loginWithEmail,
  loginWithFacebook,
  loginWithGoogle,
  registerWithEmail,
} from '../lib/firebase';
import {
  getAuthStatus,
  loginLocalAccount,
  registerLocalAccount,
  sendWhatsAppOtp,
  verifyWhatsAppOtp,
  type LocalAuthPayload,
} from '../lib/localAuth';
import firebaseConfig from '../../firebase-applet-config.json';
import { PWAInstallButton } from './PWAInstallButton';
import saanuAvatar from '../assets/images/saanu_official_avatar_1797850270154.jpg';

const OFFICIAL_EMAIL_HINT = 'rehankhan788646@gmail.com';
const FB_CALLBACK_URL = `https://${firebaseConfig.authDomain}/__/auth/handler`;
const FIREBASE_AUTH_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
const FIREBASE_DOMAINS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+92', label: 'PK +92' },
  { code: '+880', label: 'BD +880' },
  { code: '+977', label: 'NP +977' },
  { code: '+971', label: 'AE +971' },
  { code: '+966', label: 'SA +966' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+62', label: 'ID +62' },
];

type ErrorProvider = 'facebook' | 'email' | 'google' | 'phone';
type PhoneTab = 'create' | 'login' | 'whatsapp';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.3 3.2l3.1 2.4c1.8-1.7 2.8-4.2 2.8-7.9z"
      />
      <path
        fill="#FBBC05"
        d="M6.8 14.3c-.2-.7-.3-1.5-.3-2.3s.1-1.6.3-2.3L3.6 7.3C2.9 8.7 2.5 10.3 2.5 12s.4 3.3 1.1 4.7l3.2-2.4z"
      />
      <path
        fill="#34A853"
        d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.8.6-1.9 1-3.3 1-2.6 0-4.7-1.7-5.5-4.1l-3.2 2.4c1.5 3.1 4.7 5.5 8.7 5.5z"
      />
    </svg>
  );
}

function FacebookMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        fill="#fff"
        d="M13.5 19.8v-7h2.3l.4-2.7h-2.7V8.4c0-.8.2-1.3 1.4-1.3h1.4V4.7c-.3 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v1.9H8.3v2.7h2.4v7h2.8z"
      />
    </svg>
  );
}

function mapAuthError(
  err: unknown,
  provider?: ErrorProvider
): { message: string; showSetup?: 'facebook' | 'email' | 'domain' } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = `${code} ${err instanceof Error ? err.message : String(err || '')}`;
  if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
    return { message: 'Sign-in window band ho gayi. Dobara try karein ya upar Phone Number se ID banayein.' };
  }
  if (msg.includes('popup-blocked')) {
    return { message: 'Popup block ho gaya — upar "Create ID / Login with Phone" se seedha ID banayein.' };
  }
  if (
    msg.includes('missing-initial-state') ||
    msg.includes('missing initial state') ||
    msg.includes('web-storage-unsupported') ||
    msg.includes('operation-not-supported-in-this-environment')
  ) {
    return {
      message:
        'Is APK/WebView ne Google/Facebook session storage block kiya hai. Upar "Create ID / Login with Phone" se turant ID banayein (bina popup ke chalega).',
    };
  }
  if (msg.includes('email-already-in-use')) {
    return { message: 'Is email par account pehle se bana hai. Login tab chuno.' };
  }
  if (msg.includes('account-exists-with-different-credential')) {
    return { message: 'Ye ID pehle Google ya Email se linked hai. Usi method se login karein.' };
  }
  if (msg.includes('invalid-email')) return { message: 'Sahi email address dalein.' };
  if (msg.includes('weak-password')) {
    return { message: 'Password kam se kam 6 characters ka hona chahiye.' };
  }
  if (
    msg.includes('invalid-credential') ||
    msg.includes('wrong-password') ||
    msg.includes('user-not-found')
  ) {
    if (provider === 'facebook') {
      return {
        message: 'Facebook App ID / Secret ya Redirect URI galat hai. Neeche setup steps dekhein.',
        showSetup: 'facebook',
      };
    }
    return { message: 'Email ya password galat hai. Naye ho to Create Account chuno.' };
  }
  if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
    if (provider === 'facebook') {
      return {
        message: 'Facebook Login abhi Firebase Console me ON nahi hai. Tab tak Phone / ID se turant account banayein.',
        showSetup: 'facebook',
      };
    }
    return {
      message: 'Email/Password Firebase Console me disabled hai. Upar "Create ID / Login with Phone" turant chalega!',
      showSetup: 'email',
    };
  }
  if (msg.includes('unauthorized-domain')) {
    return {
      message: 'Ye app domain Firebase Authorized Domains me add nahi hai.',
      showSetup: 'domain',
    };
  }
  if (msg.includes('network-request-failed')) {
    return { message: 'Network error. Internet connection check karein.' };
  }
  if (provider === 'facebook') {
    return {
      message: `Facebook login error (${code || 'unknown'}). Neeche setup steps dekhein ya Phone se ID banayein.`,
      showSetup: 'facebook',
    };
  }
  return {
    message: code
      ? `Sign-in failed (${code}). Upar Phone Number se turant ID banayein.`
      : 'Abhi login nahi ho paya. Upar Phone Number se turant ID banayein.',
  };
}

export function AuthGateScreen({
  onLocalAuthenticated,
}: {
  onLocalAuthenticated?: (payload: LocalAuthPayload) => void;
}) {
  const lastMethod = getLastAuthMethod();
  const inWebView = isAndroidWebView();
  const [busy, setBusy] = useState<'google' | 'facebook' | 'email' | 'phone' | 'whatsapp' | null>(null);
  const [error, setError] = useState('');
  const [setupHint, setSetupHint] = useState<'facebook' | 'email' | 'domain' | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [whatsappConfigured, setWhatsappConfigured] = useState<boolean | null>(null);

  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('create');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneOrId, setPhoneOrId] = useState('');
  const [phoneName, setPhoneName] = useState('');
  const [phonePassword, setPhonePassword] = useState('');
  const [showPhonePass, setShowPhonePass] = useState(false);

  // WhatsApp OTP state
  const [waPhoneSent, setWaPhoneSent] = useState<string | null>(null);
  const [waOtp, setWaOtp] = useState('');
  const [waResendLeft, setWaResendLeft] = useState(0);
  const [waSetupNotice, setWaSetupNotice] = useState('');

  // Email & Official modals
  const [emailModalMode, setEmailModalMode] = useState<'signup' | 'login' | null>(null);
  const [officialModalOpen, setOfficialModalOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [infoModal, setInfoModal] = useState<'help' | 'terms' | 'privacy' | null>(null);

  const currentDomain = typeof window !== 'undefined' ? window.location.hostname : '';

  useEffect(() => {
    void getAuthStatus().then((st) => {
      setWhatsappConfigured(st.whatsappConfigured);
    });
  }, []);

  useEffect(() => {
    if (waResendLeft <= 0) return;
    const t = window.setInterval(() => {
      setWaResendLeft((v) => (v > 0 ? v - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [waResendLeft]);

  const copyText = (key: string, value: string) => {
    try {
      navigator.clipboard?.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
    } catch {
      // ignore
    }
  };

  const resetErrors = () => {
    setError('');
    setSetupHint(null);
    setWaSetupNotice('');
  };

  const openPhoneModal = (tab: PhoneTab = 'create') => {
    resetErrors();
    setPhoneTab(tab);
    setWaPhoneSent(null);
    setWaOtp('');
    setPhoneModalOpen(true);
  };

  const handleLocalAccountSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetErrors();
    if (!phoneOrId.trim()) {
      setError('Apna Phone Number ya Player ID dalein.');
      return;
    }
    if (phoneTab === 'create' && phoneName.trim().length < 2) {
      setError('Apna Player Name dalein (kam se kam 2 letters).');
      return;
    }
    if (phonePassword.length < 4) {
      setError('Password / PIN kam se kam 4 characters ka dalein.');
      return;
    }
    setBusy('phone');
    try {
      const payload =
        phoneTab === 'create'
          ? await registerLocalAccount({
              phoneOrId: phoneOrId.trim(),
              countryCode,
              displayName: phoneName.trim(),
              password: phonePassword,
            })
          : await loginLocalAccount({
              phoneOrId: phoneOrId.trim(),
              countryCode,
              password: phonePassword,
            });
      setPhoneModalOpen(false);
      onLocalAuthenticated?.(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Account action failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleSendWhatsAppOtp = async (e?: FormEvent) => {
    e?.preventDefault();
    resetErrors();
    const digits = phoneOrId.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setError('Sahi WhatsApp mobile number dalein (e.g. 9876543210).');
      return;
    }
    setBusy('whatsapp');
    try {
      const sent = await sendWhatsAppOtp({
        phone: digits,
        countryCode,
        displayName: phoneName.trim() || undefined,
      });
      setWaPhoneSent(sent.phone);
      setWaOtp('');
      setWaResendLeft(45);
    } catch (err) {
      const customErr = err as Error & { configured?: boolean };
      if (customErr.configured === false) {
        setWaSetupNotice(customErr.message);
      } else {
        setError(customErr.message || 'WhatsApp OTP nahi bhej paye.');
      }
    } finally {
      setBusy(null);
    }
  };

  const handleVerifyWhatsAppOtp = async (e: FormEvent) => {
    e.preventDefault();
    resetErrors();
    const digits = phoneOrId.replace(/\D/g, '');
    const cleanOtp = waOtp.replace(/\D/g, '');
    if (cleanOtp.length < 6) {
      setError('WhatsApp message wala 6-digit OTP dalein.');
      return;
    }
    setBusy('whatsapp');
    try {
      const payload = await verifyWhatsAppOtp({
        phone: digits,
        countryCode,
        otp: cleanOtp,
        displayName: phoneName.trim() || undefined,
      });
      setPhoneModalOpen(false);
      setWaPhoneSent(null);
      onLocalAuthenticated?.(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verify nahi hua.');
    } finally {
      setBusy(null);
    }
  };

  const handleGoogle = async (loginHint?: string) => {
    resetErrors();
    setBusy('google');
    try {
      await loginWithGoogle(loginHint);
    } catch (err) {
      const mapped = mapAuthError(err, 'google');
      setError(mapped.message);
      setSetupHint(mapped.showSetup || null);
    } finally {
      setBusy(null);
    }
  };

  const handleFacebook = async () => {
    resetErrors();
    setBusy('facebook');
    try {
      await loginWithFacebook();
    } catch (err) {
      const mapped = mapAuthError(err, 'facebook');
      setError(mapped.message);
      setSetupHint(mapped.showSetup || null);
    } finally {
      setBusy(null);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetErrors();
    if (!email.trim() || !password) {
      setError('Email aur password dono dalein.');
      return;
    }
    if (emailModalMode === 'signup' && displayName.trim().length < 2) {
      setError('Player name dalein (kam se kam 2 letters).');
      return;
    }
    if (password.length < 6) {
      setError('Password kam se kam 6 characters ka hona chahiye.');
      return;
    }
    setBusy('email');
    try {
      if (emailModalMode === 'signup') {
        await registerWithEmail(email, password, displayName);
      } else {
        await loginWithEmail(email, password);
      }
      setEmailModalMode(null);
    } catch (err) {
      const mapped = mapAuthError(err, 'email');
      setError(mapped.message);
      setSetupHint(mapped.showSetup || null);
    } finally {
      setBusy(null);
    }
  };

  const renderSetupGuide = () => {
    if (!setupHint) return null;
    if (setupHint === 'facebook') {
      return (
        <div className="bg-white rounded-xl border border-rose-100 p-2.5 space-y-2 text-[11px] text-slate-700 leading-snug text-left">
          <p className="font-bold text-slate-900">Facebook Login Setup (1-time):</p>
          <ol className="list-decimal pl-4 space-y-1">
            <li>Meta for Developers par App banayein aur <b>Facebook Login</b> add karein.</li>
            <li>
              <b>Valid OAuth Redirect URI</b> me ye paste karein:
              <button
                type="button"
                onClick={() => copyText('cb', FB_CALLBACK_URL)}
                className="mt-1 w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-slate-100 text-[10px] font-mono text-slate-800 cursor-pointer"
              >
                <span className="truncate">{FB_CALLBACK_URL}</span>
                {copiedKey === 'cb' ? (
                  <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                ) : (
                  <Copy className="w-3 h-3 shrink-0" />
                )}
              </button>
            </li>
            <li>
              <b>Firebase Console → Authentication → Sign-in method → Facebook</b> ON karke App ID &amp; Secret dalein.
            </li>
          </ol>
          <a
            href={FIREBASE_AUTH_URL}
            target="_blank"
            rel="noreferrer"
            className="block text-center py-1.5 rounded-lg bg-[#1877F2] text-white font-bold text-[11px]"
          >
            Open Firebase Auth Settings
          </a>
        </div>
      );
    }

    if (setupHint === 'email') {
      return (
        <div className="bg-white rounded-xl border border-sky-100 p-2.5 space-y-2 text-[11px] text-slate-700 leading-snug text-left">
          <p className="font-bold text-slate-900">Email Account Setup (1-time):</p>
          <p>
            <b>Firebase Console → Authentication → Sign-in method → Email/Password</b> ON karein — ya turant upar <b>Phone Number / Create ID</b> se login karein!
          </p>
          <a
            href={FIREBASE_AUTH_URL}
            target="_blank"
            rel="noreferrer"
            className="block text-center py-1.5 rounded-lg bg-sky-600 text-white font-bold text-[11px]"
          >
            Enable Email/Password in Firebase
          </a>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-xl border border-amber-200 p-2.5 space-y-2 text-[11px] text-slate-700 leading-snug text-left">
        <p className="font-bold text-slate-900">Add App Domain to Firebase:</p>
        {currentDomain && (
          <button
            type="button"
            onClick={() => copyText('adom', currentDomain)}
            className="w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-slate-100 text-[10px] font-mono text-slate-800 cursor-pointer"
          >
            <span className="truncate">{currentDomain}</span>
            {copiedKey === 'adom' ? (
              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
            ) : (
              <Copy className="w-3 h-3 shrink-0" />
            )}
          </button>
        )}
        <a
          href={FIREBASE_DOMAINS_URL}
          target="_blank"
          rel="noreferrer"
          className="block text-center py-1.5 rounded-lg bg-amber-600 text-white font-bold text-[11px]"
        >
          Open Firebase Authorized Domains
        </a>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col justify-between px-6 py-5 select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <PWAInstallButton variant="pill" />
        <button
          type="button"
          onClick={() => setInfoModal('help')}
          className="text-[15px] font-medium text-slate-700 hover:text-slate-950 px-2 py-1 rounded-lg cursor-pointer"
        >
          Help
        </button>
      </div>

      {/* Center Brand Showcase */}
      <div className="flex-1 flex flex-col items-center justify-center -mt-3">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-24 h-24 rounded-[26px] shadow-[0_14px_34px_-12px_rgba(14,165,233,0.45)] overflow-hidden ring-1 ring-slate-100 bg-gradient-to-br from-sky-100 via-white to-amber-100 mb-4">
            <img
              src="/pwa-192x192.png"
              alt="ITACHI WORLD"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="font-display font-extrabold text-[34px] tracking-tight text-[#121629] leading-none">
            ITACHI WORLD
          </h1>
          <p className="mt-2 text-[15px] font-medium text-slate-500">
            Party Game &amp; Voice Chat
          </p>
        </div>

        {/* Auth Action Buttons */}
        <div className="w-full max-w-[330px] space-y-2.5">
          {/* Primary Instant APK-Safe Button */}
          <button
            type="button"
            onClick={() => openPhoneModal('create')}
            disabled={busy !== null}
            className="w-full h-14 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 active:scale-[0.98] shadow-[0_10px_24px_-10px_rgba(16,185,129,0.65)] flex items-center justify-center gap-2.5 px-5 font-display font-bold text-[15px] text-white transition-all cursor-pointer disabled:opacity-60"
          >
            <Phone className="w-5 h-5 shrink-0" />
            <span>Create ID / Login with Phone</span>
          </button>

          {/* WhatsApp OTP Quick Entry */}
          <button
            type="button"
            onClick={() => openPhoneModal('whatsapp')}
            disabled={busy !== null}
            className="w-full h-12 rounded-full bg-[#25D366]/10 hover:bg-[#25D366]/18 active:scale-[0.98] border border-[#25D366]/45 flex items-center justify-center gap-2.5 px-5 font-display font-bold text-[14px] text-[#075E54] transition-all cursor-pointer disabled:opacity-60"
          >
            <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
            <span>
              Login with WhatsApp OTP
              {whatsappConfigured === false ? ' (Setup)' : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleGoogle()}
            disabled={busy !== null}
            className="w-full h-12 rounded-full bg-white hover:bg-slate-50 active:scale-[0.98] border border-slate-200/90 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.18)] flex items-center justify-center gap-3 px-6 font-display font-bold text-[14px] text-slate-900 transition-all cursor-pointer disabled:opacity-60"
          >
            <GoogleMark />
            <span>{busy === 'google' ? 'Connecting...' : 'Sign in with Google'}</span>
          </button>

          <button
            type="button"
            onClick={handleFacebook}
            disabled={busy !== null}
            className="w-full h-12 rounded-full bg-white hover:bg-slate-50 active:scale-[0.98] border border-slate-200/90 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.18)] flex items-center justify-center gap-3 px-6 font-display font-bold text-[14px] text-slate-900 transition-all cursor-pointer disabled:opacity-60"
          >
            <FacebookMark className="w-5 h-5" />
            <span>{busy === 'facebook' ? 'Connecting...' : 'Sign in with Facebook'}</span>
          </button>

          {inWebView && (
            <div className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-center leading-snug space-y-1.5">
              <p>
                <b>APK Me Best Method:</b> Upar wale hare button <b>Create ID / Login with Phone</b> se turant ID banakar andar jao — bina Google/Facebook popup ke chalega!
              </p>
              <button
                type="button"
                onClick={() => copyText('appurl', window.location.origin)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
              >
                {copiedKey === 'appurl' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedKey === 'appurl' ? 'Link Copied!' : 'Copy Link (Google Chrome)'}
              </button>
            </div>
          )}

          {error && !emailModalMode && !officialModalOpen && !phoneModalOpen && (
            <div className="bg-rose-50 border border-rose-100 rounded-2xl px-3.5 py-2.5 space-y-2">
              <p className="text-xs font-semibold text-rose-600 text-center leading-relaxed">
                {error}
              </p>
              {renderSetupGuide()}
            </div>
          )}

          {/* Quick-Method Row */}
          <div className="pt-3 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => openPhoneModal('login')}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-full bg-emerald-50 group-hover:bg-emerald-100 border border-emerald-100 flex items-center justify-center text-emerald-600 transition-colors">
                <Phone className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-medium text-slate-500">Phone ID</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetErrors();
                setEmail('');
                setPassword('');
                setEmailModalMode('login');
              }}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-full bg-slate-50 group-hover:bg-sky-50 border border-slate-100 flex items-center justify-center text-sky-500 transition-colors">
                <Mail className="w-4 h-4" />
              </span>
              {lastMethod === 'email' ? (
                <span className="px-1.5 py-0.5 rounded-full border border-sky-400 text-sky-600 text-[9px] font-bold leading-none -mt-2 bg-white">
                  Last
                </span>
              ) : (
                <span className="text-[10px] font-medium text-slate-500">Email</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleGoogle()}
              disabled={busy !== null}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-full bg-slate-50 group-hover:bg-slate-100 border border-slate-100 flex items-center justify-center transition-colors">
                <GoogleMark />
              </span>
              {lastMethod === 'google' ? (
                <span className="px-1.5 py-0.5 rounded-full border border-sky-400 text-sky-600 text-[9px] font-bold leading-none -mt-2 bg-white">
                  Last
                </span>
              ) : (
                <span className="text-[10px] font-medium text-slate-500">Google</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleFacebook}
              disabled={busy !== null}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-full bg-slate-50 group-hover:bg-blue-50 border border-slate-100 flex items-center justify-center transition-colors">
                <FacebookMark className="w-5 h-5" />
              </span>
              {lastMethod === 'facebook' ? (
                <span className="px-1.5 py-0.5 rounded-full border border-sky-400 text-sky-600 text-[9px] font-bold leading-none -mt-2 bg-white">
                  Last
                </span>
              ) : (
                <span className="text-[10px] font-medium text-slate-500">Facebook</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                resetErrors();
                setOfficialModalOpen(true);
              }}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="w-11 h-11 rounded-full bg-purple-50 group-hover:bg-purple-100 border border-purple-200 flex items-center justify-center text-purple-600 transition-colors">
                <Crown className="w-4 h-4 fill-current" />
              </span>
              <span className="text-[10px] font-bold text-purple-700">Official</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Legal Line */}
      <footer className="text-center pb-safe pt-3">
        <p className="text-[12px] text-slate-400 leading-relaxed">
          Login means you agree to{' '}
          <button
            type="button"
            onClick={() => setInfoModal('terms')}
            className="text-slate-600 underline hover:text-slate-900 cursor-pointer"
          >
            Terms of Service
          </button>{' '}
          and{' '}
          <button
            type="button"
            onClick={() => setInfoModal('privacy')}
            className="text-slate-600 underline hover:text-slate-900 cursor-pointer"
          >
            Privacy Policy
          </button>
        </p>
      </footer>

      {/* Phone Number / Player ID + WhatsApp OTP Sheet */}
      {phoneModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => {
            setPhoneModalOpen(false);
            setWaPhoneSent(null);
            resetErrors();
          }}
        >
          <form
            onSubmit={
              phoneTab === 'whatsapp'
                ? waPhoneSent
                  ? handleVerifyWhatsAppOtp
                  : handleSendWhatsAppOtp
                : handleLocalAccountSubmit
            }
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl animate-soft-pop"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (phoneTab === 'whatsapp' && waPhoneSent) {
                    setWaPhoneSent(null);
                    resetErrors();
                  } else {
                    setPhoneModalOpen(false);
                    resetErrors();
                  }
                }}
                aria-label="Back"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 text-slate-700" />
              </button>
              <h2 className="font-display font-bold text-base text-slate-900">
                {phoneTab === 'create'
                  ? 'Create New ID'
                  : phoneTab === 'login'
                    ? 'Login with Phone / ID'
                    : 'WhatsApp OTP Login'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setPhoneModalOpen(false);
                  setWaPhoneSent(null);
                  resetErrors();
                }}
                aria-label="Close"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            {/* 3-tab Switcher */}
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => {
                  resetErrors();
                  setWaPhoneSent(null);
                  setPhoneTab('create');
                }}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-display font-bold cursor-pointer ${
                  phoneTab === 'create' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                Create ID
              </button>
              <button
                type="button"
                onClick={() => {
                  resetErrors();
                  setWaPhoneSent(null);
                  setPhoneTab('login');
                }}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-display font-bold cursor-pointer ${
                  phoneTab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  resetErrors();
                  setPhoneTab('whatsapp');
                }}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-display font-bold cursor-pointer ${
                  phoneTab === 'whatsapp' ? 'bg-white text-[#075E54] shadow-xs' : 'text-slate-500'
                }`}
              >
                WhatsApp
              </button>
            </div>

            {/* CREATE / LOGIN TAB (Works 100% instantly inside APK!) */}
            {phoneTab !== 'whatsapp' && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Mobile Number ya Player ID
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="h-11 px-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={phoneOrId}
                      onChange={(e) => setPhoneOrId(e.target.value)}
                      placeholder="9876543210 ya itachi_king"
                      maxLength={32}
                      className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                </div>

                {phoneTab === 'create' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Player Name
                    </label>
                    <input
                      type="text"
                      required
                      value={phoneName}
                      onChange={(e) => setPhoneName(e.target.value)}
                      placeholder="Apna gaming name"
                      maxLength={40}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Password / 4+ Digit PIN
                  </label>
                  <div className="relative">
                    <input
                      type={showPhonePass ? 'text' : 'password'}
                      required
                      minLength={4}
                      maxLength={64}
                      value={phonePassword}
                      onChange={(e) => setPhonePassword(e.target.value)}
                      placeholder="Min 4 digits / characters"
                      className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPhonePass((v) => !v)}
                      aria-label="Toggle password"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                    >
                      {showPhonePass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* REAL WHATSAPP BUSINESS OTP TAB */}
            {phoneTab === 'whatsapp' && (
              <>
                {!waPhoneSent ? (
                  <>
                    {whatsappConfigured === false && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900 space-y-1.5 leading-snug">
                        <p className="font-bold">WhatsApp OTP Setup (Real Messages):</p>
                        <p>
                          Asli <b>ITACHI WORLD</b> WhatsApp OTP bhejne ke liye AI Studio <b>Secrets</b> me Meta WhatsApp Cloud API ke <code>WHATSAPP_TOKEN</code> aur <code>WHATSAPP_PHONE_NUMBER_ID</code> (aur optional <code>WHATSAPP_OTP_TEMPLATE</code>) add karna hoga.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            resetErrors();
                            setPhoneTab('create');
                          }}
                          className="w-full py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Abhi Bina OTP Ke Seedha ID Banayein →
                        </button>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600">
                        WhatsApp Mobile Number
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="h-11 px-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="tel"
                          inputMode="numeric"
                          required
                          value={phoneOrId}
                          onChange={(e) => setPhoneOrId(e.target.value.replace(/\D/g, '').slice(0, 15))}
                          placeholder="9876543210"
                          className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600">
                        Player Name (new account ke liye)
                      </label>
                      <input
                        type="text"
                        value={phoneName}
                        onChange={(e) => setPhoneName(e.target.value)}
                        placeholder="Apna gaming name"
                        maxLength={40}
                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-600 text-center">
                      <b>ITACHI WORLD</b> WhatsApp OTP bheja gaya hai:<br />
                      <b className="text-slate-900">{waPhoneSent}</b>
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoFocus
                      required
                      value={waOtp}
                      onChange={(e) => setWaOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="• • • • • •"
                      maxLength={6}
                      className="w-full h-12 px-4 rounded-xl border border-slate-200 text-center text-xl font-display font-extrabold tracking-[0.45em] text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    <div className="flex items-center justify-between text-[11px] px-1">
                      <button
                        type="button"
                        onClick={() => {
                          setWaPhoneSent(null);
                          resetErrors();
                        }}
                        className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                      >
                        Number Badlo
                      </button>
                      <button
                        type="button"
                        disabled={waResendLeft > 0 || busy === 'whatsapp'}
                        onClick={() => void handleSendWhatsAppOtp()}
                        className="text-emerald-600 font-bold disabled:text-slate-400 cursor-pointer"
                      >
                        {waResendLeft > 0 ? `Resend in ${waResendLeft}s` : 'Resend OTP'}
                      </button>
                    </div>
                  </div>
                )}

                {waSetupNotice && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900 space-y-2 leading-snug">
                    <p>{waSetupNotice}</p>
                    <button
                      type="button"
                      onClick={() => {
                        resetErrors();
                        setPhoneTab('create');
                      }}
                      className="w-full py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Go to Create ID (Instant Login)
                    </button>
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2 text-center">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy === 'phone' || busy === 'whatsapp'}
              className="w-full h-12 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-105 text-white font-display font-bold text-sm shadow-md cursor-pointer disabled:opacity-60"
            >
              {busy === 'phone' || busy === 'whatsapp'
                ? 'Please wait...'
                : phoneTab === 'create'
                  ? 'Create ID & Start Game'
                  : phoneTab === 'login'
                    ? 'Login & Enter Game'
                    : waPhoneSent
                      ? 'Verify WhatsApp OTP & Login'
                      : 'Send WhatsApp OTP'}
            </button>
          </form>
        </div>
      )}

      {/* Official Account Sign-In Sheet */}
      {officialModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOfficialModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl animate-soft-pop"
          >
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold uppercase tracking-wide inline-flex items-center gap-1">
                <Crown className="w-3 h-3 fill-current" /> Official Account
              </span>
              <button
                type="button"
                onClick={() => setOfficialModalOpen(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center gap-2">
              <div className="relative">
                <img
                  src={saanuAvatar}
                  alt="Official Account"
                  className="w-16 h-16 rounded-full object-cover ring-3 ring-purple-300"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
                  ✓
                </span>
              </div>
              <h2 className="font-display font-extrabold text-base text-slate-900">
                🥷💠🌀SAANU🪽
              </h2>
              <p className="text-xs text-slate-500 max-w-[260px]">
                Verified Official owner email se login karein aur full Official Controls unlock karein.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleGoogle(OFFICIAL_EMAIL_HINT)}
              disabled={busy !== null}
              className="w-full h-12 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-105 text-white font-display font-bold text-sm shadow-md flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
                <GoogleMark />
              </span>
              <span>{busy === 'google' ? 'Connecting...' : 'Open Official with Google'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOfficialModalOpen(false);
                resetErrors();
                setEmail(OFFICIAL_EMAIL_HINT);
                setPassword('');
                setEmailModalMode('login');
              }}
              className="w-full h-11 rounded-full border border-purple-200 bg-purple-50/70 hover:bg-purple-100 text-purple-800 font-display font-bold text-xs cursor-pointer"
            >
              Sign in with Official Email &amp; Password
            </button>

            {error && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2 text-center">
                {error}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Email Create Account / Login Sheet */}
      {emailModalMode && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => {
            setEmailModalMode(null);
            resetErrors();
          }}
        >
          <form
            onSubmit={handleEmailSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl animate-soft-pop"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setEmailModalMode(null);
                  resetErrors();
                }}
                aria-label="Back"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 text-slate-700" />
              </button>
              <h2 className="font-display font-bold text-base text-slate-900">
                {emailModalMode === 'signup' ? 'Create Account' : 'Email Login'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEmailModalMode(null);
                  resetErrors();
                }}
                aria-label="Close"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  resetErrors();
                  setEmailModalMode('signup');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-display font-bold cursor-pointer ${
                  emailModalMode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  resetErrors();
                  setEmailModalMode('login');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-display font-bold cursor-pointer ${
                  emailModalMode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Login
              </button>
            </div>

            {emailModalMode === 'signup' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Player Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={40}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-rose-50 border border-rose-100 rounded-2xl px-3 py-2 space-y-2">
                <p className="text-xs font-semibold text-rose-600 text-center">{error}</p>
                {renderSetupGuide()}
              </div>
            )}

            <button
              type="submit"
              disabled={busy === 'email'}
              className="w-full h-12 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-105 text-white font-display font-bold text-sm shadow-md cursor-pointer disabled:opacity-60"
            >
              {busy === 'email'
                ? 'Please wait...'
                : emailModalMode === 'signup'
                  ? 'Create Account & Start Game'
                  : 'Login & Enter Game'}
            </button>
          </form>
        </div>
      )}

      {/* Help / Terms / Privacy Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4"
          onClick={() => setInfoModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 shadow-2xl animate-soft-pop"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-sky-500" />
                <h3 className="font-display font-bold text-base text-slate-900">
                  {infoModal === 'help'
                    ? 'Account Help'
                    : infoModal === 'terms'
                      ? 'Terms of Service'
                      : 'Privacy Policy'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {infoModal === 'help'
                ? 'Sabse aasaan aur APK me 100% working tareeka: "Create ID / Login with Phone" par tap karke apna Number/ID, Name aur Password dalte hi game khul jayega! Asli WhatsApp OTP ke liye server Secrets me Meta WhatsApp Cloud API keys lagti hain. Google/Facebook popup APK WebView block kare to Chrome me khol sakte ho.'
                : infoModal === 'terms'
                  ? 'Be respectful in voice rooms, games, chats, and Moments. Harassment, spam, or unsafe content can result in account suspension.'
                  : 'Aapka password secure hash ke sath store hota hai, aur phone number / email public profile par kabhi nahi dikhta.'}
            </p>
            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full py-2.5 rounded-full bg-slate-900 text-white text-xs font-display font-bold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
