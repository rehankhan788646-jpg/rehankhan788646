import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Gamepad2,
  Radio,
  MessageCircle,
  Compass,
  User as UserIcon,
  Coins,
  Power,
} from 'lucide-react';
import {
  auth,
  consumeRedirectAuthResult,
  db,
  handleFirestoreError,
  loginWithGoogle,
  logoutAccount,
  makePairId,
  makeSafeId,
  OperationType,
  PENDING_DISPLAY_NAME_KEY,
  testConnection,
} from './lib/firebase';
import {
  logoutLocalSession,
  restoreLocalSession,
  updateLocalProfile,
  type LocalAuthPayload,
} from './lib/localAuth';
import { OfficialControlPanel } from './components/OfficialControlPanel';
import { ShopAndInventoryModal } from './components/ShopAndInventoryModal';
import {
  OwnedInventoryEntry,
  ShopItemDef,
  getShopItemById,
  loadEquippedRingId,
  loadUserInventory,
  saveEquippedRingId,
  saveUserInventory,
} from './lib/shopCatalog';
import {
  CP_RATE_PLANS,
  DAILY_FREE_BOX_REWARD,
  DAILY_TASKS,
  DEFAULT_STARTER_FREE_GIFTS,
  GUARD_DURATION_DAYS,
  GUARD_SHIFT_COST,
  MAX_DAILY_FREE_GOLD,
  TASK_FREE_GIFT_DROPS,
  VIP_PLANS,
  calcGiftReturns,
  computeLevelFromXp,
  getCharmBadge,
  getTodayKey,
  rollLuckyGiftGold,
} from './lib/catalog';
import { sound } from './lib/sound';
import {
  AvatarFrame,
  BlockRecord,
  ChatMessage,
  CpTierId,
  DailyTaskDef,
  DirectThread,
  FriendshipRecord,
  GameId,
  GameResultPayload,
  GiftItem,
  GuardEntry,
  PresenceUser,
  RoomCategory,
  RoomMode,
  RoomSeat,
  RoomTier,
  SpyMode,
  SpyRoom,
  TabId,
  TaskProgress,
  TopupOrder,
  UserPrivateSettings,
  UserProfile,
  VipTier,
  VoiceRoom,
  WalletTransaction,
} from './types';
import { useRealtime } from './hooks/useRealtime';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AutoInstallBanner, PWAInstallButton } from './components/PWAInstallButton';
import { AuthGateScreen } from './components/AuthGateScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GamesHomeView } from './components/GamesHomeView';
import { VoiceRoomView } from './components/VoiceRoomView';
import { ChatsView } from './components/ChatsView';
import { DiscoverView } from './components/DiscoverView';
import { MeView } from './components/MeView';
import { GameArena } from './components/games/GameArena';
import { SpyGameHub } from './components/games/SpyGameHub';
import { GiftPickerSheet } from './components/GiftPickerSheet';
import { SafetyModal } from './components/SafetyModal';
import { UserProfileModal } from './components/UserProfileModal';
import {
  CharmLevelsModal,
  GuardRankingModal,
  AdvancedRoomModal,
} from './components/SocialModals';
import { AppSplashScreen } from './components/AppSplashScreen';
import { IntimateSpaceModal } from './components/IntimateSpaceModal';
import { MusicProgress, RoomAudioEngine } from './components/RoomMusicDrawer';

const GUEST_STORAGE_KEY = 'itachi_world_guest_v1';
const RECENT_GAMES_KEY = 'itachi_world_recent_games_v1';

function loadRecentlyPlayed(): GameId[] {
  try {
    const raw = localStorage.getItem(RECENT_GAMES_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.slice(0, 6) as GameId[];
    }
  } catch {
    // Ignore storage error
  }
  return ['mimic-party', 'bingo', 'quiz-game'];
}

function createInitialGuestProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.uid && parsed?.displayName) return parsed as UserProfile;
    }
  } catch {
    // Ignore storage error
  }
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const guest: UserProfile = {
    uid: `guest_${suffix}_${Date.now().toString(36).slice(-4)}`,
    displayName: `Guest ${suffix}`,
    handle: `player${suffix}`,
    avatarColor: '#0ea5e9',
    avatarEmoji: '🦊',
    avatarPhotoUrl: '',
    avatarFrame: 'sky',
    bio: 'Exploring games and voice rooms in ITACHI WORLD.',
    country: 'Global',
    level: 1,
    xp: 40,
    coins: 0,
    diamonds: 0,
    rankingScore: 0,
    wins: 0,
    vipTier: 'none',
    streakDays: 1,
    lastDailyClaim: '',
    role: 'member',
  };
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guest));
  } catch {
    // Ignore
  }
  return guest;
}

const DEFAULT_SETTINGS = (uid: string): UserPrivateSettings => ({
  uid,
  ageGroup: 'adult_18_plus',
  privacyChatFrom: 'everyone',
  safeChatFilter: true,
  showOnlineStatus: true,
  allowVoiceInvites: true,
});

function MainApp() {
  const [tab, setTab] = useState<TabId>('games');
  const [discoverSubTab, setDiscoverSubTab] = useState<'people' | 'leaderboard' | 'friends'>('people');
  const [meSection, setMeSection] = useState<'hub' | 'profile' | 'wallet' | 'vip' | 'safety'>('hub');
  const [roomMinimized, setRoomMinimized] = useState(false);
  const [intimateSpaceOpen, setIntimateSpaceOpen] = useState(false);
  const [officialPanelOpen, setOfficialPanelOpen] = useState(false);
  const [charmModalOpen, setCharmModalOpen] = useState(false);
  const [guardModalOpen, setGuardModalOpen] = useState(false);
  const [advancedRoomOpen, setAdvancedRoomOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [localSessionActive, setLocalSessionActive] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(() => createInitialGuestProfile());
  const [settings, setSettings] = useState<UserPrivateSettings>(() => DEFAULT_SETTINGS(profile.uid));
  const [tasks, setTasks] = useState<Record<string, TaskProgress>>({});
  const [freeGifts, setFreeGifts] = useState<Record<string, number>>({});
  void setFreeGifts;
  const [freeBoxClaimedDay, setFreeBoxClaimedDay] = useState<string>(() => {
    try {
      return localStorage.getItem('itachi_free_box_day') || '';
    } catch {
      return '';
    }
  });
  const freeBoxClaimedToday = freeBoxClaimedDay === getTodayKey();
  const [freeGoldTracker, setFreeGoldTracker] = useState<{ day: string; earned: number }>(() => {
    try {
      const raw = localStorage.getItem('itachi_free_gold_daily_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { day?: string; earned?: number };
        if (parsed.day === getTodayKey()) {
          return { day: parsed.day, earned: Math.max(0, Math.min(MAX_DAILY_FREE_GOLD, Number(parsed.earned) || 0)) };
        }
      }
    } catch {
      // ignore
    }
    return { day: getTodayKey(), earned: 0 };
  });
  const freeGoldEarnedToday = freeGoldTracker.day === getTodayKey() ? freeGoldTracker.earned : 0;

  const [vipMeta, setVipMeta] = useState<{ expiresAt: string; lastDailyClaim: string }>(() => {
    try {
      const raw = localStorage.getItem('itachi_vip_meta_v1');
      if (raw) return JSON.parse(raw) as { expiresAt: string; lastDailyClaim: string };
    } catch {
      // ignore
    }
    return { expiresAt: '', lastDailyClaim: '' };
  });

  const [guards, setGuards] = useState<GuardEntry[]>(() => {
    try {
      const raw = localStorage.getItem('itachi_guard_list_v1');
      if (raw) return JSON.parse(raw) as GuardEntry[];
    } catch {
      // ignore
    }
    return [];
  });

  const [topupOrders, setTopupOrders] = useState<TopupOrder[]>([]);
  const [tenthClaimedMonth, setTenthClaimedMonth] = useState<string>(() => {
    try {
      return localStorage.getItem('itachi_tenth_topup_month') || '';
    } catch {
      return '';
    }
  });
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<PresenceUser[]>([]);
  const [friendships, setFriendships] = useState<FriendshipRecord[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockRecord[]>([]);
  const [threads, setThreads] = useState<DirectThread[]>([]);
  const [activePeer, setActivePeer] = useState<PresenceUser | null>(null);

  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [spyHubOpen, setSpyHubOpen] = useState(false);
  const [recentlyPlayed, setRecentlyPlayed] = useState<GameId[]>(() => loadRecentlyPlayed());
  const [profileModalUser, setProfileModalUser] = useState<PresenceUser | null>(null);
  const [giftTarget, setGiftTarget] = useState<{
    kind: 'room' | 'dm';
    name: string;
    peer?: PresenceUser;
  } | null>(null);
  const [safetyTarget, setSafetyTarget] = useState<{
    id: string;
    name: string;
    type: 'user' | 'room' | 'message';
  } | null>(null);
  const [shopModalMode, setShopModalMode] = useState<'shop' | 'inventory' | null>(null);
  const [inventory, setInventory] = useState<OwnedInventoryEntry[]>(() =>
    loadUserInventory(profile.uid)
  );
  const [equippedRingId, setEquippedRingId] = useState<string>(() =>
    loadEquippedRingId(profile.uid)
  );
  const equippedRingEmoji = getShopItemById(equippedRingId)?.emoji || '';
  const [toast, setToast] = useState('');
  const [roomSpeakerOn, setRoomSpeakerOn] = useState(true);
  const [musicProgress, setMusicProgress] = useState<MusicProgress>({ currentTime: 0, duration: 0 });
  const localAudioMapRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    setInventory(loadUserInventory(profile.uid));
    setEquippedRingId(loadEquippedRingId(profile.uid));
  }, [profile.uid]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? '' : cur));
    }, 2800);
  }, []);

  useEffect(() => {
    testConnection();
  }, []);

  const handleIncomingDm = useCallback(
    (peerUid: string, msg: ChatMessage) => {
      const myUid = profile.uid;
      const threadId = msg.threadId || makePairId(myUid, peerUid);
      setThreads((prev) => {
        const existing = prev.find((t) => t.id === threadId);
        const peerName = msg.senderId === myUid ? existing?.peerName || 'Player' : msg.senderName;
        const preview = msg.type === 'gift' ? `${msg.giftEmoji || '🎁'} ${msg.text}` : msg.text;
        const updated: DirectThread = {
          id: threadId,
          peerId: existing?.peerId || (msg.senderId === myUid ? peerUid : msg.senderId),
          peerName,
          peerHandle: existing?.peerHandle || 'player',
          peerEmoji: msg.senderId === myUid ? existing?.peerEmoji || '🦊' : msg.senderEmoji || '🦊',
          peerColor: msg.senderId === myUid ? existing?.peerColor || '#0ea5e9' : msg.senderColor || '#0ea5e9',
          lastMessage: preview,
          lastSenderId: msg.senderId,
          updatedAt: msg.createdAt,
        };
        return [updated, ...prev.filter((t) => t.id !== threadId)];
      });
    },
    [profile.uid]
  );

  const realtime = useRealtime({
    profile,
    userEmail: firebaseUser?.email || '',
    safeChatFilter: settings.safeChatFilter,
    onDirectMessage: handleIncomingDm,
    onRedPacketReward: (amount, senderName) => {
      sound.coin();
      updateProfilePatch({ coins: profile.coins + amount }).catch(() => {});
      logTransaction('gift_received', 'coins', amount, `Red Packet from ${senderName}`).catch(() => {});
      showToast(`Grabbed +${amount.toLocaleString()} Gold from ${senderName}!`);
    },
    onToast: showToast,
  });

  // Load Firestore data strictly after authReady && user
  const syncUserFromFirestore = useCallback(async (user: User) => {
    const uid = makeSafeId(user.uid);
    const userRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const d = snap.data();
        let customDp = '';
        try {
          customDp = localStorage.getItem(`itachi_custom_dp_v1_${uid}`) || '';
        } catch {
          // ignore
        }
        setProfile({
          uid,
          displayName: String(d.displayName || user.displayName || 'Player'),
          handle: String(d.handle || 'player'),
          avatarColor: String(d.avatarColor || '#0ea5e9'),
          avatarEmoji: String(d.avatarEmoji || '🦊'),
          avatarPhotoUrl: customDp || String(d.avatarPhotoUrl || user.photoURL || ''),
          avatarFrame: (d.avatarFrame as AvatarFrame) || 'none',
          bio: String(d.bio || ''),
          country: String(d.country || 'Global'),
          level: Number(d.level) || 1,
          xp: Number(d.xp) || 0,
          coins: Number.isFinite(Number(d.coins)) ? Number(d.coins) : 0,
          diamonds: Number(d.diamonds) || 0,
          rankingScore: Number(d.rankingScore) || 0,
          wins: Number(d.wins) || 0,
          vipTier: (d.vipTier as VipTier) || 'none',
          streakDays: Number(d.streakDays) || 1,
          lastDailyClaim: String(d.lastDailyClaim || ''),
          role: 'member',
        });
      } else {
        let pendingName = '';
        try {
          pendingName = (localStorage.getItem(PENDING_DISPLAY_NAME_KEY) || '').trim();
          if (pendingName) localStorage.removeItem(PENDING_DISPLAY_NAME_KEY);
        } catch {
          // ignore
        }
        const rawHandleBase =
          user.email?.split('@')[0] ||
          (user.phoneNumber ? `p_${user.phoneNumber.replace(/\D/g, '').slice(-6)}` : '') ||
          `player_${uid.slice(0, 5)}`;
        const fresh: UserProfile = {
          uid,
          displayName: (user.displayName || pendingName || (user.phoneNumber ? `Player ${user.phoneNumber.slice(-4)}` : 'Player')).slice(0, 40),
          handle: rawHandleBase
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '')
            .slice(0, 28) || `player_${uid.slice(0, 5)}`,
          avatarColor: '#0ea5e9',
          avatarEmoji: '🦊',
          avatarPhotoUrl: (user.photoURL || '').slice(0, 500),
          avatarFrame: 'sky',
          bio: 'Playing party games in ITACHI WORLD.',
          country: 'Global',
          level: 1,
          xp: 0,
          coins: 0,
          diamonds: 0,
          rankingScore: 0,
          wins: 0,
          vipTier: 'none',
          streakDays: 1,
          lastDailyClaim: '',
          role: 'member',
        };
        try {
          await setDoc(userRef, {
            ...fresh,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (writeErr) {
          console.warn('Firestore profile create skipped:', writeErr);
        }
        setProfile(fresh);
      }
    } catch (err) {
      console.warn('Firestore profile read skipped:', err);
    }

    // Load isolated private settings
    try {
      const privRef = doc(db, 'users', uid, 'private', 'info');
      const privSnap = await getDoc(privRef);
      if (privSnap.exists()) {
        const p = privSnap.data();
        setSettings({
          uid,
          email: String(p.email || user.email || ''),
          phone: String(p.phone || user.phoneNumber || ''),
          ageGroup: p.ageGroup === 'teen_13_17' ? 'teen_13_17' : 'adult_18_plus',
          privacyChatFrom: ['everyone', 'friends', 'nobody'].includes(p.privacyChatFrom)
            ? p.privacyChatFrom
            : 'everyone',
          safeChatFilter: p.safeChatFilter !== false,
          showOnlineStatus: p.showOnlineStatus !== false,
          allowVoiceInvites: p.allowVoiceInvites !== false,
        });
      } else {
        const initPriv: UserPrivateSettings = {
          uid,
          email: user.email || '',
          phone: user.phoneNumber || '',
          ageGroup: 'adult_18_plus',
          privacyChatFrom: 'everyone',
          safeChatFilter: true,
          showOnlineStatus: true,
          allowVoiceInvites: true,
        };
        await setDoc(privRef, {
          ...initPriv,
          updatedAt: serverTimestamp(),
        });
        setSettings(initPriv);
      }
    } catch (err) {
      console.warn('Firestore private settings sync skipped:', err);
    }

    // Load transactions, tasks, friendships, follows, blocks, directory
    try {
      const txSnap = await getDocs(
        query(collection(db, 'users', uid, 'transactions'), orderBy('createdAt', 'desc'), limit(20))
      );
      setTransactions(
        txSnap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString();
          return {
            id: d.id,
            uid,
            type: data.type,
            currency: data.currency,
            amount: Number(data.amount) || 0,
            note: String(data.note || ''),
            createdAt: ts,
          };
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`);
    }

    try {
      const today = getTodayKey();
      const taskSnap = await getDocs(query(collection(db, 'users', uid, 'tasks'), limit(20)));
      const map: Record<string, TaskProgress> = {};
      taskSnap.docs.forEach((d) => {
        const t = d.data();
        if (t.dayKey === today) {
          map[t.taskId] = {
            taskId: t.taskId,
            dayKey: t.dayKey,
            progress: Number(t.progress) || 0,
            claimed: Boolean(t.claimed),
          };
        }
      });
      setTasks(map);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`);
    }

    try {
      const fASnap = await getDocs(query(collection(db, 'friendships'), where('userA', '==', uid), limit(40)));
      const fBSnap = await getDocs(query(collection(db, 'friendships'), where('userB', '==', uid), limit(40)));
      const combined = new Map<string, FriendshipRecord>();
      [...fASnap.docs, ...fBSnap.docs].forEach((d) => {
        const f = d.data();
        const peerId = f.userA === uid ? f.userB : f.userA;
        combined.set(d.id, {
          id: d.id,
          userA: f.userA,
          userB: f.userB,
          requesterId: f.requesterId,
          peerId,
          peerName: String(f.peerName || 'Player'),
          peerEmoji: String(f.peerEmoji || '🦊'),
          status: f.status === 'accepted' ? 'accepted' : 'pending',
        });
      });
      setFriendships(Array.from(combined.values()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'friendships');
    }

    try {
      const folSnap = await getDocs(query(collection(db, 'follows'), where('followerId', '==', uid), limit(50)));
      setFollowingIds(folSnap.docs.map((d) => String(d.data().followingId)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'follows');
    }

    try {
      const blkSnap = await getDocs(query(collection(db, 'blocks'), where('blockerId', '==', uid), limit(50)));
      setBlockedUsers(
        blkSnap.docs.map((d) => ({
          id: d.id,
          blockerId: uid,
          blockedId: String(d.data().blockedId),
          blockedName: String(d.data().blockedName || 'Player'),
        }))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'blocks');
    }

    try {
      const dirSnap = await getDocs(
        query(collection(db, 'users'), where('role', 'in', ['member', 'moderator', 'owner']), limit(30))
      );
      setDirectoryUsers(
        dirSnap.docs.map((d) => {
          const u = d.data();
          return {
            uid: d.id,
            displayName: String(u.displayName || 'Player'),
            handle: String(u.handle || 'player'),
            avatarEmoji: String(u.avatarEmoji || '🦊'),
            avatarColor: String(u.avatarColor || '#0ea5e9'),
            avatarPhotoUrl: String(u.avatarPhotoUrl || ''),
            avatarFrame: (u.avatarFrame as AvatarFrame) || 'none',
            vipTier: (u.vipTier as VipTier) || 'none',
            level: Number(u.level) || 1,
            country: String(u.country || 'Global'),
            bio: String(u.bio || ''),
            rankingScore: Number(u.rankingScore) || 0,
            wins: Number(u.wins) || 0,
            online: false,
          };
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  }, []);

  const applyLocalAuthPayload = useCallback((payload: LocalAuthPayload) => {
    let customDp = '';
    try {
      customDp = localStorage.getItem(`itachi_custom_dp_v1_${payload.profile.uid}`) || '';
    } catch {
      // ignore
    }
    setProfile({
      ...payload.profile,
      role: 'member',
      avatarPhotoUrl: customDp || payload.profile.avatarPhotoUrl || '',
    });
    setSettings({
      ...payload.settings,
      uid: payload.profile.uid,
    });
    setLocalSessionActive(true);
    setAuthReady(true);
  }, []);

  useEffect(() => {
    void consumeRedirectAuthResult();
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (cancelled) return;
      setFirebaseUser(user);
      if (user) {
        setLocalSessionActive(false);
        setAuthReady(true);
        await syncUserFromFirestore(user);
      } else {
        const localSess = await restoreLocalSession();
        if (cancelled) return;
        if (localSess) {
          applyLocalAuthPayload(localSess);
        } else {
          setLocalSessionActive(false);
          setAuthReady(true);
        }
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [syncUserFromFirestore, applyLocalAuthPayload]);

  // Helper to persist guest changes in localStorage when signed out
  const saveLocalIfGuest = useCallback(
    (next: UserProfile) => {
      if (!firebaseUser) {
        try {
          localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
      }
    },
    [firebaseUser]
  );

  const logTransaction = useCallback(
    async (
      type: WalletTransaction['type'],
      currency: WalletTransaction['currency'],
      amount: number,
      note: string
    ) => {
      const entry: WalletTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        uid: profile.uid,
        type,
        currency,
        amount,
        note: note.slice(0, 120),
        createdAt: new Date().toISOString(),
      };
      setTransactions((prev) => [entry, ...prev.slice(0, 29)]);
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'users', profile.uid, 'transactions', entry.id), {
            uid: profile.uid,
            type,
            currency,
            amount,
            note: entry.note,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Transaction log skipped:', err);
        }
      }
    },
    [firebaseUser, profile.uid]
  );

  const updateProfilePatch = useCallback(
    async (patch: Partial<UserProfile>) => {
      let updatedProfile: UserProfile | null = null;
      setProfile((prev) => {
        const next: UserProfile = {
          ...prev,
          ...patch,
          level: patch.xp !== undefined ? computeLevelFromXp(patch.xp) : prev.level,
        };
        updatedProfile = next;
        saveLocalIfGuest(next);
        return next;
      });

      // Persist uploaded custom DP (data URL) locally so it survives reloads even above Firestore's 500-char limit.
      if (patch.avatarPhotoUrl !== undefined && updatedProfile) {
        const targetUid = (updatedProfile as UserProfile).uid;
        try {
          if (patch.avatarPhotoUrl && patch.avatarPhotoUrl.startsWith('data:image/')) {
            localStorage.setItem(`itachi_custom_dp_v1_${targetUid}`, patch.avatarPhotoUrl);
          } else if (patch.avatarPhotoUrl === '') {
            localStorage.removeItem(`itachi_custom_dp_v1_${targetUid}`);
          }
        } catch {
          // ignore
        }
      }

      if (firebaseUser && updatedProfile) {
        const cleanPatch: Record<string, unknown> = { ...patch, updatedAt: serverTimestamp() };
        if (typeof cleanPatch.avatarPhotoUrl === 'string' && cleanPatch.avatarPhotoUrl.length > 500) {
          delete cleanPatch.avatarPhotoUrl;
        }
        if (patch.xp !== undefined) {
          cleanPatch.level = computeLevelFromXp(patch.xp);
        }
        // Only write to Firestore if there's at least one field besides updatedAt.
        if (Object.keys(cleanPatch).length > 1) {
          try {
            await updateDoc(doc(db, 'users', firebaseUser.uid), cleanPatch);
          } catch (err) {
            console.warn('Firestore profile sync skipped:', err);
          }
        }
      } else if (localSessionActive && updatedProfile) {
        const serverPatch: Partial<UserProfile> = { ...patch };
        if (typeof serverPatch.avatarPhotoUrl === 'string' && serverPatch.avatarPhotoUrl.length > 500) {
          delete serverPatch.avatarPhotoUrl;
        }
        if (patch.xp !== undefined) {
          serverPatch.level = computeLevelFromXp(patch.xp);
        }
        if (Object.keys(serverPatch).length > 0) {
          void updateLocalProfile(serverPatch);
        }
      }
    },
    [firebaseUser, localSessionActive, saveLocalIfGuest]
  );

  const bumpTaskProgress = useCallback(
    async (taskId: string, delta = 1) => {
      const def = DAILY_TASKS.find((t) => t.id === taskId);
      if (!def) return;
      const today = getTodayKey();
      const prev = tasks[taskId]?.dayKey === today ? tasks[taskId] : { taskId, dayKey: today, progress: 0, claimed: false };
      if (prev.claimed || prev.progress >= def.target) return;
      const next: TaskProgress = {
        taskId,
        dayKey: today,
        progress: Math.min(def.target, prev.progress + delta),
        claimed: false,
      };
      setTasks((cur) => ({ ...cur, [taskId]: next }));
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'tasks', taskId), {
            uid: firebaseUser.uid,
            taskId,
            dayKey: today,
            progress: next.progress,
            claimed: false,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/tasks/${taskId}`);
        }
      }
    },
    [firebaseUser, tasks]
  );

  const handleSignIn = async () => {
    try {
      sound.tap();
      await loginWithGoogle();
      showToast('Welcome back to ITACHI WORLD!');
    } catch {
      showToast('Sign-in was cancelled.');
    }
  };

  const handleSignOut = async () => {
    if (firebaseUser) {
      await logoutAccount();
    }
    if (localSessionActive) {
      await logoutLocalSession();
      setLocalSessionActive(false);
    }
    const guest = createInitialGuestProfile();
    setProfile(guest);
    setSettings(DEFAULT_SETTINGS(guest.uid));
    setFriendships([]);
    setFollowingIds([]);
    setBlockedUsers([]);
    setDirectoryUsers([]);
    setTransactions([]);
    setTasks({});
    showToast('Signed out.');
  };

  const dailyClaimedToday = profile.lastDailyClaim === getTodayKey();

  const awardFreeGoldCapped = async (requestedAmount: number, reason: string, txType: 'task' | 'game' = 'task') => {
    const today = getTodayKey();
    const earnedSoFar = freeGoldTracker.day === today ? freeGoldTracker.earned : 0;
    const remaining = Math.max(0, MAX_DAILY_FREE_GOLD - earnedSoFar);
    const granted = Math.max(0, Math.min(Math.floor(requestedAmount), remaining));
    if (granted <= 0) {
      return 0;
    }
    const nextTracker = { day: today, earned: earnedSoFar + granted };
    setFreeGoldTracker(nextTracker);
    try {
      localStorage.setItem('itachi_free_gold_daily_v1', JSON.stringify(nextTracker));
    } catch {
      // ignore
    }
    await updateProfilePatch({ coins: profile.coins + granted });
    await logTransaction(txType, 'coins', granted, `${reason} (Free ${nextTracker.earned}/${MAX_DAILY_FREE_GOLD} today)`);
    return granted;
  };

  const handleClaimDailyLogin = async () => {
    if (dailyClaimedToday) {
      showToast('You already claimed today’s login gifts!');
      return;
    }
    const today = getTodayKey();
    const nextStreak = profile.streakDays >= 7 ? 1 : profile.streakDays + (profile.lastDailyClaim ? 1 : 0);
    sound.gift();
    await updateProfilePatch({
      xp: profile.xp + 40,
      streakDays: nextStreak,
      lastDailyClaim: today,
    });
    showToast(`Day ${nextStreak} login: +40 XP! (Free Gold only via Tasks, max 100/day)`);
  };

  const handleClaimFreeBox = async () => {
    const today = getTodayKey();
    setFreeBoxClaimedDay(today);
    showToast('Free gift packs are disabled. Earn free Gold only via Daily Tasks (max 100/day).');
  };

  const handleClaimTask = async (task: DailyTaskDef) => {
    const prog = tasks[task.id];
    if (!prog || prog.progress < task.target || prog.claimed) return;
    sound.coin();
    const today = getTodayKey();
    setTasks((cur) => ({
      ...cur,
      [task.id]: { ...prog, claimed: true },
    }));
    const grantedGold = await awardFreeGoldCapped(task.rewardCoins, `Task: ${task.title}`, 'task');
    await updateProfilePatch({
      xp: profile.xp + task.rewardXp,
    });
    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'tasks', task.id), {
          uid: firebaseUser.uid,
          taskId: task.id,
          dayKey: today,
          progress: prog.progress,
          claimed: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/tasks/${task.id}`);
      }
    }
    if (grantedGold === 0) {
      showToast(`Daily Free Gold cap (100/100) reached! Got +${task.rewardXp} XP.`);
    } else {
      showToast(`+${grantedGold} Gold & +${task.rewardXp} XP!`);
    }
  };

  const handleGameComplete = async (res: GameResultPayload) => {
    const xpMult = profile.vipTier === 'gold' || profile.vipTier === 'diamond' ? 2 : 1;
    const xpGain = res.xpEarned * xpMult;
    // Games award XP, ranking & wins only — free Gold comes strictly from Daily Tasks (max 100/day).
    await updateProfilePatch({
      xp: profile.xp + xpGain,
      rankingScore: profile.rankingScore + Math.round(res.score / 2),
      wins: profile.wins + (res.won ? 1 : 0),
    });
    await bumpTaskProgress('play-game', 1);

    if (firebaseUser) {
      const matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'gameHistory', matchId), {
          userId: firebaseUser.uid,
          gameType: res.gameType,
          score: res.score,
          won: res.won,
          coinsEarned: 0,
          xpEarned: xpGain,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `gameHistory/${matchId}`);
      }
    }
  };

  const handleSendGift = async (
    gift: GiftItem,
    opts?: { useFree?: boolean; baseId?: string; qty?: number }
  ) => {
    if (!giftTarget) return;
    if (profile.coins < gift.cost) {
      showToast('Not enough coins for this gift.');
      return;
    }

    sound.gift();
    const qtySent = Math.max(1, Number(opts?.qty) || 1);
    const unitCost = Math.floor(gift.cost / qtySent);
    const { returnCharm } = calcGiftReturns(gift.cost);
    // Only gifts whose own price is > 99 Gold return +5 to +10 Gold (rare 1% jackpot +100).
    const lucky = rollLuckyGiftGold(unitCost);
    const prevCharm = getCharmBadge(profile.rankingScore || 0);
    const nextRankingScore = (profile.rankingScore || 0) + returnCharm;
    const nextCharm = getCharmBadge(nextRankingScore);

    const coinDelta = -gift.cost + lucky.gold;
    const nextBalance = Math.max(0, profile.coins + coinDelta);

    // Send live room/DM gift & show Gold return toast immediately so nothing blocks the reward feedback.
    const giftWithReturn =
      lucky.gold > 0 ? { ...gift, name: `${gift.name} (+${lucky.gold} Gold)` } : gift;
    if (giftTarget.kind === 'room') {
      realtime.sendRoomGift(giftWithReturn, giftTarget.name);
    } else if (giftTarget.peer) {
      realtime.sendDirectMessage(giftTarget.peer.uid, `sent ${giftWithReturn.name}`, 'gift', giftWithReturn);
      fetch('/api/guards/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guardianUid: profile.uid,
          guardianName: profile.displayName,
          guardianEmoji: profile.avatarEmoji,
          guardianColor: profile.avatarColor,
          guardianPhotoUrl: profile.avatarPhotoUrl,
          targetUid: giftTarget.peer.uid,
          targetName: giftTarget.peer.displayName,
          targetEmoji: giftTarget.peer.avatarEmoji,
          targetColor: giftTarget.peer.avatarColor,
          targetPhotoUrl: giftTarget.peer.avatarPhotoUrl,
          points: Math.max(1, returnCharm),
        }),
      }).catch(() => {});
    }

    if (lucky.isJackpot) {
      sound.coin();
      showToast(`🎉 +${lucky.gold} Gold JACKPOT! Balance: ${nextBalance.toLocaleString()} · +${returnCharm} Charm`);
    } else if (lucky.gold > 0) {
      sound.coin();
      showToast(`🪙 +${lucky.gold} Gold mila! Balance: ${nextBalance.toLocaleString()} · +${returnCharm} Charm`);
    } else if (nextCharm.level > prevCharm.level) {
      showToast(`Charm Up! ${nextCharm.icon} ${nextCharm.label}`);
    } else {
      showToast(`Sent ${gift.emoji} ${gift.name}! +${returnCharm} Charm`);
    }

    await updateProfilePatch({
      coins: nextBalance,
      diamonds: profile.diamonds + gift.diamondsAwarded,
      rankingScore: nextRankingScore,
    });
    logTransaction(
      'gift_sent',
      'coins',
      -gift.cost,
      `Sent ${gift.name} to ${giftTarget.name} (+${returnCharm} Charm)`
    ).catch(() => {});
    if (lucky.gold > 0) {
      logTransaction(
        'gift_received',
        'coins',
        lucky.gold,
        `${lucky.label} on ${gift.name}`
      ).catch(() => {});
    }
    bumpTaskProgress('send-gift', 1).catch(() => {});
  };

  const handleBuyShopItem = async (item: ShopItemDef) => {
    if (item.source !== 'gold') return;
    if (profile.coins < item.cost) {
      showToast(`Need ${item.cost.toLocaleString()} Gold.`);
      return;
    }
    sound.coin();
    await updateProfilePatch({ coins: profile.coins - item.cost });
    await logTransaction('gift_sent', 'coins', -item.cost, `Bought ${item.name} (Permanent)`);
    setInventory((prev) => {
      const idx = prev.findIndex((e) => e.itemId === item.id);
      const next =
        idx >= 0
          ? prev.map((e, i) => (i === idx ? { ...e, qty: e.qty + 1 } : e))
          : [...prev, { itemId: item.id, qty: 1, permanent: true, acquiredAt: new Date().toISOString() }];
      saveUserInventory(profile.uid, next);
      return next;
    });
    if (item.category === 'ring' && !equippedRingId) {
      setEquippedRingId(item.id);
      saveEquippedRingId(profile.uid, item.id);
    }
    showToast(`${item.emoji} ${item.name} added to My Inventory (Permanent)!`);
  };

  const handleEquipRing = (ringId: string) => {
    setEquippedRingId(ringId);
    saveEquippedRingId(profile.uid, ringId);
    if (ringId) {
      const def = getShopItemById(ringId);
      showToast(`${def?.emoji || '💍'} ${def?.name || 'Ring'} equipped!`);
    } else {
      showToast('Ring unequipped.');
    }
  };

  const handleCreateRoom = async (data: {
    title: string;
    category: RoomCategory;
    mode: RoomMode;
    roomTier: RoomTier;
    password?: string;
    announcement: string;
    maxSeats: number;
    coverUrl?: string;
  }): Promise<boolean> => {
    const isAdvanced = data.roomTier === 'advanced';
    if (isAdvanced && profile.coins < 1000) {
      sound.error();
      showToast('Not enough gold! Advance Room costs 1,000 coins.');
      return false;
    }
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          ownerId: profile.uid,
          ownerName: profile.displayName,
        }),
      });
      if (!res.ok) throw new Error('Could not create room');
      const json = await res.json();
      const created = json.room as VoiceRoom;

      if (isAdvanced) {
        await updateProfilePatch({ coins: profile.coins - 1000 });
        await logTransaction('topup', 'coins', -1000, `Created Advance Room: ${created.title}`);
      }

      await realtime.refreshRooms();
      realtime.joinRoom(created.id, data.password);
      setRoomMinimized(false);
      setTab('voice');

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'rooms', makeSafeId(created.id)), {
            title: created.title,
            category: created.category,
            gameType: created.gameType,
            ownerId: firebaseUser.uid,
            ownerName: profile.displayName,
            announcement: created.announcement,
            maxSeats: created.maxSeats,
            moderatorIds: [],
            isLocked: Boolean(created.isLocked),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `rooms/${created.id}`);
        }
      }
      sound.success();
      showToast(isAdvanced ? 'Advance Room opened (-1,000 gold)!' : 'Normal Room opened!');
      return true;
    } catch {
      showToast('Could not create room right now.');
      return false;
    }
  };

  const handleCreateSpyRoom = async (opts: {
    mode: SpyMode;
    maxPlayers: 6 | 8 | 10;
    password?: string;
    roomTier: RoomTier;
  }): Promise<SpyRoom | null> => {
    const isAdvanced = opts.roomTier === 'advanced';
    if (isAdvanced && profile.coins < 1000) {
      sound.error();
      showToast('Not enough gold! Advanced Spy Room costs 1,000 coins.');
      return null;
    }
    try {
      const res = await fetch('/api/spy/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...opts,
          ownerId: profile.uid,
          ownerName: profile.displayName,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      const json = await res.json();
      const created = json.room as SpyRoom;
      if (isAdvanced) {
        await updateProfilePatch({ coins: profile.coins - 1000 });
        await logTransaction('topup', 'coins', -1000, `Created Advanced Spy Room: ${created.id}`);
      }
      realtime.joinSpyRoom(created.id, opts.password);
      sound.success();
      showToast(isAdvanced ? `Advanced Spy Room ${created.id} opened (-1,000 gold)!` : `Spy Room ${created.id} opened!`);
      return created;
    } catch {
      showToast('Could not create Spy room.');
      return null;
    }
  };

  const handleJoinSpyRoom = (roomId: string, password?: string) => {
    sound.tap();
    setSpyHubOpen(true);
    realtime.joinSpyRoom(roomId, password);
  };

  const handleJoinRoom = (roomId: string, password?: string) => {
    sound.tap();
    realtime.joinRoom(roomId, password);
    setRoomMinimized(false);
    setTab('voice');
    bumpTaskProgress('join-voice', 1);
  };

  const handleLeaveRoom = () => {
    setRoomMinimized(false);
    realtime.leaveRoom();
  };

  const handleCopyInvite = () => {
    const url = window.location.origin;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    showToast('Invite link copied!');
  };

  const handleAddFriend = async (target: PresenceUser) => {
    const id = makePairId(profile.uid, target.uid);
    if (friendships.some((f) => f.id === id)) {
      showToast('Friend request already exists.');
      return;
    }
    const rec: FriendshipRecord = {
      id,
      userA: [profile.uid, target.uid].sort()[0],
      userB: [profile.uid, target.uid].sort()[1],
      requesterId: profile.uid,
      peerId: target.uid,
      peerName: target.displayName,
      peerEmoji: target.avatarEmoji,
      status: firebaseUser ? 'pending' : 'accepted',
    };
    setFriendships((prev) => [rec, ...prev]);
    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'friendships', id), {
          userA: rec.userA,
          userB: rec.userB,
          requesterId: firebaseUser.uid,
          peerName: target.displayName.slice(0, 40),
          peerEmoji: target.avatarEmoji.slice(0, 16),
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `friendships/${id}`);
      }
    }
    sound.success();
    showToast(firebaseUser ? `Friend request sent to ${target.displayName}` : `Added ${target.displayName} as a friend`);
  };

  const handleAcceptFriend = async (req: FriendshipRecord) => {
    setFriendships((prev) =>
      prev.map((f) => (f.id === req.id ? { ...f, status: 'accepted' } : f))
    );
    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'friendships', req.id), {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `friendships/${req.id}`);
      }
    }
    sound.success();
    showToast(`You and ${req.peerName} are now friends!`);
  };

  const handleToggleFollow = async (target: PresenceUser) => {
    const id = `${makeSafeId(profile.uid)}__${makeSafeId(target.uid)}`.slice(0, 128);
    const already = followingIds.includes(target.uid);
    setFollowingIds((prev) =>
      already ? prev.filter((x) => x !== target.uid) : [...prev, target.uid]
    );
    if (firebaseUser) {
      try {
        if (already) {
          await deleteDoc(doc(db, 'follows', id));
        } else {
          await setDoc(doc(db, 'follows', id), {
            followerId: firebaseUser.uid,
            followingId: target.uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, already ? OperationType.DELETE : OperationType.CREATE, `follows/${id}`);
      }
    }
    showToast(already ? `Unfollowed ${target.displayName}` : `Following ${target.displayName}`);
  };

  const handleBlockToggle = async (targetId: string, targetName: string) => {
    const id = `${makeSafeId(profile.uid)}__${makeSafeId(targetId)}`.slice(0, 128);
    const exists = blockedUsers.some((b) => b.blockedId === targetId);
    setBlockedUsers((prev) =>
      exists
        ? prev.filter((b) => b.blockedId !== targetId)
        : [...prev, { id, blockerId: profile.uid, blockedId: targetId, blockedName: targetName }]
    );
    if (firebaseUser) {
      try {
        if (exists) {
          await deleteDoc(doc(db, 'blocks', id));
        } else {
          await setDoc(doc(db, 'blocks', id), {
            blockerId: firebaseUser.uid,
            blockedId: targetId,
            blockedName: targetName.slice(0, 40),
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, `blocks/${id}`);
      }
    }
    showToast(exists ? `Unblocked ${targetName}` : `Blocked ${targetName}`);
  };

  const handleSubmitReport = async (reason: string, details: string) => {
    if (!safetyTarget) return;
    const isRoomModerator = Boolean(
      realtime.activeRoom &&
        (realtime.activeRoom.ownerId === profile.uid ||
          realtime.activeRoom.moderatorIds.includes(profile.uid))
    );
    let autoBanned = false;
    try {
      const resp = await fetch('/api/safety/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterId: profile.uid,
          targetId: safetyTarget.id,
          targetType: safetyTarget.type,
          reason,
          details,
          isRoomModerator,
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        autoBanned = Boolean(json.autoBanned);
      }
    } catch {
      // Ignore network errors while recording Firestore report
    }

    if (firebaseUser) {
      const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'reports', reportId), {
          reporterId: firebaseUser.uid,
          targetId: makeSafeId(safetyTarget.id),
          targetType: safetyTarget.type,
          reason: reason.slice(0, 64),
          details: details.slice(0, 500),
          status: autoBanned ? 'actioned' : 'open',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
      }
    }
    showToast(
      autoBanned
        ? `${safetyTarget.name} has been suspended by Safety Shield.`
        : 'Report submitted for moderation review.'
    );
  };

  const handleUpdateSettings = async (patch: Partial<UserPrivateSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'info'), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/private/info`);
      }
    } else if (localSessionActive) {
      void updateLocalProfile({}, patch);
    }
    showToast('Privacy settings saved.');
  };

  const handleSyncTopupOrders = useCallback(async () => {
    try {
      const res = await fetch(`/api/topup/orders/${encodeURIComponent(profile.uid)}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const orders = (data.orders || []) as TopupOrder[];
      setTopupOrders(orders);

      let creditedIds: string[] = [];
      try {
        creditedIds = JSON.parse(localStorage.getItem('itachi_credited_topups_v1') || '[]');
      } catch {
        creditedIds = [];
      }

      let addCoins = 0;
      let addDiamonds = 0;
      let nextVipTier = profile.vipTier;
      let nextVipFrame = profile.avatarFrame;
      let nextVipExpiresAt = vipMeta.expiresAt;
      let newlyCredited = false;

      for (const order of orders) {
        if (order.status === 'approved' && !creditedIds.includes(order.id)) {
          creditedIds.push(order.id);
          newlyCredited = true;
          if (order.coinsAwarded > 0) addCoins += order.coinsAwarded;
          if (order.diamondsAwarded && order.diamondsAwarded > 0) addDiamonds += order.diamondsAwarded;
          if (order.kind === 'vip' && order.vipTier) {
            const plan = VIP_PLANS.find((p) => p.tier === order.vipTier);
            nextVipTier = order.vipTier;
            if (plan) nextVipFrame = plan.frame;
            const days = order.vipDays || 30;
            const baseMs =
              nextVipExpiresAt && new Date(nextVipExpiresAt).getTime() > Date.now()
                ? new Date(nextVipExpiresAt).getTime()
                : Date.now();
            nextVipExpiresAt = new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
          }
          if (order.kind === 'tenth_special') {
            const mKey = new Date().toISOString().slice(0, 7);
            setTenthClaimedMonth(mKey);
            try {
              localStorage.setItem('itachi_tenth_topup_month', mKey);
            } catch {
              // ignore
            }
          }
          await logTransaction(
            order.kind === 'vip' ? 'vip' : 'topup',
            'coins',
            order.coinsAwarded,
            `Approved Top-Up: ${order.label} (₹${order.priceInr})`
          );
        }
      }

      if (newlyCredited) {
        try {
          localStorage.setItem('itachi_credited_topups_v1', JSON.stringify(creditedIds));
        } catch {
          // ignore
        }
        const nextMeta = { ...vipMeta, expiresAt: nextVipExpiresAt };
        setVipMeta(nextMeta);
        try {
          localStorage.setItem('itachi_vip_meta_v1', JSON.stringify(nextMeta));
        } catch {
          // ignore
        }
        await updateProfilePatch({
          coins: profile.coins + addCoins,
          diamonds: profile.diamonds + addDiamonds,
          vipTier: nextVipTier,
          avatarFrame: nextVipFrame,
          vipExpiresAt: nextVipExpiresAt || undefined,
        });
        sound.success();
        showToast('Approved Top-Up credited to your account!');
      }
    } catch {
      // ignore transient network errors
    }
  }, [profile.uid, profile.coins, profile.diamonds, profile.vipTier, profile.avatarFrame, vipMeta, showToast]);

  const handleSubmitTopupOrder = async (payload: {
    packId: string;
    paymentMethod: 'UPI' | 'Google Pay' | 'PhonePe' | 'Paytm';
    utrRef: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/topup/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: profile.uid,
          userName: profile.displayName,
          ...payload,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not submit order.' };
      }
      if (data.order) {
        setTopupOrders((prev) => [data.order as TopupOrder, ...prev]);
        if ((data.order as TopupOrder).kind === 'tenth_special') {
          const mKey = new Date().toISOString().slice(0, 7);
          setTenthClaimedMonth(mKey);
          try {
            localStorage.setItem('itachi_tenth_topup_month', mKey);
          } catch {
            // ignore
          }
        }
      }
      sound.success();
      showToast('Top-Up order sent to SAANU Official for verification!');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while submitting top-up order.' };
    }
  };

  const handleClaimVipDailyGold = async () => {
    const plan = VIP_PLANS.find((p) => p.tier === profile.vipTier);
    if (!plan) {
      showToast('Activate VIP 1 / 2 / 3 first to claim daily VIP Gold.');
      return;
    }
    const expMs = vipMeta.expiresAt ? new Date(vipMeta.expiresAt).getTime() : 0;
    if (expMs && expMs <= Date.now()) {
      showToast('Your VIP plan has expired. Renew to keep claiming daily VIP Gold.');
      return;
    }
    const today = getTodayKey();
    if (vipMeta.lastDailyClaim === today) {
      showToast(`Today's ${plan.title} Gold (+${plan.dailyGoldClaim}) already claimed!`);
      return;
    }
    const nextMeta = { ...vipMeta, lastDailyClaim: today };
    setVipMeta(nextMeta);
    try {
      localStorage.setItem('itachi_vip_meta_v1', JSON.stringify(nextMeta));
    } catch {
      // ignore
    }
    sound.coin();
    await updateProfilePatch({
      coins: profile.coins + plan.dailyGoldClaim,
      vipLastDailyClaim: today,
    });
    await logTransaction(
      'vip',
      'coins',
      plan.dailyGoldClaim,
      `${plan.title} daily claim (${plan.monthlyGoldTotal.toLocaleString()}/month)`
    );
    showToast(`Claimed +${plan.dailyGoldClaim} Gold from ${plan.title}!`);
  };

  const handleShiftGuard = async (target: PresenceUser, existingGuardId?: string): Promise<boolean> => {
    if (profile.coins < GUARD_SHIFT_COST) {
      sound.error();
      showToast(`Need ${GUARD_SHIFT_COST.toLocaleString()} Gold to ${existingGuardId ? 'shift' : 'activate'} Guard.`);
      return false;
    }
    const now = new Date();
    const expires = new Date(now.getTime() + GUARD_DURATION_DAYS * 24 * 60 * 60 * 1000);
    let nextGuards: GuardEntry[];
    if (existingGuardId) {
      nextGuards = guards.map((g) =>
        g.id === existingGuardId
          ? {
              ...g,
              targetUid: target.uid,
              targetName: target.displayName,
              targetEmoji: target.avatarEmoji,
              targetColor: target.avatarColor,
              targetPhotoUrl: target.avatarPhotoUrl,
              activatedAt: now.toISOString(),
              expiresAt: expires.toISOString(),
              shiftCount: (g.shiftCount || 0) + 1,
            }
          : g
      );
    } else {
      const entry: GuardEntry = {
        id: `grd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        targetUid: target.uid,
        targetName: target.displayName,
        targetEmoji: target.avatarEmoji,
        targetColor: target.avatarColor,
        targetPhotoUrl: target.avatarPhotoUrl,
        costGold: GUARD_SHIFT_COST,
        activatedAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        shiftCount: 0,
      };
      nextGuards = [entry, ...guards];
    }
    setGuards(nextGuards);
    try {
      localStorage.setItem('itachi_guard_list_v1', JSON.stringify(nextGuards));
    } catch {
      // ignore
    }
    sound.success();
    await updateProfilePatch({ coins: profile.coins - GUARD_SHIFT_COST });
    await logTransaction(
      'guard',
      'coins',
      -GUARD_SHIFT_COST,
      `${existingGuardId ? 'Shifted' : 'Activated'} Guard for ${target.displayName}`
    );
    fetch('/api/guards/protect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guardianUid: profile.uid,
        guardianName: profile.displayName,
        guardianEmoji: profile.avatarEmoji,
        guardianColor: profile.avatarColor,
        guardianPhotoUrl: profile.avatarPhotoUrl,
        targetUid: target.uid,
        targetName: target.displayName,
        targetEmoji: target.avatarEmoji,
        targetColor: target.avatarColor,
        targetPhotoUrl: target.avatarPhotoUrl,
        existingGuardId,
      }),
    }).catch(() => {});
    showToast(`${existingGuardId ? 'Guard shifted to' : 'Now guarding'} ${target.displayName} (-3,000 Gold)!`);
    return true;
  };

  const handleActivateCpTier = async (tierId: CpTierId, peerName: string): Promise<boolean> => {
    const plan = CP_RATE_PLANS.find((p) => p.id === tierId);
    if (!plan) return false;
    if (profile.coins < plan.costGold) {
      sound.error();
      showToast(`Need ${plan.costGold.toLocaleString()} Gold for ${plan.title}. Top up in Wallet!`);
      return false;
    }
    sound.gift();
    await updateProfilePatch({ coins: profile.coins - plan.costGold });
    await logTransaction('cp', 'coins', -plan.costGold, `${plan.title} with ${peerName}`);
    showToast(`${plan.title} activated with ${peerName} (-${plan.costGold.toLocaleString()} Gold)!`);
    return true;
  };

  const handleBuyFrame = async (frame: AvatarFrame, cost: number) => {
    if (cost > 0 && profile.coins < cost) {
      showToast('Not enough coins for this frame.');
      return;
    }
    sound.coin();
    await updateProfilePatch({
      coins: profile.coins - cost,
      avatarFrame: frame,
    });
    if (cost > 0) await logTransaction('topup', 'coins', -cost, `Unlocked ${frame} frame`);
    showToast('Avatar frame updated!');
  };

  // Combine real connected WebSocket presence + registered Firestore directory (zero fake bots!)
  const combinedPlayers = useMemo<PresenceUser[]>(() => {
    const map = new Map<string, PresenceUser>();
    directoryUsers.forEach((u) => map.set(u.uid, { ...u, online: false }));
    realtime.presence.forEach((u) => map.set(u.uid, { ...u, online: true }));
    map.set(profile.uid, {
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
      currentRoomId: realtime.activeRoom?.id || null,
      online: true,
    });
    return Array.from(map.values());
  }, [directoryUsers, realtime.presence, realtime.activeRoom?.id, profile]);

  const userRank = useMemo(() => {
    const sorted = [...combinedPlayers].sort((a, b) => b.rankingScore - a.rankingScore);
    const idx = sorted.findIndex((p) => p.uid === profile.uid);
    return idx >= 0 ? idx + 1 : 1;
  }, [combinedPlayers, profile.uid]);

  const friendUsers = useMemo<PresenceUser[]>(() => {
    const ids = new Set(friendships.filter((f) => f.status === 'accepted').map((f) => f.peerId));
    return combinedPlayers.filter((p) => ids.has(p.uid));
  }, [friendships, combinedPlayers]);

  const blockedIds = useMemo(() => blockedUsers.map((b) => b.blockedId), [blockedUsers]);

  const pendingFriendRequestsCount = friendships.filter(
    (f) => f.status === 'pending' && f.requesterId !== profile.uid
  ).length;

  const NAV_ITEMS: { id: TabId; label: string; icon: typeof Gamepad2 }[] = [
    { id: 'games', label: 'ITACHI', icon: Gamepad2 },
    { id: 'voice', label: 'Voice Room', icon: Radio },
    { id: 'chats', label: 'Chats', icon: MessageCircle },
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'me', label: 'Me', icon: UserIcon },
  ];

  const handleLaunchGame = (id: GameId) => {
    sound.tap();
    setRecentlyPlayed((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_GAMES_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    if (id === 'whos-the-spy') {
      setSpyHubOpen(true);
      return;
    }
    setActiveGameId(id);
  };

  const handleOpenChatWith = (peer: PresenceUser) => {
    setActivePeer(peer);
    setTab('chats');
  };

  if (!authReady) {
    return <AppSplashScreen ready={false} />;
  }

  if (!firebaseUser && !localSessionActive) {
    return <AuthGateScreen onLocalAuthenticated={applyLocalAuthPayload} />;
  }

  return (
    <div className="min-h-screen bg-white lg:bg-slate-50/60 flex flex-col">
      <AppSplashScreen ready={authReady} />
      {/* Clean 3-Zone Top Navigation Bar (hidden on mobile Games tab so screenshot-style profile/coin row leads) */}
      <header
        className={`${
          realtime.activeRoom && !roomMinimized
            ? 'hidden'
            : tab === 'games' || tab === 'me' || tab === 'voice' || tab === 'chats'
            ? 'hidden md:block'
            : 'block'
        } sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-100 shrink-0`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setTab('games')}
            className="font-display font-extrabold text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            ITACHI <span className="text-sky-500">WORLD</span>
          </button>

          <nav className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sound.tap();
                  if (id === 'me') setMeSection('hub');
                  if (id === 'voice' && realtime.activeRoom) setRoomMinimized(false);
                  setTab(id);
                }}
                className={`text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  tab === id
                    ? 'text-sky-600 border-sky-500'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="pill" />
            <button
              type="button"
              onClick={() => {
                setMeSection('wallet');
                setTab('me');
              }}
              className="h-9 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5 text-amber-500" />
              {profile.coins.toLocaleString()}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 w-full max-w-7xl mx-auto ${tab === 'games' ? 'px-0 sm:px-6 pt-0 md:pt-5' : 'px-4 sm:px-6 pt-4'} pb-20 md:pb-8`}>
        {tab === 'games' && (
          <GamesHomeView
            profile={profile}
            isSignedIn={Boolean(firebaseUser)}
            onSignIn={handleSignIn}
            tasks={tasks}
            onClaimTask={handleClaimTask}
            onClaimDailyLogin={handleClaimDailyLogin}
            dailyClaimedToday={dailyClaimedToday}
            friends={friendUsers}
            rooms={realtime.rooms}
            userRank={userRank}
            recentlyPlayed={recentlyPlayed}
            onLaunchGame={handleLaunchGame}
            onOpenGameRoom={() => {
              sound.tap();
              setTab('voice');
            }}
            onJoinRoom={handleJoinRoom}
            onOpenLeaderboard={() => {
              setDiscoverSubTab('leaderboard');
              setTab('discover');
            }}
            onOpenWallet={() => {
              setMeSection('wallet');
              setTab('me');
            }}
            onOpenVip={() => {
              setMeSection('vip');
              setTab('me');
            }}
            onOpenFriends={() => {
              setDiscoverSubTab('friends');
              setTab('discover');
            }}
            onOpenProfile={() => {
              setMeSection('hub');
              setTab('me');
            }}
            onSelectUser={setProfileModalUser}
          />
        )}

        {tab === 'voice' && (
          <VoiceRoomView
            profile={profile}
            rooms={realtime.rooms}
            activeRoom={realtime.activeRoom}
            minimized={roomMinimized}
            onMinimize={() => {
              setRoomMinimized(true);
              setTab('games');
            }}
            tasks={tasks}
            freeBoxClaimedToday={freeBoxClaimedToday}
            freeGoldEarnedToday={freeGoldEarnedToday}
            onClaimFreeBox={handleClaimFreeBox}
            onClaimTask={handleClaimTask}
            roomMessages={realtime.roomMessages}
            floatingReactions={realtime.floatingReactions}
            seatStickers={realtime.seatStickers}
            giftFx={realtime.giftFx}
            micActive={realtime.micActive}
            micLevel={realtime.micLevel}
            micError={realtime.micError}
            onJoinRoom={handleJoinRoom}
            onLeaveRoom={handleLeaveRoom}
            onCreateRoom={handleCreateRoom}
            onTakeSeat={realtime.takeSeat}
            onLeaveSeat={realtime.leaveSeat}
            onToggleMic={realtime.toggleMicrophone}
            onSendMessage={(text, type = 'text', imageUrl) => {
              realtime.sendRoomMessage(text, type, imageUrl);
              bumpTaskProgress('send-chat', 1);
            }}
            onSendReaction={realtime.sendReaction}
            onOpenGiftPicker={(recipientName) =>
              setGiftTarget({ kind: 'room', name: recipientName })
            }
            onLaunchGame={handleLaunchGame}
            onOpenVip={() => {
              setRoomMinimized(true);
              setMeSection('vip');
              setTab('me');
            }}
            onOpenAdvancedRoom={() => setAdvancedRoomOpen(true)}
            onToast={showToast}
            onModerate={realtime.moderateRoom}
            onPlaceAuctionBid={realtime.placeAuctionBid}
            roomSpeakerOn={roomSpeakerOn}
            onSetRoomSpeakerOn={setRoomSpeakerOn}
            musicProgress={musicProgress}
            localAudioMap={localAudioMapRef.current}
            onControlMusic={realtime.controlRoomMusic}
            presence={realtime.presence}
            onToggleFollowRoom={realtime.toggleFollowRoom}
            onJoinRoomMembership={realtime.joinRoomMembership}
            onUpdateRoomSettings={realtime.updateRoomSettings}
            onSendRedPacket={realtime.sendRedPacket}
            onGrabRedPacket={realtime.grabRedPacket}
            onControlPk={realtime.controlPk}
            onDeductCoins={(amount, note) => {
              if (profile.coins < amount) {
                showToast(`Need ${amount.toLocaleString()} coins.`);
                return false;
              }
              updateProfilePatch({ coins: profile.coins - amount }).catch(() => {});
              logTransaction('gift_sent', 'coins', -amount, note).catch(() => {});
              return true;
            }}
            onAddCoins={(amount, note) => {
              updateProfilePatch({ coins: profile.coins + amount }).catch(() => {});
              logTransaction('game', 'coins', amount, note).catch(() => {});
            }}
            equippedRingEmoji={equippedRingEmoji}
            onOpenShop={() => setShopModalMode('shop')}
            onOpenInventory={() => setShopModalMode('inventory')}
            friends={friendUsers}
            onSendVoiceInvite={(peer, room) => {
              realtime.sendDirectMessage(
                peer.uid,
                "I'm having fun in Voice Room, join me.",
                'invite_voice',
                undefined,
                {
                  roomId: room.id,
                  roomTitle: room.title,
                  meta: `${room.category.toUpperCase()} · ${room.listenerCount} online`,
                  thumb: room.coverUrl,
                }
              );
              showToast(`Invite sent to ${peer.displayName}!`);
            }}
            onReportRoom={(room) =>
              setSafetyTarget({ id: room.id, name: room.title, type: 'room' })
            }
            onReportSeatUser={(seat: RoomSeat) =>
              setSafetyTarget({ id: seat.userId, name: seat.displayName, type: 'user' })
            }
            onOpenSeatProfile={(seat: RoomSeat) => {
              const found = combinedPlayers.find((p) => p.uid === seat.userId);
              if (found) {
                setProfileModalUser(found);
                return;
              }
              setProfileModalUser({
                uid: seat.userId,
                displayName: seat.displayName,
                handle: seat.displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'player',
                avatarEmoji: seat.avatarEmoji,
                avatarColor: seat.avatarColor,
                avatarPhotoUrl: seat.avatarPhotoUrl,
                avatarFrame: seat.avatarFrame || 'none',
                vipTier: seat.vipTier || 'none',
                level: seat.role === 'owner' ? 12 : 4,
                country: 'India',
                bio: 'Voice room member',
                rankingScore: 0,
                wins: 0,
                currentRoomId: realtime.activeRoom?.id || null,
                online: true,
              });
            }}
            onBanSeatUser={(seat: RoomSeat) => {
              realtime.banUserFromRoom(seat.userId, 'Banned by room owner for abuse / safety violation');
              showToast(`${seat.displayName} removed and suspended.`);
            }}
          />
        )}

        {tab === 'chats' && (
          <ChatsView
            myUid={profile.uid}
            threads={threads}
            presence={combinedPlayers.filter((p) => !blockedIds.includes(p.uid))}
            activePeer={activePeer}
            activeVoiceRoom={realtime.activeRoom}
            voiceRooms={realtime.rooms}
            activeSpyRoom={realtime.spyRoom}
            onSelectPeer={setActivePeer}
            dmMessagesByThread={realtime.dmMessagesByThread}
            onSendMessage={(peer, text, msgType = 'text') => {
              realtime.sendDirectMessage(peer.uid, text, msgType);
              bumpTaskProgress('send-chat', 1);
            }}
            onSendInvite={(peer, kind, invite) => {
              realtime.sendDirectMessage(
                peer.uid,
                kind === 'invite_spy'
                  ? "I'm playing Who's the Spy, come and play with me."
                  : "I'm having fun in Voice Room, join me.",
                kind,
                undefined,
                invite
              );
              showToast(`Invite sent to ${peer.displayName}!`);
            }}
            onOpenGiftPicker={(peer) =>
              setGiftTarget({ kind: 'dm', name: peer.displayName, peer })
            }
            onReportPeer={(peer) =>
              setSafetyTarget({ id: peer.uid, name: peer.displayName, type: 'user' })
            }
            onLoadHistory={realtime.loadThreadHistory}
            onOpenDiscover={() => {
              setDiscoverSubTab('people');
              setTab('discover');
            }}
            onJoinRoom={handleJoinRoom}
            onJoinSpyRoom={handleJoinSpyRoom}
            myProfile={profile}
            isOfficialAdmin={firebaseUser?.email?.toLowerCase() === 'rehankhan788646@gmail.com'}
            onAddFriend={handleAddFriend}
            onCreateGroupRoom={async (title, category) => {
              await handleCreateRoom({
                title,
                category,
                mode: 'normal',
                roomTier: 'normal',
                announcement: `Welcome to ${title}!`,
                maxSeats: 10,
              });
            }}
            onToast={showToast}
            onOpenUserProfile={setProfileModalUser}
            onOpenSpyLobby={() => setSpyHubOpen(true)}
          />
        )}

        {tab === 'discover' && (
          <DiscoverView
            key={discoverSubTab}
            myUid={profile.uid}
            myProfile={profile}
            initialSubTab={discoverSubTab}
            players={combinedPlayers}
            friends={friendships}
            followingIds={followingIds}
            blockedIds={blockedIds}
            onSelectUser={setProfileModalUser}
            onAddFriend={handleAddFriend}
            onAcceptFriend={handleAcceptFriend}
            onToggleFollow={handleToggleFollow}
            onMessageUser={handleOpenChatWith}
            onOpenIntimateSpace={() => setIntimateSpaceOpen(true)}
            onOpenVoiceRooms={() => setTab('voice')}
            onToast={showToast}
          />
        )}

        {tab === 'me' && (
          <MeView
            key={meSection}
            profile={profile}
            settings={settings}
            transactions={transactions}
            blockedUsers={blockedUsers}
            isSignedIn={Boolean(firebaseUser || localSessionActive)}
            dailyClaimedToday={dailyClaimedToday}
            initialSection={meSection}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onUpdateProfile={updateProfilePatch}
            onUpdateSettings={handleUpdateSettings}
            onClaimDailyLogin={handleClaimDailyLogin}
            onClaimVipDailyGold={handleClaimVipDailyGold}
            vipMeta={vipMeta}
            topupOrders={topupOrders}
            tenthClaimedMonth={tenthClaimedMonth}
            guards={guards}
            freeGoldEarnedToday={freeGoldEarnedToday}
            onSubmitTopupOrder={handleSubmitTopupOrder}
            onSyncTopupOrders={handleSyncTopupOrders}
            onBuyFrame={handleBuyFrame}
            onUnblock={(blockedId) => {
              const b = blockedUsers.find((x) => x.blockedId === blockedId);
              if (b) handleBlockToggle(b.blockedId, b.blockedName);
            }}
            onOpenCharmLevels={() => setCharmModalOpen(true)}
            onOpenGuardRanking={() => setGuardModalOpen(true)}
            onOpenAdvancedRoom={() => setAdvancedRoomOpen(true)}
            onOpenIntimateSpace={() => setIntimateSpaceOpen(true)}
            onCopyInvite={handleCopyInvite}
            players={combinedPlayers}
            onOpenUserProfile={setProfileModalUser}
            onMessageUser={handleOpenChatWith}
            isOfficialAdmin={firebaseUser?.email?.toLowerCase() === 'rehankhan788646@gmail.com'}
            onOpenOfficialAccount={() => setOfficialPanelOpen(true)}
            onOpenShop={() => setShopModalMode('shop')}
            onOpenInventory={() => setShopModalMode('inventory')}
            inventoryCount={inventory.reduce((sum, e) => sum + e.qty, 0)}
          />
        )}
      </main>

      {/* Floating Minimized Voice Room Pill (persists across tabs) */}
      {realtime.activeRoom && roomMinimized && (
        <div className="fixed right-3 bottom-20 md:bottom-6 z-40 flex items-center gap-2 pl-1.5 pr-1.5 py-1.5 rounded-full bg-white shadow-[0_8px_28px_-6px_rgba(15,23,42,0.28)] border border-slate-100 animate-soft-pop max-w-[230px]">
          <button
            type="button"
            onClick={() => {
              sound.tap();
              setRoomMinimized(false);
              setTab('voice');
            }}
            className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer"
          >
            <span
              className={`w-9 h-9 rounded-full bg-gradient-to-br ${realtime.activeRoom.themeColor} text-white flex items-center justify-center shrink-0 text-sm ring-2 ring-cyan-200 overflow-hidden`}
            >
              {realtime.activeRoom.coverUrl ? (
                <img src={realtime.activeRoom.coverUrl} alt={realtime.activeRoom.title} className="w-full h-full object-cover" />
              ) : (
                realtime.activeRoom.category === 'music' ? '🎧' : '🎙️'
              )}
            </span>
            <span className="min-w-0 flex flex-col text-left">
              <span className="text-xs font-display font-bold text-slate-900 truncate">
                {realtime.activeRoom.title}
              </span>
              {realtime.activeRoom.music?.current && (
                <span className="text-[10px] font-medium text-cyan-600 truncate">
                  {realtime.activeRoom.music.isPlaying ? '♪ ' : '❚❚ '}
                  {realtime.activeRoom.music.current.title}
                </span>
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sound.tap();
              handleLeaveRoom();
            }}
            aria-label="Leave voice room"
            className="w-8 h-8 rounded-full bg-cyan-500 hover:bg-cyan-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Power className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Persistent Voice Room Audio Player (Hindi, Bollywood, English, Urdu, Marwadi) */}
      {realtime.activeRoom && (
        <RoomAudioEngine
          music={realtime.activeRoom.music}
          speakerOn={roomSpeakerOn}
          localAudioMap={localAudioMapRef.current}
          onProgress={setMusicProgress}
          onEnded={() => realtime.controlRoomMusic('next')}
        />
      )}

      {/* Mobile Bottom Navigation (5 Tabs: ITACHI, Voice Room, Chats, Discover, Me) */}
      {!(tab === 'voice' && realtime.activeRoom && !roomMinimized) && (
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-100 shadow-[0_-4px_16px_-8px_rgba(15,23,42,0.12)] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-15">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            const showDot = id === 'chats' && threads.length > 0 && !active;
            const showCount = id === 'discover' && pendingFriendRequestsCount > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sound.tap();
                  if (id === 'me') setMeSection('hub');
                  if (id === 'voice' && realtime.activeRoom) setRoomMinimized(false);
                  setTab(id);
                }}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active ? 'text-cyan-500' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon className={`w-6 h-6 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                  {showDot && (
                    <span className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                  {showCount && (
                    <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                      {pendingFriendRequestsCount}
                    </span>
                  )}
                </span>
                <span className={`text-[10px] tracking-tight whitespace-nowrap ${active ? 'font-bold text-slate-900' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      )}

      {/* Full-Screen Playable Game Arena */}
      {activeGameId && (
        <GameArena
          gameId={activeGameId}
          onClose={() => setActiveGameId(null)}
          onComplete={handleGameComplete}
        />
      )}

      {/* Full-Screen Who's the Spy Hub (Lobby, Search, Create, Arena, Voice Chat) */}
      <SpyGameHub
        open={spyHubOpen}
        onClose={() => setSpyHubOpen(false)}
        profile={profile}
        players={combinedPlayers}
        spyRoom={realtime.spyRoom}
        spyMessages={realtime.spyMessages}
        spyWord={realtime.spyWord}
        spyRole={realtime.spyRole}
        onCreateSpyRoom={handleCreateSpyRoom}
        onJoinSpyRoom={handleJoinSpyRoom}
        onLeaveSpyRoom={realtime.leaveSpyRoom}
        onToggleReady={realtime.toggleSpyReady}
        onTakeSeat={realtime.takeSpySeat}
        onToggleLock={realtime.toggleSpyLock}
        onToggleMic={realtime.toggleSpyMic}
        onSendChat={realtime.sendSpyChat}
        onKickPlayer={realtime.kickSpyPlayer}
        onStartRound={realtime.startSpyRound}
        onEndRound={realtime.endSpyRound}
        onSendDmSpyInvite={(peer, room) => {
          realtime.sendDirectMessage(
            peer.uid,
            "I'm playing Who's the Spy, come and play with me.",
            'invite_spy',
            undefined,
            {
              roomId: room.id,
              roomTitle: room.mode === 'wordless' ? 'Wordless Spy' : "Who's the Spy",
              meta: `ID: ${room.id}`,
            }
          );
        }}
        onContributeReward={async (coins, civ, spy) => {
          const granted = await awardFreeGoldCapped(coins, `Spy question: ${civ} / ${spy}`, 'task');
          showToast(
            granted > 0
              ? `Thanks! Earned +${granted} Gold (Free ${Math.min(MAX_DAILY_FREE_GOLD, freeGoldEarnedToday + granted)}/${MAX_DAILY_FREE_GOLD} today).`
              : `Thanks! Daily Free Gold limit (100/100) already reached.`
          );
        }}
        onToast={showToast}
      />

      {/* Gift Picker Sheet */}
      <GiftPickerSheet
        open={Boolean(giftTarget)}
        onClose={() => setGiftTarget(null)}
        coins={profile.coins}
        freeGifts={freeGifts}
        freeBoxClaimedToday={freeBoxClaimedToday}
        onClaimFreeBox={handleClaimFreeBox}
        recipientName={giftTarget?.name || 'Everyone'}
        recipientPhotoUrl={
          giftTarget?.peer?.avatarPhotoUrl ||
          realtime.activeRoom?.seats.find((s) => s.displayName === giftTarget?.name)?.avatarPhotoUrl
        }
        onSendGift={handleSendGift}
        onOpenWallet={() => {
          setGiftTarget(null);
          if (realtime.activeRoom) setRoomMinimized(true);
          setMeSection('wallet');
          setTab('me');
        }}
      />

      {/* Social Feature Modals (Charm Levels, Guard Ranking, Advanced Room) */}
      <CharmLevelsModal
        open={charmModalOpen}
        onClose={() => setCharmModalOpen(false)}
        profile={profile}
      />
      <GuardRankingModal
        open={guardModalOpen}
        onClose={() => setGuardModalOpen(false)}
        profile={profile}
        players={combinedPlayers}
        guards={guards}
        onShiftGuard={handleShiftGuard}
        onGoReceiveGift={() => {
          setGuardModalOpen(false);
          if (realtime.activeRoom) {
            setRoomMinimized(false);
            setGiftTarget({ kind: 'room', name: profile.displayName });
          } else {
            setTab('voice');
            showToast('Join a Voice Room to receive gifts & Charm!');
          }
        }}
      />
      <AdvancedRoomModal
        open={advancedRoomOpen}
        onClose={() => setAdvancedRoomOpen(false)}
        profile={profile}
        rooms={realtime.rooms}
        onJoinRoom={handleJoinRoom}
      />

      {/* User Profile Card Modal */}
      <UserProfileModal
        user={profileModalUser}
        onClose={() => setProfileModalUser(null)}
        isSelf={profileModalUser?.uid === profile.uid}
        isFriend={
          Boolean(profileModalUser) &&
          friendships.some((f) => f.peerId === profileModalUser!.uid && f.status === 'accepted')
        }
        isFollowing={
          Boolean(profileModalUser) && followingIds.includes(profileModalUser!.uid)
        }
        isBlocked={
          Boolean(profileModalUser) && blockedIds.includes(profileModalUser!.uid)
        }
        myUid={profile.uid}
        myName={profile.displayName}
        myEmoji={profile.avatarEmoji}
        myColor={profile.avatarColor}
        myPhotoUrl={profile.avatarPhotoUrl}
        myLevel={profile.level}
        myCoins={profile.coins}
        rooms={realtime.rooms}
        localGuards={guards}
        onProtectUser={handleShiftGuard}
        onAddFriend={handleAddFriend}
        onToggleFollow={handleToggleFollow}
        onToggleBlock={(u) => handleBlockToggle(u.uid, u.displayName)}
        onMessage={handleOpenChatWith}
        onGift={(u) => setGiftTarget({ kind: 'dm', name: u.displayName, peer: u })}
        onJoinRoom={(roomId) => handleJoinRoom(roomId)}
        onReport={(u) => setSafetyTarget({ id: u.uid, name: u.displayName, type: 'user' })}
      />

      {/* Safety / Block & Report Modal */}
      <SafetyModal
        open={Boolean(safetyTarget)}
        onClose={() => setSafetyTarget(null)}
        targetId={safetyTarget?.id || ''}
        targetName={safetyTarget?.name || ''}
        targetType={safetyTarget?.type || 'user'}
        isBlocked={Boolean(safetyTarget && blockedIds.includes(safetyTarget.id))}
        onSubmitReport={handleSubmitReport}
        onBlockUser={
          safetyTarget?.type === 'user'
            ? () => handleBlockToggle(safetyTarget.id, safetyTarget.name)
            : undefined
        }
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-18 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-lg whitespace-nowrap animate-soft-pop"
        >
          {toast}
        </div>
      )}
      {/* Server-enforced Account Suspension Overlay */}
      {realtime.bannedInfo && (
        <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-3xl">
              🛡️
            </div>
            <h2 className="font-display font-extrabold text-xl text-slate-900">
              Account Suspended
            </h2>
            <p className="text-sm text-slate-600">
              {realtime.bannedInfo.reason}
            </p>
            <p className="text-xs text-slate-400">
              Voice rooms, mic, and chat access have been disabled under ITACHI WORLD Child Safety &amp; Anti-Abuse rules.
            </p>
          </div>
        </div>
      )}

      {/* Intimate Space Relationship Modal */}
      <IntimateSpaceModal
        open={intimateSpaceOpen}
        onClose={() => setIntimateSpaceOpen(false)}
        profile={profile}
        candidates={combinedPlayers.filter((p) => !blockedIds.includes(p.uid))}
        onActivateCpTier={handleActivateCpTier}
        onOpenWallet={() => {
          setIntimateSpaceOpen(false);
          setMeSection('wallet');
          setTab('me');
        }}
        onMessagePeer={(u) => handleOpenChatWith(u)}
        onGiftPeer={(u) => setGiftTarget({ kind: 'dm', name: u.displayName, peer: u })}
        onToast={showToast}
      />

      {/* Direct Official Account / Control Panel Overlay */}
      {officialPanelOpen && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          <OfficialControlPanel
            myUid={profile.uid}
            myName={profile.displayName}
            isAdmin={firebaseUser?.email?.toLowerCase() === 'rehankhan788646@gmail.com'}
            onBack={() => setOfficialPanelOpen(false)}
            onToast={showToast}
            onJoinRoom={(roomId) => {
              setOfficialPanelOpen(false);
              handleJoinRoom(roomId);
            }}
          />
        </div>
      )}

      {/* WePlay-style Shop (Wedding Rings & Tokens) & My Inventory */}
      <ShopAndInventoryModal
        key={shopModalMode || 'closed'}
        open={shopModalMode !== null}
        initialMode={shopModalMode || 'shop'}
        onClose={() => setShopModalMode(null)}
        coins={profile.coins}
        diamonds={profile.diamonds}
        inventory={inventory}
        equippedRingId={equippedRingId}
        onBuyItem={handleBuyShopItem}
        onEquipRing={handleEquipRing}
        onOpenWallet={() => {
          setShopModalMode(null);
          setMeSection('wallet');
          setTab('me');
        }}
      />

      {/* Automatic One-Tap Phone App Install Banner */}
      <AutoInstallBanner />

      {/* Offline Banner */}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
