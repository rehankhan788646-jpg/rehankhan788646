import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Coins,
  Crown,
  Gem,
  ShieldCheck,
  Gift,
  LogOut,
  LogIn,
  Ban,
  Check,
  ChevronRight,
  ChevronLeft,
  Store,
  Shirt,
  Home,
  Trash2,
  Trophy,
  Eye,
  UserPlus,
  Award,
  Sparkles,
  FileText,
  Radio,
  Heart,
  Calendar,
  Clock,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import { compressImageToDataUrl } from '../lib/imageCompress';
import {
  AgeGroup,
  AvatarFrame,
  BlockRecord,
  ChatPrivacy,
  GuardEntry,
  PresenceUser,
  TopupOrder,
  UserPrivateSettings,
  UserProfile,
  WalletTransaction,
} from '../types';
import { VisitorsModal } from './VisitorsModal';
import {
  AVATAR_COLORS,
  AVATAR_EMOJIS,
  AVATAR_FRAMES,
  COIN_PACKS,
  CP_RATE_PLANS,
  GUARD_SHIFT_COST,
  MAX_DAILY_FREE_GOLD,
  TENTH_MONTHLY_OFFER,
  VIP_PLANS,
  getTenthOfferStatus,
  getTodayKey,
  getXpProgress,
} from '../lib/catalog';
import {
  SHOWCASE_CHARACTERS,
  getShowcaseCharacterForUser,
  saveShowcaseCharacterId,
} from '../lib/characters';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';

interface PendingCheckout {
  packId: string;
  label: string;
  priceInr: number;
  summary: string;
}

interface MeViewProps {
  profile: UserProfile;
  settings: UserPrivateSettings;
  transactions: WalletTransaction[];
  blockedUsers: BlockRecord[];
  isSignedIn: boolean;
  dailyClaimedToday: boolean;
  initialSection?: 'hub' | 'profile' | 'wallet' | 'vip' | 'safety';
  vipMeta: { expiresAt: string; lastDailyClaim: string };
  topupOrders: TopupOrder[];
  tenthClaimedMonth: string;
  guards: GuardEntry[];
  freeGoldEarnedToday: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onUpdateSettings: (patch: Partial<UserPrivateSettings>) => Promise<void>;
  onClaimDailyLogin: () => void;
  onClaimVipDailyGold: () => void;
  onSubmitTopupOrder: (payload: {
    packId: string;
    paymentMethod: 'UPI' | 'Google Pay' | 'PhonePe' | 'Paytm';
    utrRef: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSyncTopupOrders: () => Promise<void>;
  onBuyFrame: (frame: AvatarFrame, cost: number) => void;
  onUnblock: (blockedId: string) => void;
  onOpenCharmLevels: () => void;
  onOpenGuardRanking: () => void;
  onOpenAdvancedRoom: () => void;
  onOpenIntimateSpace?: () => void;
  onCopyInvite: () => void;
  players?: PresenceUser[];
  onOpenUserProfile?: (user: PresenceUser) => void;
  onMessageUser?: (user: PresenceUser) => void;
  isOfficialAdmin?: boolean;
  onOpenOfficialAccount?: () => void;
  onOpenShop?: () => void;
  onOpenInventory?: () => void;
  inventoryCount?: number;
}

export function MeView({
  profile,
  settings,
  transactions,
  blockedUsers,
  isSignedIn,
  dailyClaimedToday,
  initialSection = 'hub',
  vipMeta,
  topupOrders,
  tenthClaimedMonth,
  guards,
  freeGoldEarnedToday,
  onSignIn,
  onSignOut,
  onUpdateProfile,
  onUpdateSettings,
  onClaimDailyLogin,
  onClaimVipDailyGold,
  onSubmitTopupOrder,
  onSyncTopupOrders,
  onBuyFrame,
  onUnblock,
  onOpenCharmLevels,
  onOpenGuardRanking,
  onOpenAdvancedRoom,
  onOpenIntimateSpace,
  onCopyInvite,
  players = [],
  onOpenUserProfile,
  onMessageUser,
  isOfficialAdmin = false,
  onOpenOfficialAccount,
  onOpenShop,
  onOpenInventory,
  inventoryCount = 0,
}: MeViewProps) {
  const [section, setSection] = useState<'hub' | 'profile' | 'wallet' | 'vip' | 'safety'>(
    initialSection
  );
  const [visitorsOpen, setVisitorsOpen] = useState(false);
  const [visitorCount, setVisitorCount] = useState(0);

  useEffect(() => {
    if (!profile.uid || section !== 'hub') return;
    fetch(`/api/visitors/${encodeURIComponent(profile.uid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.visitors)) {
          setVisitorCount(data.visitors.length);
        }
      })
      .catch(() => {});
  }, [profile.uid, section, visitorsOpen]);
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [handleInput, setHandleInput] = useState(profile.handle);
  const [bioInput, setBioInput] = useState(profile.bio);
  const [countryInput, setCountryInput] = useState(profile.country);
  const [saving, setSaving] = useState(false);
  const [dpUploading, setDpUploading] = useState(false);
  const dpInputRef = useRef<HTMLInputElement | null>(null);
  const headerDpInputRef = useRef<HTMLInputElement | null>(null);
  const [charVersion, setCharVersion] = useState(0);

  const handleDpFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDpUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 0.8);
      await onUpdateProfile({ avatarPhotoUrl: dataUrl });
    } catch (err) {
      console.warn('DP upload failed', err);
    } finally {
      setDpUploading(false);
    }
  };
  const [checkout, setCheckout] = useState<PendingCheckout | null>(null);
  const [payMethod, setPayMethod] = useState<'UPI' | 'Google Pay' | 'PhonePe' | 'Paytm'>('UPI');
  const [utrRef, setUtrRef] = useState('');
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [syncingOrders, setSyncingOrders] = useState(false);

  useEffect(() => {
    if (section === 'wallet' || section === 'vip') {
      onSyncTopupOrders();
    }
  }, [section, onSyncTopupOrders]);

  const xp = getXpProgress(profile.xp);
  const showcaseChar = getShowcaseCharacterForUser(profile.uid, true);
  void charVersion;
  const tenthStatus = getTenthOfferStatus();
  const tenthAlreadyUsed = tenthClaimedMonth === tenthStatus.monthKey;
  const activeVipPlan = VIP_PLANS.find((v) => v.tier === profile.vipTier) || null;
  const vipExpMs = vipMeta.expiresAt ? new Date(vipMeta.expiresAt).getTime() : 0;
  const vipMsLeft = vipExpMs > Date.now() ? vipExpMs - Date.now() : 0;
  const vipDaysLeft = Math.floor(vipMsLeft / (1000 * 60 * 60 * 24));
  const vipHoursLeft = Math.floor((vipMsLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const vipClaimedToday = vipMeta.lastDailyClaim === getTodayKey();

  const submitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkout) return;
    setOrderError('');
    if (utrRef.trim().length < 6) {
      setOrderError('Enter your UPI / UTR reference number (min 6 characters).');
      return;
    }
    setOrderBusy(true);
    try {
      const res = await onSubmitTopupOrder({
        packId: checkout.packId,
        paymentMethod: payMethod,
        utrRef: utrRef.trim(),
      });
      if (!res.ok) {
        setOrderError(res.error || 'Could not submit order.');
        return;
      }
      setCheckout(null);
      setUtrRef('');
    } finally {
      setOrderBusy(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({
        displayName: nameInput.trim().slice(0, 40) || profile.displayName,
        handle:
          handleInput.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32) ||
          profile.handle,
        bio: bioInput.trim().slice(0, 160),
        country: countryInput.trim().slice(0, 40) || 'Global',
      });
    } finally {
      setSaving(false);
    }
  };

  /* ========== WEPLAY-STYLE "ME" HUB (Screenshot 13) ========== */
  if (section === 'hub') {
    const MENU_ROWS = [
      ...(onOpenOfficialAccount
        ? [
            {
              id: 'official',
              label: isOfficialAdmin ? 'Official Control Panel' : 'Official Account',
              icon: Crown,
              color: 'text-purple-600',
              extra: isOfficialAdmin ? 'Admin' : 'SAANU',
              onClick: onOpenOfficialAccount,
            },
          ]
        : []),
      { id: 'intimate', label: 'Intimate Space', icon: Heart, color: 'text-rose-500', extra: 'CP & Bestie', onClick: () => onOpenIntimateSpace?.() },
      { id: 'inventory', label: 'My Inventory', icon: Gift, color: 'text-fuchsia-500', extra: inventoryCount > 0 ? `${inventoryCount} items` : 'Rings & Tokens', onClick: () => onOpenInventory?.() },
      { id: 'charm', label: 'Charm Levels', icon: Sparkles, color: 'text-purple-500', onClick: onOpenCharmLevels },
      { id: 'guard', label: 'Guard Ranking', icon: Trophy, color: 'text-amber-500', onClick: onOpenGuardRanking },
      { id: 'rooms', label: 'Advanced Room', icon: Radio, color: 'text-cyan-500', onClick: onOpenAdvancedRoom },
      { id: 'visitors', label: 'Visitors', icon: Eye, color: 'text-rose-500', extra: visitorCount > 0 ? `${visitorCount} visited` : 'See list', onClick: () => setVisitorsOpen(true) },
      { id: 'stats', label: 'Stats & Matches', icon: Trophy, color: 'text-indigo-500', extra: `${profile.wins} wins`, onClick: () => setSection('wallet') },
      { id: 'invite', label: 'Invite Friends', icon: UserPlus, color: 'text-sky-600', onClick: onCopyInvite },
      { id: 'badge', label: 'Badge & Frames', icon: Award, color: 'text-yellow-500', onClick: () => setSection('profile') },
      { id: 'contrib', label: 'Contributions & Wallet', icon: FileText, color: 'text-emerald-500', extra: `${profile.coins.toLocaleString()} coins`, onClick: () => setSection('wallet') },
      { id: 'privacy', label: 'Privacy & Safety', icon: ShieldCheck, color: 'text-slate-600', onClick: () => setSection('safety') },
    ];

    return (
      <div className="max-w-2xl mx-auto pb-10 space-y-3">
        {/* Anime Character Showcase Account Header */}
        <section className={`relative overflow-hidden bg-gradient-to-b ${showcaseChar.backdropClass} lg:rounded-t-3xl lg:border lg:border-b-0 lg:border-slate-100`}>
          {/* Full Character Art Backdrop */}
          <div className="relative h-60 w-full overflow-hidden">
            <img
              src={showcaseChar.imageUrl}
              alt={showcaseChar.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white via-white/35 to-transparent" />
            <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
              {SHOWCASE_CHARACTERS.map((char) => {
                const active = char.id === showcaseChar.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      saveShowcaseCharacterId(char.id);
                      setCharVersion((v) => v + 1);
                    }}
                    title={char.name}
                    className={`w-9 h-9 rounded-xl overflow-hidden border-2 shadow-md transition-transform cursor-pointer ${
                      active ? 'border-indigo-500 scale-110 ring-2 ring-white' : 'border-white/85 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={char.imageUrl}
                      alt={char.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-5 pb-5 -mt-12 relative z-10">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSection('profile')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSection('profile');
              }
            }}
            className="w-full flex items-center gap-4 text-left cursor-pointer group"
          >
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-[22px] overflow-hidden shadow-md ring-2 ring-white bg-slate-900">
                {profile.avatarPhotoUrl ? (
                  <img
                    src={profile.avatarPhotoUrl}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-4xl"
                    style={{ backgroundColor: profile.avatarColor }}
                  >
                    {profile.avatarEmoji}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={dpUploading}
                onClick={(e) => {
                  e.stopPropagation();
                  headerDpInputRef.current?.click();
                }}
                aria-label="Change profile DP"
                title="Change DP"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow-md ring-2 ring-white flex items-center justify-center cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={headerDpInputRef}
                type="file"
                accept="image/*"
                onChange={handleDpFileChange}
                className="hidden"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-extrabold text-2xl text-slate-900 truncate drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                  {profile.displayName}
                </h2>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>

              <div className="flex items-center gap-2.5">
                <span className="font-display font-bold text-xs text-slate-700 whitespace-nowrap tabular-nums">
                  Lv.{xp.level}
                </span>
                <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden max-w-[160px]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-[width] duration-300"
                    style={{ width: `${xp.pct}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
                  {xp.current}/{xp.needed}
                </span>
              </div>
            </div>
          </div>

          {/* 4-Column Quick Action Strip: VIP Center, Shop, PLAY Show, My Home */}
          <div className="grid grid-cols-4 gap-2 pt-6">
            <button
              type="button"
              onClick={() => setSection('vip')}
              className="flex flex-col items-center gap-1.5 relative cursor-pointer group"
            >
              <span className="absolute -top-2.5 right-0 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-none shadow-xs">
                Sale
              </span>
              <span className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Gem className="w-7 h-7 fill-amber-400/40" />
              </span>
              <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">VIP Center</span>
            </button>

            <button
              type="button"
              onClick={() => (onOpenShop ? onOpenShop() : setSection('wallet'))}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Store className="w-7 h-7" />
              </span>
              <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">Shop</span>
            </button>

            <button
              type="button"
              onClick={() => setSection('profile')}
              className="flex flex-col items-center gap-1.5 relative cursor-pointer group"
            >
              <span className="absolute -top-2.5 right-1 px-1.5 py-0.5 rounded-full bg-amber-300 text-amber-900 text-[9px] font-bold leading-none shadow-xs">
                New
              </span>
              <span className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Shirt className="w-7 h-7" />
              </span>
              <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">PLAY Show</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdvancedRoom}
              className="flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Home className="w-7 h-7" />
              </span>
              <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">My Home</span>
            </button>
          </div>
          </div>
        </section>

        {/* Clean Menu List Rows */}
        <section className="bg-white lg:rounded-b-3xl lg:border lg:border-slate-100 lg:shadow-sm divide-y divide-slate-100">
          {MENU_ROWS.map(({ id, label, icon: Icon, color, extra, onClick }) => (
            <button
              key={id}
              type="button"
              onClick={onClick}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Icon className={`w-5 h-5 shrink-0 ${color}`} />
                <span className="font-display font-semibold text-[15px] text-slate-900 truncate">
                  {label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {extra && (
                  <span className="text-xs font-semibold text-amber-600 tabular-nums">{extra}</span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>
          ))}

          {/* Install App (Android/iOS Full-Screen Mode) */}
          <PWAInstallButton variant="row" />

          {/* Auth Row */}
          <div className="px-5 py-4 flex items-center justify-between gap-3">
            {isSignedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Sign out of Google
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-sm font-bold text-white cursor-pointer"
              >
                <LogIn className="w-4 h-4" /> Sign in with Google
              </button>
            )}
          </div>
        </section>

        {/* Compact Floating Monthly Card Promo on Mobile */}
        <button
          type="button"
          onClick={() => setSection('vip')}
          className="fixed right-3 bottom-16 z-30 flex flex-col items-center cursor-pointer active:scale-95 transition-transform md:hidden"
        >
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 shadow-lg ring-2 ring-white flex flex-col items-center justify-center text-white">
            <Crown className="w-4 h-4 fill-current" />
            <span className="font-display font-extrabold text-xs leading-none mt-0.5 tabular-nums">30</span>
          </div>
          <span className="mt-0.5 px-2 py-0.5 rounded-full bg-slate-900/85 text-white text-[9px] font-bold">
            Monthly Card
          </span>
        </button>

        {/* Real Profile Visitors List Modal */}
        <VisitorsModal
          open={visitorsOpen}
          onClose={() => setVisitorsOpen(false)}
          myUid={profile.uid}
          players={players}
          onOpenUserProfile={onOpenUserProfile}
          onMessageUser={onMessageUser}
        />
      </div>
    );
  }

  /* ========== SUB-SECTIONS: CUSTOMIZE, WALLET, VIP, PRIVACY ========== */
  const titleMap = {
    profile: 'Customize Profile',
    wallet: 'Wallet & Rewards',
    vip: 'VIP Center',
    safety: 'Privacy & Safety',
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSection('hub')}
          aria-label="Back to Me"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </button>
        <h2 className="font-display font-extrabold text-xl text-slate-900">
          {titleMap[section]}
        </h2>
      </div>

      {/* Section: Profile Customization */}
      {section === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={saveProfile}
            className="lg:col-span-7 bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4"
          >
            <div className="flex items-center gap-4 pb-3 border-b border-slate-100">
              <div className="relative shrink-0">
                <Avatar
                  name={profile.displayName}
                  emoji={profile.avatarEmoji}
                  color={profile.avatarColor}
                  photoUrl={profile.avatarPhotoUrl}
                  frame={profile.avatarFrame}
                  vipTier={profile.vipTier}
                  size="xl"
                  online
                />
                <button
                  type="button"
                  disabled={dpUploading}
                  onClick={() => dpInputRef.current?.click()}
                  aria-label="Change profile photo"
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow-md ring-2 ring-white flex items-center justify-center cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={dpInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleDpFileChange}
                  className="hidden"
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <p className="font-display font-bold text-xl text-slate-900 truncate">{profile.displayName}</p>
                <p className="text-xs text-slate-500">Lv.{xp.level} · @{profile.handle}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={dpUploading}
                    onClick={() => dpInputRef.current?.click()}
                    className="px-3 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <Camera className="w-3 h-3" />
                    {dpUploading ? 'Uploading...' : 'Change DP'}
                  </button>
                  {profile.avatarPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateProfile({ avatarPhotoUrl: '' })}
                      className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Display name</span>
                <input
                  type="text"
                  maxLength={40}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Handle</span>
                <input
                  type="text"
                  maxLength={32}
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Country / Region</span>
              <input
                type="text"
                maxLength={40}
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Signature / Bio</span>
              <textarea
                rows={3}
                maxLength={160}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Tell players what games you love..."
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-sky-500 text-white text-sm font-semibold hover:bg-sky-600 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">PLAY Show Look</h3>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">Emoji badge</p>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => onUpdateProfile({ avatarEmoji: em })}
                    className={`h-10 rounded-xl text-xl cursor-pointer border transition-colors ${
                      profile.avatarEmoji === em
                        ? 'border-sky-400 bg-sky-50'
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">Backdrop color</p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Color ${col}`}
                    onClick={() => onUpdateProfile({ avatarColor: col })}
                    className={`w-8 h-8 rounded-full cursor-pointer ${
                      profile.avatarColor === col ? 'ring-2 ring-offset-2 ring-slate-900' : ''
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">Avatar frames</p>
              <div className="space-y-2">
                {AVATAR_FRAMES.map((fr) => {
                  const active = profile.avatarFrame === fr.id;
                  return (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => onBuyFrame(fr.id, active ? 0 : fr.cost)}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold cursor-pointer ${
                        active ? 'border-sky-400 bg-sky-50 text-sky-700' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{fr.label}</span>
                      <span className="tabular-nums">
                        {active ? 'Equipped' : fr.cost === 0 ? 'Free' : `${fr.cost} coins`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section: Top-Up Store & Wallet */}
      {section === 'wallet' && (
        <div className="space-y-5">
          {/* Balance Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-amber-50 border border-amber-100 rounded-3xl p-4">
              <p className="text-xs text-amber-700 font-semibold">Gold Coins</p>
              <p className="font-display font-extrabold text-2xl text-amber-700 tabular-nums mt-1">
                {profile.coins.toLocaleString()}
              </p>
            </div>
            <div className="bg-sky-50 border border-sky-100 rounded-3xl p-4">
              <p className="text-xs text-sky-700 font-semibold">Charm Diamonds</p>
              <p className="font-display font-extrabold text-2xl text-sky-700 tabular-nums mt-1">
                {profile.diamonds.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Free Gold Daily Cap (Tasks Only — Max 100/day) */}
          <div className="bg-white rounded-3xl border border-emerald-200/70 shadow-sm p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Daily Free Gold Limit (Tasks Only)
                </h3>
                <p className="text-[11px] text-slate-500">
                  No unlimited free coins — max {MAX_DAILY_FREE_GOLD} free Gold per day from Tasks.
                </p>
              </div>
              <span className="font-display font-extrabold text-sm text-emerald-600 tabular-nums shrink-0">
                {freeGoldEarnedToday} / {MAX_DAILY_FREE_GOLD}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all"
                style={{ width: `${Math.min(100, Math.round((freeGoldEarnedToday / MAX_DAILY_FREE_GOLD) * 100))}%` }}
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <p className="text-[11px] text-slate-500">
                Daily Login gives <strong>Free Gifts + XP</strong> (0 extra free Gold).
              </p>
              <button
                type="button"
                disabled={dailyClaimedToday}
                onClick={onClaimDailyLogin}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${
                  dailyClaimedToday
                    ? 'bg-slate-100 text-slate-400 cursor-default'
                    : 'bg-rose-500 text-white hover:bg-rose-600 cursor-pointer'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                {dailyClaimedToday ? 'Gifts Claimed' : 'Login Gifts'}
              </button>
            </div>
          </div>

          {/* 10th of Every Month Special ₹700 Top-Up */}
          <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 text-white p-5 shadow-md space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider">
                  <Calendar className="w-3 h-3" />
                  10th Monthly Special
                </span>
                <h3 className="font-display font-extrabold text-xl leading-tight">
                  ₹{TENTH_MONTHLY_OFFER.priceInr} Monthly Drop
                </h3>
                <p className="text-xs text-white/90">
                  <strong>{TENTH_MONTHLY_OFFER.coins.toLocaleString()} Gold</strong> +{' '}
                  <strong>{TENTH_MONTHLY_OFFER.bonusDiamonds} Diamonds</strong> · Once every month on the 10th
                </p>
              </div>
              <span className="text-3xl leading-none">🎁</span>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {tenthAlreadyUsed
                  ? 'Used this month'
                  : tenthStatus.isAvailableToday
                  ? 'Available today!'
                  : `Unlocks ${tenthStatus.nextLabel} (${tenthStatus.daysLeft}d left)`}
              </span>
              <button
                type="button"
                disabled={!tenthStatus.isAvailableToday || tenthAlreadyUsed}
                onClick={() =>
                  setCheckout({
                    packId: TENTH_MONTHLY_OFFER.id,
                    label: TENTH_MONTHLY_OFFER.title,
                    priceInr: TENTH_MONTHLY_OFFER.priceInr,
                    summary: `${TENTH_MONTHLY_OFFER.coins.toLocaleString()} Gold + ${TENTH_MONTHLY_OFFER.bonusDiamonds} Diamonds`,
                  })
                }
                className={`px-4 py-2 rounded-xl text-xs font-display font-extrabold shrink-0 ${
                  tenthStatus.isAvailableToday && !tenthAlreadyUsed
                    ? 'bg-amber-300 text-slate-950 hover:brightness-105 cursor-pointer'
                    : 'bg-white/20 text-white/75 cursor-not-allowed'
                }`}
              >
                {tenthAlreadyUsed
                  ? 'Claimed'
                  : tenthStatus.isAvailableToday
                  ? 'Order ₹700'
                  : 'Locked'}
              </button>
            </div>
          </div>

          {/* Gold Coin Top-Up Packs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-lg text-slate-900">
                Gold Coin Top-Up (INR)
              </h3>
              <button
                type="button"
                onClick={async () => {
                  setSyncingOrders(true);
                  await onSyncTopupOrders();
                  setSyncingOrders(false);
                }}
                className="text-xs font-bold text-sky-600 inline-flex items-center gap-1 cursor-pointer hover:underline"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingOrders ? 'animate-spin' : ''}`} />
                Sync Orders
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {COIN_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 flex flex-col justify-between gap-3 relative"
                >
                  {pack.badge && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black uppercase">
                      {pack.badge}
                    </span>
                  )}
                  <div className="space-y-1">
                    <Coins className="w-6 h-6 text-amber-500" />
                    <p className="font-display font-extrabold text-xl text-slate-900 tabular-nums">
                      {pack.coins.toLocaleString()}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">{pack.label}</p>
                    {pack.bonusDiamonds > 0 && (
                      <p className="text-[10px] font-bold text-cyan-600">
                        +{pack.bonusDiamonds} bonus 💎
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCheckout({
                        packId: pack.id,
                        label: `${pack.label} (${pack.coins.toLocaleString()} Gold)`,
                        priceInr: pack.priceInr,
                        summary: `${pack.coins.toLocaleString()} Gold${pack.bonusDiamonds > 0 ? ` + ${pack.bonusDiamonds} Diamonds` : ''}`,
                      })
                    }
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-white text-xs font-display font-extrabold cursor-pointer"
                  >
                    ₹{pack.priceInr} Top-Up
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Guard & CP Rates Quick Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenGuardRanking}
              className="bg-white rounded-3xl border border-amber-200/70 p-4 text-left hover:bg-amber-50/40 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-slate-900">
                  <Shield className="w-4 h-4 text-amber-500" />
                  Guard List &amp; Shift
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold tabular-nums">
                  {GUARD_SHIFT_COST.toLocaleString()} Gold
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Active Guards: <strong>{guards.length}</strong> · Shift any Guard slot for 3,000 Gold (30 days).
              </p>
            </button>

            <button
              type="button"
              onClick={() => onOpenIntimateSpace?.()}
              className="bg-white rounded-3xl border border-rose-200/70 p-4 text-left hover:bg-rose-50/40 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-slate-900">
                  <Heart className="w-4 h-4 text-rose-500" />
                  CP Bond Rates
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                  5k / 10k / 20k
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {CP_RATE_PLANS.map((p) => `${p.costGold.toLocaleString()}`).join(' · ')} Gold tiers in Intimate Space.
              </p>
            </button>
          </div>

          {/* Pending / Recent Top-Up Orders */}
          {topupOrders.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">Top-Up Order Status</h3>
              <div className="divide-y divide-slate-100">
                {topupOrders.slice(0, 8).map((ord) => (
                  <div key={ord.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{ord.label}</p>
                      <p className="text-[10px] text-slate-400">
                        ₹{ord.priceInr} · {ord.paymentMethod} · Ref {ord.utrRef}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        ord.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : ord.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {ord.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
            <h3 className="font-display font-bold text-lg text-slate-900">Recent transactions</h3>
            {transactions.length === 0 ? (
              <p className="text-sm text-slate-500">Your coin and diamond history will appear here.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {transactions.slice(0, 12).map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{tx.note}</p>
                      <p className="text-[11px] text-slate-400">
                        {tx.type.replace('_', ' ')} · {new Date(tx.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`font-display font-bold text-sm tabular-nums ${
                        tx.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} {tx.currency === 'diamonds' ? '💎' : '🪙'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section: VIP Top-Up Membership (₹100 / ₹300 / ₹1000 with 30-Day Timing & Daily Gold Claim) */}
      {section === 'vip' && (
        <div className="space-y-4">
          {activeVipPlan && (
            <div className={`rounded-3xl bg-gradient-to-r ${activeVipPlan.accent} text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
              <div className="space-y-1">
                <p className="text-[11px] font-black uppercase tracking-wider text-white/85">
                  Active Plan · {activeVipPlan.shortTag}
                </p>
                <h3 className="font-display font-extrabold text-2xl">
                  {activeVipPlan.title}
                </h3>
                <p className="text-xs text-white/90 tabular-nums">
                  {vipMsLeft > 0
                    ? `Time left: ${vipDaysLeft}d ${vipHoursLeft}h · Expires ${new Date(vipMeta.expiresAt).toLocaleDateString('en-IN')}`
                    : '30-day cycle active'}
                </p>
              </div>
              <button
                type="button"
                disabled={vipClaimedToday}
                onClick={onClaimVipDailyGold}
                className={`px-4 py-2.5 rounded-2xl text-xs font-display font-extrabold shrink-0 ${
                  vipClaimedToday
                    ? 'bg-white/25 text-white cursor-default'
                    : 'bg-white text-slate-900 hover:bg-amber-50 cursor-pointer shadow-sm'
                }`}
              >
                {vipClaimedToday
                  ? `Claimed Today (+${activeVipPlan.dailyGoldClaim})`
                  : `Claim +${activeVipPlan.dailyGoldClaim} VIP Gold`}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {VIP_PLANS.map((plan) => {
              const isCurrent = profile.vipTier === plan.tier && vipMsLeft > 0;
              return (
                <div
                  key={plan.tier}
                  className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col"
                >
                  <div className={`bg-gradient-to-r ${plan.accent} p-5 text-white space-y-1`}>
                    <div className="flex items-center justify-between">
                      <Crown className="w-6 h-6" />
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black">
                        {plan.durationDays} Days
                      </span>
                    </div>
                    <h3 className="font-display font-extrabold text-xl">{plan.title}</h3>
                    <p className="font-display font-black text-2xl tabular-nums">
                      ₹{plan.priceInr}
                      <span className="text-xs font-semibold text-white/85"> / month</span>
                    </p>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <ul className="space-y-2 text-xs text-slate-600">
                      {plan.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() =>
                        setCheckout({
                          packId: `vip-${plan.tier}`,
                          label: `${plan.title} (₹${plan.priceInr} / ${plan.durationDays} Days)`,
                          priceInr: plan.priceInr,
                          summary: `${plan.durationDays} Days ${plan.title} + ${plan.dailyGoldClaim} Gold/day (${plan.monthlyGoldTotal.toLocaleString()} Gold/month)`,
                        })
                      }
                      className={`w-full py-2.5 rounded-xl text-xs font-display font-extrabold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isCurrent
                        ? `Extend +30 Days (₹${plan.priceInr})`
                        : `Activate ${plan.title} (₹${plan.priceInr})`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top-Up UPI Order Checkout Sheet */}
      {checkout && (
        <div
          className="fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCheckout(null)}
        >
          <form
            onSubmit={submitCheckout}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl animate-soft-pop"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-600">
                  Official Top-Up Order
                </p>
                <h4 className="font-display font-extrabold text-lg text-slate-900 leading-tight">
                  {checkout.label}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">{checkout.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setCheckout(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900">Amount Payable</span>
              <span className="font-display font-extrabold text-xl text-amber-700 tabular-nums">
                ₹{checkout.priceInr}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">Payment Method</p>
              <div className="grid grid-cols-2 gap-2">
                {(['UPI', 'Google Pay', 'PhonePe', 'Paytm'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      payMethod === m
                        ? 'border-sky-500 bg-sky-50 text-sky-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">
                UPI / UTR Transaction Reference ID
              </span>
              <input
                type="text"
                value={utrRef}
                onChange={(e) => setUtrRef(e.target.value)}
                placeholder="Enter 12-digit UTR / Ref ID"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </label>

            {orderError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {orderError}
              </p>
            )}

            <p className="text-[10px] text-slate-500 leading-relaxed">
              Orders go straight to <strong>SAANU Official</strong> for verification. Once approved,
              your Gold or VIP timing credits automatically when you open Wallet or tap Sync Orders.
            </p>

            <button
              type="submit"
              disabled={orderBusy}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-display font-bold text-sm cursor-pointer"
            >
              {orderBusy ? 'Submitting…' : `Submit Order (₹${checkout.priceInr})`}
            </button>
          </form>
        </div>
      )}

      {/* Section: Privacy & Age-Appropriate Safety */}
      {section === 'safety' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">Safety & privacy settings</h3>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">Age group protection</p>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { id: 'teen_13_17', label: 'Teen (13–17)' },
                  { id: 'adult_18_plus', label: 'Adult (18+)' },
                ] as { id: AgeGroup; label: string }[]).map((ag) => (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ageGroup: ag.id,
                        safeChatFilter: ag.id === 'teen_13_17' ? true : settings.safeChatFilter,
                      })
                    }
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                      settings.ageGroup === ag.id
                        ? 'border-sky-400 bg-sky-50 text-sky-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {ag.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">Who can send private messages</p>
              <div className="grid grid-cols-3 gap-2">
                {(['everyone', 'friends', 'nobody'] as ChatPrivacy[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ privacyChatFrom: mode })}
                    className={`py-2.5 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                      settings.privacyChatFrom === mode
                        ? 'border-sky-400 bg-sky-50 text-sky-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {([
              {
                key: 'safeChatFilter' as const,
                title: 'Age-appropriate chat filter',
                desc: 'Automatically masks flagged words in rooms and DMs.',
              },
              {
                key: 'showOnlineStatus' as const,
                title: 'Show online status',
                desc: 'Let friends see when you are active in the lobby.',
              },
              {
                key: 'allowVoiceInvites' as const,
                title: 'Allow voice room invites',
                desc: 'Let other players invite you onto open mic seats.',
              },
            ]).map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-3 border-t border-slate-100"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings[item.key]}
                  onClick={() => onUpdateSettings({ [item.key]: !settings[item.key] })}
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    settings[item.key] ? 'bg-sky-500' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings[item.key] ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Ban className="w-5 h-5 text-rose-500" />
              <h3 className="font-display font-bold text-lg text-slate-900">
                Blocked players ({blockedUsers.length})
              </h3>
            </div>
            {blockedUsers.length === 0 ? (
              <p className="text-sm text-slate-500">You have not blocked anyone.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {blockedUsers.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-800">{b.blockedName}</span>
                    <button
                      type="button"
                      onClick={() => onUnblock(b.blockedId)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
