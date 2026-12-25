import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Bell,
  CheckCircle2,
  IndianRupee,
  Lock,
  MessageSquare,
  Radio,
  RefreshCw,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import saanuAvatar from '../assets/images/saanu_official_avatar_1797850270154.jpg';
import { TopupOrder, VoiceRoom } from '../types';

export const OFFICIAL_ACCOUNT_UID = 'official-saanu';
export const OFFICIAL_ACCOUNT_NAME = '🥷💠🌀SAANU🪽';
export const OFFICIAL_ACCOUNT_SUBTITLE = '[Voice Room]support check';
export const OFFICIAL_ACCOUNT_AVATAR = saanuAvatar;

interface OfficialAnnouncement {
  id: string;
  text: string;
  roomId?: string | null;
  createdAt: string;
}

interface OfficialTicket {
  id: string;
  userId: string;
  userName: string;
  text: string;
  reply?: string;
  repliedAt?: string;
  createdAt: string;
}

interface OfficialReport {
  id: string;
  reporterId: string;
  targetId: string;
  targetType: string;
  reason: string;
  details: string;
  autoBanned?: boolean;
  dismissed?: boolean;
  createdAt: string;
}

interface OfficialBan {
  uid: string;
  reason: string;
  bannedAt: string;
  bannedBy: string;
}

interface OfficialControlPanelProps {
  myUid: string;
  myName: string;
  isAdmin: boolean;
  onBack: () => void;
  onToast?: (msg: string) => void;
  onJoinRoom?: (roomId: string) => void;
}

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '14:15';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function OfficialControlPanel({
  myUid,
  myName,
  isAdmin,
  onBack,
  onToast,
  onJoinRoom,
}: OfficialControlPanelProps) {
  const [adminTab, setAdminTab] = useState<'control' | 'topups' | 'reports' | 'rooms' | 'inbox'>('control');
  const [announcements, setAnnouncements] = useState<OfficialAnnouncement[]>([]);
  const [tickets, setTickets] = useState<OfficialTicket[]>([]);
  const [reports, setReports] = useState<OfficialReport[]>([]);
  const [bans, setBans] = useState<OfficialBan[]>([]);
  const [rooms, setRooms] = useState<VoiceRoom[]>([]);
  const [topupOrders, setTopupOrders] = useState<TopupOrder[]>([]);
  const [loading, setLoading] = useState(false);

  const [msgText, setMsgText] = useState('');
  const [banUid, setBanUid] = useState('');
  const [banReason, setBanReason] = useState('Under 13 / Abusive Language violation');
  const [replyByTicket, setReplyByTicket] = useState<Record<string, string>>({});
  const [roomAlertById, setRoomAlertById] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const res = await fetch('/api/official/admin/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminUid: myUid }),
        });
        if (res.ok) {
          const data = await res.json();
          setAnnouncements(data.announcements || []);
          setTickets(data.tickets || []);
          setReports(data.reports || []);
          setBans(data.bans || []);
          setRooms(data.rooms || []);
          setTopupOrders(data.topupOrders || []);
          return;
        }
      }
      const pubRes = await fetch(`/api/official/public?uid=${encodeURIComponent(myUid)}`);
      if (pubRes.ok) {
        const data = await pubRes.json();
        setAnnouncements(data.announcements || []);
        setTickets(data.tickets || []);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [isAdmin, myUid]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runAdminAction = async (payload: Record<string, unknown>, successMsg: string) => {
    try {
      const res = await fetch('/api/official/admin/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminUid: myUid, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast?.(data.error || 'Action failed');
        return false;
      }
      onToast?.(successMsg);
      await loadData();
      return true;
    } catch {
      onToast?.('Network error while running official control action.');
      return false;
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = msgText.trim();
    if (!clean) return;
    if (isAdmin) {
      const ok = await runAdminAction(
        { action: 'broadcast', text: clean },
        'Official announcement sent to all voice rooms!'
      );
      if (ok) setMsgText('');
    } else {
      try {
        const res = await fetch('/api/official/ticket', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: myUid, userName: myName, text: clean }),
        });
        if (res.ok) {
          setMsgText('');
          onToast?.('Support message sent to Official SAANU.');
          await loadData();
        }
      } catch {
        onToast?.('Could not send message right now.');
      }
    }
  };

  const openReports = reports.filter((r) => !r.dismissed);

  return (
    <div className="flex flex-col h-full min-h-[72vh] bg-[#f7f8fc]">
      {/* Header matching Chats conversation header + Official badge */}
      <div className="bg-white px-3.5 py-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer lg:hidden shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="relative shrink-0">
            <img
              src={OFFICIAL_ACCOUNT_AVATAR}
              alt={OFFICIAL_ACCOUNT_NAME}
              className="w-11 h-11 rounded-full object-cover ring-2 ring-purple-400/80 shadow-sm"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[9px] ring-2 ring-white">
              ✓
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-display font-extrabold text-[15px] text-slate-900 truncate">
                {OFFICIAL_ACCOUNT_NAME}
              </h3>
              <span className="text-xs shrink-0" aria-hidden="true">🌸</span>
              <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[9px] font-black uppercase tracking-wide shrink-0">
                Official
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {isAdmin ? 'Admin Control Center · Active' : OFFICIAL_ACCOUNT_SUBTITLE}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadData}
          aria-label="Refresh official data"
          className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Admin Control Tabs */}
      {isAdmin && (
        <div className="bg-white border-b border-slate-100 px-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {([
            { id: 'control', label: 'Broadcast', icon: Bell },
            { id: 'topups', label: `Top-Up (${topupOrders.filter((o) => o.status === 'pending').length})`, icon: IndianRupee },
            { id: 'reports', label: `Reports (${openReports.length})`, icon: ShieldAlert },
            { id: 'rooms', label: `Rooms (${rooms.length})`, icon: Radio },
            { id: 'inbox', label: `Support (${tickets.length})`, icon: MessageSquare },
          ] as const).map((t) => {
            const Icon = t.icon;
            const active = adminTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAdminTab(t.id)}
                className={`px-3 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* Admin Top-Up Approval Queue */}
        {isAdmin && adminTab === 'topups' && (
          <div className="space-y-2.5">
            {topupOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center text-xs text-slate-500">
                No Top-Up orders submitted yet. Verified UPI requests appear here for approval.
              </div>
            ) : (
              topupOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-100 p-3.5 shadow-2xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-slate-900 truncate">
                        {order.label}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {order.userName} · UID: {order.userId}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        <strong>₹{order.priceInr}</strong> · {order.paymentMethod} · Ref:{' '}
                        <code className="bg-slate-100 px-1 py-0.5 rounded">{order.utrRef}</code>
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        order.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : order.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  {order.status === 'pending' && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction(
                            { action: 'approve_topup', orderId: order.id },
                            `Approved ${order.label} for ${order.userName}`
                          )
                        }
                        className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Credit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction(
                            { action: 'reject_topup', orderId: order.id },
                            `Rejected order ${order.id}`
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Regular User View OR Admin Broadcast Tab */}
        {(!isAdmin || adminTab === 'control') && (
          <>
            {isAdmin && (
              <div className="bg-white rounded-2xl border border-slate-100 p-3.5 shadow-2xs space-y-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-600" />
                  <h4 className="font-display font-bold text-sm text-slate-900">
                    Quick Account Suspend / Ban
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={banUid}
                    onChange={(e) => setBanUid(e.target.value)}
                    placeholder="Paste User UID to ban"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-300"
                  />
                  <input
                    type="text"
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Reason (Under 13 / Gali / Hack)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-300"
                  />
                </div>
                <button
                  type="button"
                  disabled={!banUid.trim()}
                  onClick={async () => {
                    const ok = await runAdminAction(
                      { action: 'ban', targetUid: banUid.trim(), reason: banReason.trim() },
                      `Suspended ${banUid.trim()}`
                    );
                    if (ok) setBanUid('');
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Ban User Now
                </button>
              </div>
            )}

            {/* Official Announcement / Support Message Feed */}
            <div className="space-y-2.5">
              {announcements.map((a) => (
                <div key={a.id} className="flex items-start gap-2.5">
                  <img
                    src={OFFICIAL_ACCOUNT_AVATAR}
                    alt={OFFICIAL_ACCOUNT_NAME}
                    className="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5"
                  />
                  <div className="bg-white rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-2xs border border-purple-100 max-w-[85%]">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[11px] font-bold text-purple-600">
                        {OFFICIAL_ACCOUNT_NAME}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {formatShortTime(a.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 leading-snug">{a.text}</p>
                  </div>
                </div>
              ))}

              {!isAdmin &&
                tickets.map((tk) => (
                  <div key={tk.id} className="space-y-2">
                    <div className="flex justify-end">
                      <div className="bg-gradient-to-r from-sky-500 to-cyan-500 text-white rounded-2xl rounded-tr-sm px-3.5 py-2 max-w-[82%] shadow-2xs">
                        <p className="text-sm">{tk.text}</p>
                        <p className="text-[10px] text-white/75 text-right mt-0.5 tabular-nums">
                          {formatShortTime(tk.createdAt)}
                        </p>
                      </div>
                    </div>
                    {tk.reply && (
                      <div className="flex items-start gap-2.5">
                        <img
                          src={OFFICIAL_ACCOUNT_AVATAR}
                          alt={OFFICIAL_ACCOUNT_NAME}
                          className="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5"
                        />
                        <div className="bg-white rounded-2xl rounded-tl-sm px-3.5 py-2.5 border border-purple-100 max-w-[82%]">
                          <p className="text-[11px] font-bold text-purple-600 mb-0.5">
                            Official Reply
                          </p>
                          <p className="text-sm text-slate-800">{tk.reply}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </>
        )}

        {/* Admin Reports & Bans Tab */}
        {isAdmin && adminTab === 'reports' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-100 p-3.5 space-y-2.5">
              <h4 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                Active Reports ({openReports.length})
              </h4>
              {openReports.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No open reports right now.</p>
              ) : (
                openReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-rose-600">{rep.reason}</p>
                        <p className="text-[11px] text-slate-600 break-all">
                          Target: <strong>{rep.targetId}</strong> · By: {rep.reporterId.slice(0, 12)}
                        </p>
                        {rep.details && (
                          <p className="text-[11px] text-slate-500 mt-1">{rep.details}</p>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                        {formatShortTime(rep.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction(
                            { action: 'ban', targetUid: rep.targetId, reason: rep.reason, reportId: rep.id },
                            `Banned ${rep.targetId}`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3 h-3" /> Ban User
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction(
                            { action: 'dismiss_report', reportId: rep.id },
                            'Report dismissed'
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-3.5 space-y-2.5">
              <h4 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Suspended Accounts ({bans.length})
              </h4>
              {bans.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No suspended users.</p>
              ) : (
                bans.map((b) => (
                  <div
                    key={b.uid}
                    className="rounded-xl border border-rose-100 bg-rose-50/40 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{b.uid}</p>
                      <p className="text-[11px] text-rose-600 truncate">{b.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAdminAction({ action: 'unban', targetUid: b.uid }, `Unbanned ${b.uid}`)
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Unban
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Admin Live Rooms Control Tab */}
        {isAdmin && adminTab === 'rooms' && (
          <div className="space-y-2.5">
            {rooms.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-100 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 truncate">{r.title}</p>
                    <p className="text-[11px] text-slate-500 inline-flex items-center gap-2 mt-0.5">
                      <Users className="w-3 h-3" /> {r.seats.length}/{r.maxSeats} seats ·{' '}
                      {r.isLocked ? 'Locked' : 'Open'}
                    </p>
                  </div>
                  {onJoinRoom && (
                    <button
                      type="button"
                      onClick={() => onJoinRoom(r.id)}
                      className="px-3 py-1 rounded-full bg-sky-50 text-sky-600 text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Enter
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      runAdminAction(
                        { action: r.isLocked ? 'unlock_room' : 'lock_room', roomId: r.id },
                        r.isLocked ? 'Room unlocked' : 'Room locked'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {r.isLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    {r.isLocked ? 'Unlock' : 'Lock'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runAdminAction(
                        { action: 'clear_seats', roomId: r.id },
                        'Cleared guest seats in room'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-[11px] font-semibold cursor-pointer"
                  >
                    Clear Guest Seats
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={roomAlertById[r.id] || ''}
                    onChange={(e) =>
                      setRoomAlertById((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    placeholder="Send official warning to this room..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-300"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const txt = (roomAlertById[r.id] || '').trim();
                      if (!txt) return;
                      const ok = await runAdminAction(
                        { action: 'room_alert', roomId: r.id, text: txt },
                        'Official notice posted to room'
                      );
                      if (ok) setRoomAlertById((prev) => ({ ...prev, [r.id]: '' }));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Send
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Admin Support Inbox Tab */}
        {isAdmin && adminTab === 'inbox' && (
          <div className="space-y-2.5">
            {tickets.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-400">
                No user support messages yet.
              </div>
            ) : (
              tickets.map((tk) => (
                <div key={tk.id} className="bg-white rounded-2xl border border-slate-100 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{tk.userName}</p>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {formatShortTime(tk.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{tk.text}</p>
                  {tk.reply ? (
                    <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>Replied: {tk.reply}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={replyByTicket[tk.id] || ''}
                        onChange={(e) =>
                          setReplyByTicket((prev) => ({ ...prev, [tk.id]: e.target.value }))
                        }
                        placeholder="Reply as Official SAANU..."
                        className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-300"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const rTxt = (replyByTicket[tk.id] || '').trim();
                          if (!rTxt) return;
                          const ok = await runAdminAction(
                            { action: 'reply_ticket', ticketId: tk.id, text: rTxt },
                            'Official reply sent!'
                          );
                          if (ok) setReplyByTicket((prev) => ({ ...prev, [tk.id]: '' }));
                        }}
                        className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Bottom Input Bar (Broadcast for Admin / Support Message for Users) */}
      <form
        onSubmit={handleSendBroadcast}
        className="bg-white border-t border-slate-100 p-3 flex items-center gap-2 shrink-0 pb-safe"
      >
        <input
          type="text"
          value={msgText}
          onChange={(e) => setMsgText(e.target.value.slice(0, 240))}
          placeholder={
            isAdmin
              ? 'Send official announcement to all voice rooms...'
              : '[Voice Room] Message official support...'
          }
          className="flex-1 rounded-full bg-slate-100 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-300"
        />
        <button
          type="submit"
          disabled={!msgText.trim()}
          className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0 shadow-sm"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
