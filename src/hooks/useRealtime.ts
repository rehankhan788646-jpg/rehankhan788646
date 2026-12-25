import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatMessage, GiftItem, PresenceUser, RoomSong, SpyMessage, SpyRoom, UserProfile, VoiceRoom } from '../types';
import { makePairId } from '../lib/firebase';

export interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  leftPct: number;
}

export interface IncomingGiftFx {
  id: string;
  senderName: string;
  giftEmoji: string;
  giftName: string;
  recipientName: string;
  comboCount?: number;
  giftValue?: number;
}

export interface BannedInfo {
  reason: string;
  bannedAt: string;
}

export interface SeatStickerOverlay {
  stickerId: string;
  emoji: string;
  expiresAt: number;
}

interface UseRealtimeOptions {
  profile: UserProfile | null;
  userEmail?: string;
  safeChatFilter: boolean;
  onDirectMessage?: (peerUid: string, message: ChatMessage) => void;
  onRedPacketReward?: (amount: number, senderName: string) => void;
  onToast?: (msg: string) => void;
}

export function useRealtime({
  profile,
  userEmail = '',
  safeChatFilter,
  onDirectMessage,
  onRedPacketReward,
  onToast,
}: UseRealtimeOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<number | null>(null);
  const onDmRef = useRef(onDirectMessage);
  const onRpRewardRef = useRef(onRedPacketReward);
  const onToastRef = useRef(onToast);
  const profileRef = useRef(profile);
  const emailRef = useRef(userEmail);
  const safeChatRef = useRef(safeChatFilter);

  onDmRef.current = onDirectMessage;
  onRpRewardRef.current = onRedPacketReward;
  onToastRef.current = onToast;
  profileRef.current = profile;
  emailRef.current = userEmail;
  safeChatRef.current = safeChatFilter;

  const [connected, setConnected] = useState(false);
  const [rooms, setRooms] = useState<VoiceRoom[]>([]);
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [activeRoom, setActiveRoom] = useState<VoiceRoom | null>(null);
  const [roomMessages, setRoomMessages] = useState<ChatMessage[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [seatStickers, setSeatStickers] = useState<Record<string, SeatStickerOverlay>>({});
  const [giftFx, setGiftFx] = useState<IncomingGiftFx | null>(null);
  const giftComboRef = useRef<{ key: string; count: number; lastAt: number }>({ key: '', count: 0, lastAt: 0 });
  const [bannedInfo, setBannedInfo] = useState<BannedInfo | null>(null);
  const [dmMessagesByThread, setDmMessagesByThread] = useState<Record<string, ChatMessage[]>>({});
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState('');
  const [spyRoom, setSpyRoom] = useState<SpyRoom | null>(null);
  const [spyMessages, setSpyMessages] = useState<SpyMessage[]>([]);
  const [spyWord, setSpyWord] = useState('');
  const [spyRole, setSpyRole] = useState<'villager' | 'spy' | null>(null);

  const activeRoomRef = useRef<VoiceRoom | null>(null);
  activeRoomRef.current = activeRoom;
  const spyRoomRef = useRef<SpyRoom | null>(null);
  spyRoomRef.current = spyRoom;

  const localStreamRef = useRef<MediaStream | null>(null);
  const audioAnalyserRef = useRef<{ ctx: AudioContext; raf: number; speaking: boolean } | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const remoteAudioContainerRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  const sendRaw = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const stopMicrophone = useCallback(() => {
    if (audioAnalyserRef.current) {
      cancelAnimationFrame(audioAnalyserRef.current.raf);
      audioAnalyserRef.current.ctx.close().catch(() => {});
      audioAnalyserRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    remoteAudioContainerRef.current.forEach((el) => {
      el.pause();
      el.srcObject = null;
    });
    remoteAudioContainerRef.current.clear();
    setMicActive(false);
    setMicLevel(0);
    if (activeRoomRef.current) {
      sendRaw({
        type: 'room:mic',
        roomId: activeRoomRef.current.id,
        muted: true,
        speaking: false,
      });
    }
  }, [sendRaw]);

  const createPeerConnection = useCallback(
    (targetUid: string, roomId: string) => {
      const existing = peersRef.current.get(targetUid);
      if (existing) return existing;
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }
      pc.onicecandidate = (e) => {
        if (e.candidate) {
          sendRaw({
            type: 'rtc:ice',
            roomId,
            targetUid,
            payload: e.candidate,
          });
        }
      };
      pc.ontrack = (e) => {
        const [stream] = e.streams;
        if (!stream) return;
        let audio = remoteAudioContainerRef.current.get(targetUid);
        if (!audio) {
          audio = new Audio();
          audio.autoplay = true;
          remoteAudioContainerRef.current.set(targetUid, audio);
        }
        audio.srcObject = stream;
        audio.play().catch(() => {});
      };
      peersRef.current.set(targetUid, pc);
      return pc;
    },
    [sendRaw]
  );

  const toggleMicrophone = useCallback(async () => {
    setMicError('');
    if (micActive) {
      stopMicrophone();
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicError('Microphone is not supported on this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setMicActive(true);

      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      let lastSpeaking = false;
      let lastPush = 0;

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const normalized = Math.min(1, avg / 55);
        setMicLevel(normalized);

        const speakingNow = avg > 16;
        const now = Date.now();
        if (speakingNow !== lastSpeaking && now - lastPush > 220 && activeRoomRef.current) {
          lastSpeaking = speakingNow;
          lastPush = now;
          sendRaw({
            type: 'room:mic',
            roomId: activeRoomRef.current.id,
            muted: false,
            speaking: speakingNow,
          });
        }
        if (audioAnalyserRef.current) {
          audioAnalyserRef.current.speaking = speakingNow;
          audioAnalyserRef.current.raf = requestAnimationFrame(tick);
        }
      };
      audioAnalyserRef.current = { ctx, raf: requestAnimationFrame(tick), speaking: false };

      if (activeRoomRef.current) {
        sendRaw({
          type: 'room:mic',
          roomId: activeRoomRef.current.id,
          muted: false,
          speaking: false,
        });
        for (const seat of activeRoomRef.current.seats) {
          if (seat.userId !== profileRef.current?.uid) {
            const pc = createPeerConnection(seat.userId, activeRoomRef.current.id);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendRaw({
              type: 'rtc:offer',
              roomId: activeRoomRef.current.id,
              targetUid: seat.userId,
              payload: offer,
            });
          }
        }
      }
    } catch {
      setMicError('Allow microphone access to speak in this room.');
      setMicActive(false);
    }
  }, [micActive, stopMicrophone, sendRaw, createPeerConnection]);

  useEffect(() => {
    let closedByCleanup = false;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        const p = profileRef.current;
        if (p) {
          sendRaw({
            type: 'auth:hello',
            user: {
              uid: p.uid,
              displayName: p.displayName,
              handle: p.handle,
              avatarEmoji: p.avatarEmoji,
              avatarColor: p.avatarColor,
              avatarPhotoUrl: p.avatarPhotoUrl,
              avatarFrame: p.avatarFrame,
              vipTier: p.vipTier,
              level: p.level,
              country: p.country,
              bio: p.bio,
              rankingScore: p.rankingScore,
              wins: p.wins,
              safeChatFilter: safeChatRef.current,
              email: emailRef.current || undefined,
            },
          });
        }
      };

      ws.onmessage = async (event) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(event.data));
        } catch {
          return;
        }
        const type = String(data.type || '');

        if (type === 'init') {
          if (Array.isArray(data.rooms)) setRooms(data.rooms as VoiceRoom[]);
          if (Array.isArray(data.presence)) setPresence(data.presence as PresenceUser[]);
        } else if (type === 'rooms:list') {
          if (Array.isArray(data.rooms)) setRooms(data.rooms as VoiceRoom[]);
        } else if (type === 'presence:list') {
          if (Array.isArray(data.presence)) setPresence(data.presence as PresenceUser[]);
        } else if (type === 'room:joined') {
          setActiveRoom(data.room as VoiceRoom);
          setRoomMessages(Array.isArray(data.messages) ? (data.messages as ChatMessage[]) : []);
        } else if (type === 'room:state') {
          const updated = data.room as VoiceRoom;
          setActiveRoom((prev) => (prev && prev.id === updated.id ? updated : prev));
        } else if (type === 'room:message') {
          const msg = data.message as ChatMessage;
          setRoomMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev.slice(-119), msg];
          });
        } else if (type === 'room:reaction') {
          const rx: FloatingReaction = {
            id: String(data.id || Date.now()),
            emoji: String(data.emoji || '🎉'),
            senderName: String(data.senderName || ''),
            leftPct: 16 + Math.random() * 68,
          };
          const senderUid = String(data.senderUid || '');
          const stickerId = typeof data.stickerId === 'string' ? data.stickerId : '';
          if (senderUid && stickerId) {
            const expiresAt = Date.now() + 4200;
            setSeatStickers((prev) => ({
              ...prev,
              [senderUid]: { stickerId, emoji: rx.emoji, expiresAt },
            }));
            window.setTimeout(() => {
              setSeatStickers((prev) => {
                const cur = prev[senderUid];
                if (!cur || cur.expiresAt !== expiresAt) return prev;
                const next = { ...prev };
                delete next[senderUid];
                return next;
              });
            }, 4250);
          }
          setFloatingReactions((prev) => [...prev.slice(-12), rx]);
          window.setTimeout(() => {
            setFloatingReactions((prev) => prev.filter((item) => item.id !== rx.id));
          }, 2000);
        } else if (type === 'room:redpacket:reward') {
          const amount = Number(data.amount) || 0;
          const senderName = String(data.senderName || 'Host');
          if (amount > 0) onRpRewardRef.current?.(amount, senderName);
        } else if (type === 'room:gift-fx') {
          const gift = data.gift as ChatMessage;
          const comboKey = `${gift.senderName}::${gift.giftId || gift.giftEmoji}`;
          const now = Date.now();
          let comboCount = 1;
          if (giftComboRef.current.key === comboKey && now - giftComboRef.current.lastAt < 5000) {
            comboCount = giftComboRef.current.count + 1;
          }
          giftComboRef.current = { key: comboKey, count: comboCount, lastAt: now };
          const fx: IncomingGiftFx = {
            id: gift.id,
            senderName: gift.senderName,
            giftEmoji: gift.giftEmoji || '🎁',
            giftName: gift.text.replace(/^sent\s+/, ''),
            recipientName: gift.recipientName || 'Everyone',
            comboCount,
            giftValue: gift.giftValue,
          };
          setGiftFx(fx);
          window.setTimeout(() => {
            setGiftFx((cur) => (cur?.id === fx.id ? null : cur));
          }, 3400);
        } else if (type === 'user:banned') {
          stopMicrophone();
          setActiveRoom(null);
          setBannedInfo({
            reason: String(data.reason || 'Suspended for violating safety rules.'),
            bannedAt: String(data.bannedAt || new Date().toISOString()),
          });
        } else if (type === 'dm:message') {
          const msg = data.message as ChatMessage;
          const peerUid = String(data.toUid || '');
          const myUid = profileRef.current?.uid || '';
          const threadId = msg.threadId || makePairId(myUid, peerUid);
          setDmMessagesByThread((prev) => {
            const list = prev[threadId] || [];
            if (list.some((m) => m.id === msg.id)) return prev;
            return { ...prev, [threadId]: [...list.slice(-99), msg] };
          });
          onDmRef.current?.(peerUid, msg);
        } else if (type === 'room:peer-joined') {
          const peerUid = String(data.uid || '');
          const roomId = String(data.roomId || '');
          if (peerUid && roomId && localStreamRef.current) {
            try {
              const pc = createPeerConnection(peerUid, roomId);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              sendRaw({ type: 'rtc:offer', roomId, targetUid: peerUid, payload: offer });
            } catch {
              // Ignore signaling error
            }
          }
        } else if (type === 'room:peer-left') {
          const peerUid = String(data.uid || '');
          const pc = peersRef.current.get(peerUid);
          if (pc) {
            pc.close();
            peersRef.current.delete(peerUid);
          }
          const audio = remoteAudioContainerRef.current.get(peerUid);
          if (audio) {
            audio.pause();
            audio.srcObject = null;
            remoteAudioContainerRef.current.delete(peerUid);
          }
        } else if (type === 'rtc:offer') {
          const fromUid = String(data.fromUid || '');
          const roomId = String(data.roomId || '');
          const offer = data.payload as RTCSessionDescriptionInit;
          if (fromUid && offer) {
            try {
              const pc = createPeerConnection(fromUid, roomId);
              await pc.setRemoteDescription(new RTCSessionDescription(offer));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              sendRaw({ type: 'rtc:answer', roomId, targetUid: fromUid, payload: answer });
            } catch {
              // Ignore signaling error
            }
          }
        } else if (type === 'rtc:answer') {
          const fromUid = String(data.fromUid || '');
          const answer = data.payload as RTCSessionDescriptionInit;
          const pc = peersRef.current.get(fromUid);
          if (pc && answer) {
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(answer));
            } catch {
              // Ignore signaling error
            }
          }
        } else if (type === 'rtc:ice') {
          const fromUid = String(data.fromUid || '');
          const candidate = data.payload as RTCIceCandidateInit;
          const pc = peersRef.current.get(fromUid);
          if (pc && candidate) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch {
              // Ignore ice error
            }
          }
        } else if (type === 'spy:joined') {
          setSpyRoom(data.room as SpyRoom);
          setSpyMessages(Array.isArray(data.messages) ? (data.messages as SpyMessage[]) : []);
        } else if (type === 'spy:state') {
          const updated = data.room as SpyRoom;
          setSpyRoom((prev) => (prev && prev.id === updated.id ? updated : prev));
        } else if (type === 'spy:message') {
          const sm = data.message as SpyMessage;
          setSpyMessages((prev) => {
            if (prev.some((m) => m.id === sm.id)) return prev;
            return [...prev.slice(-99), sm];
          });
        } else if (type === 'spy:word') {
          setSpyWord(String(data.word || ''));
          setSpyRole(data.role === 'spy' ? 'spy' : data.role === 'villager' ? 'villager' : null);
        } else if (type === 'error' && data.message) {
          onToastRef.current?.(String(data.message));
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closedByCleanup) {
          reconnectRef.current = window.setTimeout(connect, 2200);
        }
      };
    };

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      stopMicrophone();
      wsRef.current?.close();
    };
  }, [createPeerConnection, sendRaw, stopMicrophone]);

  useEffect(() => {
    if (!connected || !profile) return;
    sendRaw({
      type: 'auth:hello',
      user: {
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
        safeChatFilter,
        email: userEmail || undefined,
      },
    });
  }, [connected, profile, userEmail, safeChatFilter, sendRaw]);

  const joinRoom = useCallback(
    (roomId: string, password?: string) => {
      sendRaw({ type: 'room:join', roomId, ...(password ? { password } : {}) });
    },
    [sendRaw]
  );

  const leaveRoom = useCallback(() => {
    stopMicrophone();
    sendRaw({ type: 'room:leave' });
    setActiveRoom(null);
    setRoomMessages([]);
  }, [sendRaw, stopMicrophone]);

  const takeSeat = useCallback(
    (seatIndex: number) => {
      if (!activeRoomRef.current) return;
      sendRaw({ type: 'room:seat:take', roomId: activeRoomRef.current.id, seatIndex });
    },
    [sendRaw]
  );

  const leaveSeat = useCallback(() => {
    if (!activeRoomRef.current) return;
    stopMicrophone();
    sendRaw({ type: 'room:seat:leave', roomId: activeRoomRef.current.id });
  }, [sendRaw, stopMicrophone]);

  const sendRoomMessage = useCallback(
    (text: string, msgType: 'text' | 'emoji' | 'image' = 'text', imageUrl?: string) => {
      if (!activeRoomRef.current) return;
      sendRaw({
        type: 'room:message',
        roomId: activeRoomRef.current.id,
        text,
        msgType,
        ...(imageUrl ? { imageUrl } : {}),
      });
    },
    [sendRaw]
  );

  const sendRoomGift = useCallback(
    (gift: GiftItem, recipientName = 'Everyone') => {
      if (!activeRoomRef.current) return;
      sendRaw({
        type: 'room:gift',
        roomId: activeRoomRef.current.id,
        giftId: gift.id,
        giftName: gift.name,
        giftEmoji: gift.emoji,
        giftValue: gift.cost,
        recipientName,
      });
    },
    [sendRaw]
  );

  const sendReaction = useCallback(
    (emoji: string, stickerId?: string) => {
      if (!activeRoomRef.current) return;
      sendRaw({
        type: 'room:reaction',
        roomId: activeRoomRef.current.id,
        emoji,
        ...(stickerId ? { stickerId } : {}),
      });
    },
    [sendRaw]
  );

  const updateRoomSettings = useCallback(
    (patch: Record<string, unknown>) => {
      if (!activeRoomRef.current) return;
      sendRaw({ type: 'room:settings', roomId: activeRoomRef.current.id, patch });
    },
    [sendRaw]
  );

  const sendRedPacket = useCallback(
    (amount: number, count: number, kind: 'normal' | 'code', message: string) => {
      if (!activeRoomRef.current) return;
      sendRaw({
        type: 'room:redpacket:send',
        roomId: activeRoomRef.current.id,
        amount,
        count,
        kind,
        message,
      });
    },
    [sendRaw]
  );

  const grabRedPacket = useCallback(
    (packetId: string) => {
      if (!activeRoomRef.current) return;
      sendRaw({ type: 'room:redpacket:grab', roomId: activeRoomRef.current.id, packetId });
    },
    [sendRaw]
  );

  const controlPk = useCallback(
    (
      action: 'start' | 'vote' | 'end',
      payload?: { mode?: '1v1' | 'multi' | 'clash'; rule?: 'gifts' | 'votes'; durationMin?: number; side?: 'A' | 'B' }
    ) => {
      if (!activeRoomRef.current) return;
      sendRaw({ type: 'room:pk', roomId: activeRoomRef.current.id, action, ...(payload || {}) });
    },
    [sendRaw]
  );

  const moderateRoom = useCallback(
    (
      action:
        | 'lock'
        | 'announcement'
        | 'promote'
        | 'demote'
        | 'mute'
        | 'kick'
        | 'lockSeat'
        | 'muteSeat'
        | 'inviteSeat'
        | 'mode'
        | 'category'
        | 'video'
        | 'auctionSubMode'
        | 'auctionRelationship'
        | 'auctionPrice',
      targetUid?: string,
      value?: unknown
    ) => {
      if (!activeRoomRef.current) return;
      sendRaw({
        type: 'room:moderate',
        roomId: activeRoomRef.current.id,
        action,
        targetUid,
        value,
      });
    },
    [sendRaw]
  );

  const banUserFromRoom = useCallback(
    (targetUid: string, reason = 'Abusive language / safety violation') => {
      if (!activeRoomRef.current) return;
      sendRaw({
        type: 'room:ban',
        roomId: activeRoomRef.current.id,
        targetUid,
        reason,
      });
    },
    [sendRaw]
  );

  const placeAuctionBid = useCallback(
    (amount: number) => {
      if (!activeRoomRef.current) return;
      sendRaw({ type: 'room:auction:bid', roomId: activeRoomRef.current.id, amount });
    },
    [sendRaw]
  );

  const controlRoomMusic = useCallback(
    (
      action: 'play' | 'toggle' | 'queue' | 'remove' | 'next' | 'prev' | 'clear' | 'volume',
      payload?: { song?: RoomSong; index?: number; volume?: number }
    ) => {
      if (!activeRoomRef.current) return;
      sendRaw({
        type: 'room:music',
        roomId: activeRoomRef.current.id,
        action,
        ...(payload?.song ? { song: payload.song } : {}),
        ...(typeof payload?.index === 'number' ? { index: payload.index } : {}),
        ...(typeof payload?.volume === 'number' ? { volume: payload.volume } : {}),
      });
    },
    [sendRaw]
  );

  const toggleFollowRoom = useCallback(() => {
    if (!activeRoomRef.current) return;
    sendRaw({ type: 'room:follow', roomId: activeRoomRef.current.id });
  }, [sendRaw]);

  const joinRoomMembership = useCallback(() => {
    if (!activeRoomRef.current) return;
    sendRaw({ type: 'room:member:join', roomId: activeRoomRef.current.id });
  }, [sendRaw]);

  const joinSpyRoom = useCallback(
    (roomId: string, password?: string) => {
      sendRaw({ type: 'spy:join', roomId, ...(password ? { password } : {}) });
    },
    [sendRaw]
  );

  const leaveSpyRoom = useCallback(() => {
    sendRaw({ type: 'spy:leave' });
    setSpyRoom(null);
    setSpyMessages([]);
    setSpyWord('');
    setSpyRole(null);
  }, [sendRaw]);

  const toggleSpyReady = useCallback(() => {
    if (!spyRoomRef.current) return;
    sendRaw({ type: 'spy:ready', roomId: spyRoomRef.current.id });
  }, [sendRaw]);

  const takeSpySeat = useCallback(
    (seatIndex: number) => {
      if (!spyRoomRef.current) return;
      sendRaw({ type: 'spy:seat', roomId: spyRoomRef.current.id, seatIndex });
    },
    [sendRaw]
  );

  const toggleSpyLock = useCallback(
    (isLocked: boolean) => {
      if (!spyRoomRef.current) return;
      sendRaw({ type: 'spy:lock', roomId: spyRoomRef.current.id, isLocked });
    },
    [sendRaw]
  );

  const toggleSpyMic = useCallback(
    (muted: boolean, speaking = false) => {
      if (!spyRoomRef.current) return;
      sendRaw({ type: 'spy:mic', roomId: spyRoomRef.current.id, muted, speaking });
    },
    [sendRaw]
  );

  const sendSpyChat = useCallback(
    (text: string, msgType: 'text' | 'emoji' = 'text') => {
      if (!spyRoomRef.current) return;
      sendRaw({ type: 'spy:chat', roomId: spyRoomRef.current.id, text, msgType });
    },
    [sendRaw]
  );

  const kickSpyPlayer = useCallback(
    (targetUid: string) => {
      if (!spyRoomRef.current) return;
      sendRaw({ type: 'spy:kick', roomId: spyRoomRef.current.id, targetUid });
    },
    [sendRaw]
  );

  const startSpyRound = useCallback(() => {
    if (!spyRoomRef.current) return;
    sendRaw({ type: 'spy:start', roomId: spyRoomRef.current.id });
  }, [sendRaw]);

  const endSpyRound = useCallback(() => {
    if (!spyRoomRef.current) return;
    sendRaw({ type: 'spy:end', roomId: spyRoomRef.current.id });
  }, [sendRaw]);

  const sendDirectMessage = useCallback(
    (
      toUid: string,
      text: string,
      msgType: 'text' | 'emoji' | 'gift' | 'invite_voice' | 'invite_spy' = 'text',
      gift?: GiftItem,
      invite?: { roomId: string; roomTitle: string; meta: string; thumb?: string }
    ) => {
      sendRaw({
        type: 'dm:send',
        toUid,
        text,
        msgType,
        giftId: gift?.id,
        giftName: gift?.name,
        giftEmoji: gift?.emoji,
        giftValue: gift?.cost,
        inviteRoomId: invite?.roomId,
        inviteRoomTitle: invite?.roomTitle,
        inviteMeta: invite?.meta,
        inviteThumb: invite?.thumb,
      });
    },
    [sendRaw]
  );

  const loadThreadHistory = useCallback(async (threadId: string) => {
    try {
      const res = await fetch(`/api/dm/${encodeURIComponent(threadId)}`);
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.messages)) {
        setDmMessagesByThread((prev) => ({
          ...prev,
          [threadId]: json.messages as ChatMessage[],
        }));
      }
    } catch {
      // Ignore network error
    }
  }, []);

  const refreshRooms = useCallback(async () => {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.rooms)) setRooms(json.rooms as VoiceRoom[]);
    } catch {
      // Ignore
    }
  }, []);

  return {
    connected,
    rooms,
    presence,
    activeRoom,
    roomMessages,
    floatingReactions,
    seatStickers,
    giftFx,
    bannedInfo,
    dmMessagesByThread,
    micActive,
    micLevel,
    micError,
    joinRoom,
    leaveRoom,
    takeSeat,
    leaveSeat,
    toggleMicrophone,
    sendRoomMessage,
    sendRoomGift,
    sendReaction,
    updateRoomSettings,
    sendRedPacket,
    grabRedPacket,
    controlPk,
    moderateRoom,
    banUserFromRoom,
    placeAuctionBid,
    controlRoomMusic,
    toggleFollowRoom,
    joinRoomMembership,
    sendDirectMessage,
    loadThreadHistory,
    refreshRooms,
    spyRoom,
    spyMessages,
    spyWord,
    spyRole,
    joinSpyRoom,
    leaveSpyRoom,
    toggleSpyReady,
    takeSpySeat,
    toggleSpyLock,
    toggleSpyMic,
    sendSpyChat,
    kickSpyPlayer,
    startSpyRound,
    endSpyRound,
  };
}
