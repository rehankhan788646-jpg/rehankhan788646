import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { GIFT_CATALOG, ExtendedGiftItem, GiftTag, calcGiftReturns } from '../lib/catalog';
import { GiftItem } from '../types';

interface GiftPickerSheetProps {
  open: boolean;
  onClose: () => void;
  coins: number;
  freeGifts?: Record<string, number>;
  freeBoxClaimedToday?: boolean;
  onClaimFreeBox?: () => void;
  recipientName: string;
  recipientPhotoUrl?: string;
  onSendGift: (gift: GiftItem, opts?: { useFree?: boolean; baseId?: string; qty?: number }) => void;
  onOpenWallet?: () => void;
}

const GIFT_TABS: Array<{ id: 'gift' | 'leaf' | 'package' | ExtendedGiftItem['tab']; label: string }> = [
  { id: 'gift', label: 'Big Gifts' },
  { id: 'leaf', label: 'Leaf' },
  { id: 'special', label: 'Special' },
  { id: 'member', label: 'Member' },
  { id: 'vip', label: 'VIP' },
  { id: 'package', label: 'Bag' },
];

const TAG_STYLES: Record<GiftTag, string> = {
  Leaf: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white',
  Lottery: 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white',
  Event: 'bg-gradient-to-r from-orange-500 to-rose-500 text-white',
  Gallery: 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white',
  Family: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
  Endorse: 'bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-900',
  HOT: 'bg-gradient-to-r from-rose-500 to-orange-500 text-white',
  NEW: 'bg-gradient-to-r from-pink-500 to-rose-500 text-white',
  All: 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white',
};

export function GiftPickerSheet({
  open,
  onClose,
  coins,
  freeGifts: _freeGifts = {},
  freeBoxClaimedToday: _freeBoxClaimedToday = false,
  onClaimFreeBox: _onClaimFreeBox,
  recipientName,
  recipientPhotoUrl,
  onSendGift,
  onOpenWallet,
}: GiftPickerSheetProps) {
  const [activeTab, setActiveTab] = useState<'leaf' | 'package' | ExtendedGiftItem['tab']>('gift');
  const [selected, setSelected] = useState<ExtendedGiftItem>(
    GIFT_CATALOG.find((g) => g.tab === 'gift' && g.cost === 150) ||
      GIFT_CATALOG.find((g) => g.cost >= 100) ||
      GIFT_CATALOG[0]
  );
  const [qty, setQty] = useState<1 | 5 | 10 | 99>(1);

  if (!open) return null;

  void _freeGifts;
  void _freeBoxClaimedToday;
  void _onClaimFreeBox;

  const visible =
    activeTab === 'package'
      ? GIFT_CATALOG.slice(0, 12)
      : GIFT_CATALOG.filter((g) => g.tab === activeTab);

  const effectiveQty = qty;
  const totalCost = selected.cost * effectiveQty;
  const { returnCharm } = calcGiftReturns(totalCost);
  const affordable = coins >= totalCost;

  const handleSend = () => {
    if (!affordable) return;
    onSendGift(
      {
        ...selected,
        name: effectiveQty > 1 ? `${selected.name} ×${effectiveQty}` : selected.name,
        cost: totalCost,
        diamondsAwarded: selected.diamondsAwarded * effectiveQty,
      },
      { useFree: false, baseId: selected.id, qty: effectiveQty }
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#1f212c] text-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden animate-soft-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Recipient Header + Close */}
        <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-pink-400/80 bg-white/10 shrink-0 flex items-center justify-center text-xs font-bold">
              {recipientPhotoUrl ? (
                <img src={recipientPhotoUrl} alt={recipientName} className="w-full h-full object-cover" />
              ) : (
                recipientName.slice(0, 1).toUpperCase()
              )}
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-white/95 truncate">
              To: {recipientName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gift drawer"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-4 border-b border-white/10 flex items-center gap-4 overflow-x-auto no-scrollbar">
          {GIFT_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                const list =
                  t.id === 'package'
                    ? GIFT_CATALOG.slice(0, 12)
                    : GIFT_CATALOG.filter((g) => g.tab === t.id);
                if (list[0]) setSelected(list[0]);
              }}
              className={`py-2.5 text-sm font-display font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1 ${
                activeTab === t.id
                  ? 'text-white border-pink-400'
                  : 'text-slate-400 border-transparent hover:text-white'
              }`}
            >
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Lucky Gold & Charm Preview Strip */}
        {(() => {
          const selRet = calcGiftReturns(selected.cost);
          return (
            <div className="px-4 py-2 text-[11px] text-slate-300 bg-white/[0.04] flex items-center justify-between gap-2">
              <span className="truncate">
                {selRet.eligibleForGold ? (
                  <>
                    Return{' '}
                    <strong className="text-emerald-300 tabular-nums">
                      +{selRet.luckyMinGold.toLocaleString()}–{selRet.luckyMaxGold.toLocaleString()}
                    </strong>{' '}
                    <span className="text-amber-300/90 tabular-nums">(jackpot +{selRet.jackpotGold.toLocaleString()})</span> ·{' '}
                  </>
                ) : (
                  <>Charm only (Gold return on &gt;99 gift) · </>
                )}
                <strong className="text-yellow-300 tabular-nums">+{returnCharm.toLocaleString()} Charm</strong>
              </span>
              <span className="text-cyan-300 font-bold tabular-nums shrink-0">
                Total: {totalCost.toLocaleString()}
              </span>
            </div>
          );
        })()}

        {/* 4-column Gift Cards */}
        <div className="p-3.5 grid grid-cols-4 gap-2 max-h-[300px] overflow-y-auto">
          {visible.map((gift) => {
            const isSel = selected.id === gift.id;
            const ret = calcGiftReturns(gift.cost);
            const isBig = gift.cost >= 100;
            return (
              <button
                key={gift.id}
                type="button"
                onClick={() => setSelected(gift)}
                className={`relative p-2 pt-4 rounded-2xl border text-center transition-all flex flex-col items-center gap-0.5 cursor-pointer ${
                  isSel
                    ? 'border-pink-400/90 bg-white/15 shadow-[0_0_16px_rgba(244,114,182,0.35)]'
                    : isBig
                      ? 'border-amber-400/25 bg-gradient-to-b from-amber-500/[0.08] to-white/[0.04] hover:bg-white/[0.10]'
                      : 'border-white/5 bg-white/[0.04] hover:bg-white/[0.08]'
                }`}
              >
                {gift.tag && (
                  <span
                    className={`absolute top-1 right-1 px-1.5 py-0.5 rounded-md text-[8px] font-bold leading-none ${TAG_STYLES[gift.tag]}`}
                  >
                    {gift.tag}
                  </span>
                )}
                <span className={`${isBig ? 'text-[34px]' : 'text-3xl'} leading-none`}>{gift.emoji}</span>
                <span className="text-[10px] font-semibold text-white truncate max-w-full mt-0.5">
                  {gift.name}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                  {gift.cost.toLocaleString()}
                </span>
                <span
                  className={`text-[8.5px] font-bold tabular-nums leading-none px-1.5 py-0.5 rounded-full mt-0.5 whitespace-nowrap ${
                    ret.eligibleForGold
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'text-slate-400'
                  }`}
                >
                  {ret.eligibleForGold
                    ? `+${ret.luckyMinGold.toLocaleString()}–${ret.luckyMaxGold.toLocaleString()}`
                    : 'Charm'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom Coin Balance + Qty + Coral/Emerald Send Button */}
        <div className="px-3.5 py-3 border-t border-white/10 bg-[#171923] flex items-center justify-between gap-2 pb-safe">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWallet?.();
            }}
            className="h-9 pl-2 pr-2.5 rounded-full bg-white/10 hover:bg-white/15 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span className="w-4 h-4 rounded-full bg-amber-400 inline-block" />
            <span className="font-display font-bold text-xs text-white tabular-nums">
              {coins.toLocaleString()}
            </span>
            <Plus className="w-3.5 h-3.5 text-amber-300" />
          </button>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center rounded-full bg-white/10 p-0.5">
              {([1, 5, 10, 99] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQty(n)}
                  className={`px-2 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                    qty === n ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!affordable}
              onClick={handleSend}
              className="h-9 px-4 rounded-full text-white font-display font-bold text-sm hover:brightness-110 disabled:opacity-40 cursor-pointer whitespace-nowrap bg-gradient-to-r from-[#ff7a8a] to-[#ff4d6d]"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
