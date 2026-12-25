import { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Coins, Gem, Plus, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  OwnedInventoryEntry,
  RELATIONSHIP_TOKENS,
  ShopItemDef,
  WEDDING_RINGS,
  getShopItemById,
} from '../lib/shopCatalog';

interface ShopAndInventoryModalProps {
  open: boolean;
  initialMode?: 'shop' | 'inventory';
  onClose: () => void;
  coins: number;
  diamonds: number;
  inventory: OwnedInventoryEntry[];
  equippedRingId: string;
  onBuyItem: (item: ShopItemDef) => void;
  onEquipRing: (ringId: string) => void;
  onOpenWallet?: () => void;
}

function RingOrTokenTile({
  item,
  ownedQty,
  isEquipped,
  onClick,
}: {
  item: ShopItemDef;
  ownedQty: number;
  isEquipped: boolean;
  onClick: () => void;
}) {
  const sourceLabel =
    item.source === 'activity'
      ? 'From Activity'
      : item.source === 'family'
        ? 'From Family'
        : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start text-left cursor-pointer group focus:outline-none"
    >
      <div
        className={`w-full aspect-square rounded-2xl ${item.tileBg} relative flex items-center justify-center overflow-hidden shadow-xs group-hover:scale-[1.03] transition-transform`}
      >
        <span className="text-[42px] leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.18)] select-none">
          {item.emoji}
        </span>
        {ownedQty > 0 && (
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/55 text-white text-[9px] font-bold leading-none tabular-nums">
            ×{ownedQty}
          </span>
        )}
        {isEquipped && (
          <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-bold inline-flex items-center gap-0.5 shadow-xs">
            <Check className="w-2.5 h-2.5" /> On
          </span>
        )}
      </div>

      <p className="mt-1.5 text-[12px] font-semibold text-slate-800 leading-tight line-clamp-2 min-h-[16px]">
        {item.name}
      </p>

      {sourceLabel ? (
        <span
          className={`mt-1 px-2 py-0.5 rounded border text-[10px] font-semibold leading-none ${
            item.source === 'family'
              ? 'border-emerald-400 text-emerald-600 bg-emerald-50/70'
              : 'border-sky-400 text-sky-600 bg-sky-50/70'
          }`}
        >
          {sourceLabel}
        </span>
      ) : (
        <span className="mt-1 inline-flex items-center gap-1 text-[12px] font-display font-extrabold text-amber-500 tabular-nums">
          <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 border border-amber-600/25 inline-flex items-center justify-center text-[8px] text-amber-950 font-black">
            ✦
          </span>
          {item.cost.toLocaleString()}
        </span>
      )}
    </button>
  );
}

export function ShopAndInventoryModal({
  open,
  initialMode = 'shop',
  onClose,
  coins,
  diamonds,
  inventory,
  equippedRingId,
  onBuyItem,
  onEquipRing,
  onOpenWallet,
}: ShopAndInventoryModalProps) {
  const [mode, setMode] = useState<'shop' | 'inventory'>(initialMode);
  const [showAllRings, setShowAllRings] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ShopItemDef | null>(null);

  const qtyMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const entry of inventory) {
      m.set(entry.itemId, (m.get(entry.itemId) || 0) + entry.qty);
    }
    return m;
  }, [inventory]);

  if (!open) return null;

  const visibleRings = showAllRings ? WEDDING_RINGS : WEDDING_RINGS.slice(0, 6);
  const ownedRings = inventory
    .map((e) => ({ entry: e, def: getShopItemById(e.itemId) }))
    .filter((x): x is { entry: OwnedInventoryEntry; def: ShopItemDef } => Boolean(x.def && x.def.category === 'ring'));
  const ownedTokens = inventory
    .map((e) => ({ entry: e, def: getShopItemById(e.itemId) }))
    .filter((x): x is { entry: OwnedInventoryEntry; def: ShopItemDef } => Boolean(x.def && x.def.category !== 'ring'));

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col">
      {/* Top Bar (matches Shop / Wedding Ring / My Inventory screenshots) */}
      <header className="h-14 px-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-white">
        <button
          type="button"
          onClick={() => {
            if (mode === 'inventory' && initialMode === 'shop') setMode('shop');
            else if (showAllRings) setShowAllRings(false);
            else onClose();
          }}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h2 className="font-display font-bold text-[17px] text-slate-900">
          {mode === 'inventory' ? 'My Inventory' : showAllRings ? 'Wedding Ring' : 'Shop'}
        </h2>

        <button
          type="button"
          onClick={() => setMode((m) => (m === 'inventory' ? 'shop' : 'inventory'))}
          aria-label={mode === 'inventory' ? 'Open Shop' : 'Open My Inventory'}
          className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            mode === 'inventory'
              ? 'bg-amber-100 text-amber-600'
              : 'hover:bg-amber-50 text-amber-500'
          }`}
        >
          <ShoppingBag className="w-5 h-5 fill-amber-400/25" />
        </button>
      </header>

      {mode === 'shop' ? (
        <div className="flex-1 overflow-y-auto bg-white pb-10">
          {/* Balance Row */}
          {!showAllRings && (
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium text-slate-600">Balance:</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-[13px] font-display font-bold text-slate-800 tabular-nums">
                  <Gem className="w-4 h-4 text-sky-400 fill-sky-200" />
                  {diamonds.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWallet?.();
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-display font-bold text-slate-900 cursor-pointer tabular-nums"
                >
                  <Coins className="w-4 h-4 text-amber-500" />
                  {coins.toLocaleString()}
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-white inline-flex items-center justify-center">
                    <Plus className="w-3 h-3 stroke-[3]" />
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Category Tab Bar */}
          {!showAllRings && (
            <div className="px-4 border-b border-slate-100 flex items-center gap-5 overflow-x-auto no-scrollbar">
              <span className="pb-2.5 text-[14px] font-display font-extrabold text-slate-900 border-b-[3px] border-cyan-400 whitespace-nowrap">
                Relationship
              </span>
              <button
                type="button"
                onClick={() => setMode('inventory')}
                className="pb-2.5 text-[14px] font-display font-semibold text-slate-400 hover:text-slate-700 whitespace-nowrap cursor-pointer"
              >
                My Inventory ({inventory.length})
              </button>
            </div>
          )}

          {/* Wedding Ring Section */}
          <section className="px-4 pt-5 space-y-4">
            {!showAllRings && (
              <div className="flex items-center justify-center gap-3">
                <span className="h-[1px] w-14 bg-gradient-to-r from-transparent to-purple-300" />
                <span className="font-display font-extrabold text-[15px] text-slate-900">
                  Wedding Ring
                </span>
                <span className="h-[1px] w-14 bg-gradient-to-l from-transparent to-purple-300" />
              </div>
            )}

            <div className="grid grid-cols-3 gap-x-3 gap-y-4">
              {visibleRings.map((ring) => (
                <RingOrTokenTile
                  key={ring.id}
                  item={ring}
                  ownedQty={qtyMap.get(ring.id) || 0}
                  isEquipped={equippedRingId === ring.id}
                  onClick={() => setSelectedItem(ring)}
                />
              ))}
            </div>

            {!showAllRings && (
              <button
                type="button"
                onClick={() => setShowAllRings(true)}
                className="mx-auto py-1.5 px-4 text-[13px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-0.5 cursor-pointer"
              >
                View more <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </section>

          {/* Token Section */}
          {!showAllRings && (
            <section className="px-4 pt-6 space-y-4">
              <div className="flex items-center justify-center gap-3">
                <span className="h-[1px] w-14 bg-gradient-to-r from-transparent to-emerald-400" />
                <span className="font-display font-extrabold text-[15px] text-slate-900">
                  Token
                </span>
                <span className="h-[1px] w-14 bg-gradient-to-l from-transparent to-emerald-400" />
              </div>

              <div className="grid grid-cols-3 gap-x-3 gap-y-4">
                {RELATIONSHIP_TOKENS.map((token) => (
                  <RingOrTokenTile
                    key={token.id}
                    item={token}
                    ownedQty={qtyMap.get(token.id) || 0}
                    isEquipped={false}
                    onClick={() => setSelectedItem(token)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* MY INVENTORY VIEW (matches Screenshot 5) */
        <div className="flex-1 overflow-y-auto bg-white p-4 space-y-6 pb-10">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-[16px] text-slate-900">
                Wedding Rings
              </h3>
              <button
                type="button"
                onClick={() => setMode('shop')}
                className="text-xs font-bold text-cyan-600 cursor-pointer"
              >
                + Get Rings
              </button>
            </div>
            {ownedRings.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-center space-y-1.5">
                <p className="text-2xl">💍</p>
                <p className="text-xs font-bold text-slate-700">No rings owned yet</p>
                <p className="text-[11px] text-slate-400">Buy a Wedding Ring in Shop to show next to your name in Voice Rooms.</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-x-3 gap-y-4">
                {ownedRings.map(({ entry, def }) => {
                  const active = equippedRingId === def.id;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => onEquipRing(active ? '' : def.id)}
                      className="flex flex-col items-start text-left cursor-pointer"
                    >
                      <div className={`w-full aspect-square rounded-2xl ${def.tileBg} relative flex items-center justify-center`}>
                        <span className="text-[40px] leading-none">{def.emoji}</span>
                        <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-slate-900/65 text-white text-[9px] font-bold">
                          Permanent
                        </span>
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-slate-900/65 text-white text-[9px] font-bold tabular-nums">
                          ×{entry.qty}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] font-semibold text-slate-800 line-clamp-1">{def.name}</p>
                      <span className={`text-[10px] font-bold ${active ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {active ? 'Equipped ✓' : 'Tap to Equip'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-display font-extrabold text-[16px] text-slate-900">
              Tokens &amp; Items
            </h3>
            {ownedTokens.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-center space-y-1.5">
                <p className="text-2xl">📿</p>
                <p className="text-xs font-bold text-slate-700">No tokens owned yet</p>
                <p className="text-[11px] text-slate-400">Purchase relationship tokens in the Shop tab.</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-x-3 gap-y-4">
                {ownedTokens.map(({ entry, def }) => (
                  <div key={def.id} className="flex flex-col items-start text-left">
                    <div className={`w-full aspect-square rounded-2xl ${def.tileBg} relative flex items-center justify-center`}>
                      <span className="text-[40px] leading-none">{def.emoji}</span>
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-slate-900/65 text-white text-[9px] font-bold">
                        Permanent
                      </span>
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-slate-900/65 text-white text-[9px] font-bold tabular-nums">
                        ×{entry.qty}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12px] font-semibold text-slate-800 line-clamp-1">{def.name}</p>
                    <span className="text-[10px] font-medium text-slate-400">
                      {def.category === 'token' ? 'Token' : 'Functions'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Selected Item Preview / Buy / Equip Sheet */}
      {selectedItem && (() => {
        const ownedQty = qtyMap.get(selectedItem.id) || 0;
        const isEquipped = equippedRingId === selectedItem.id;
        const canBuy = selectedItem.source === 'gold' && coins >= selectedItem.cost;
        return (
          <div
            className="fixed inset-0 z-[60] bg-slate-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setSelectedItem(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-xs bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl animate-soft-pop"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  {selectedItem.category === 'ring' ? 'Wedding Ring' : 'Relationship Token'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4 text-slate-600" />
                </button>
              </div>

              <div className={`w-28 h-28 mx-auto rounded-3xl ${selectedItem.tileBg} flex items-center justify-center shadow-md`}>
                <span className="text-6xl leading-none">{selectedItem.emoji}</span>
              </div>

              <div className="text-center space-y-1">
                <h3 className="font-display font-extrabold text-lg text-slate-900">
                  {selectedItem.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedItem.source === 'activity'
                    ? 'Unlockable through special events & activities.'
                    : selectedItem.source === 'family'
                      ? 'Earned through Family / Voice Room milestones.'
                      : 'Permanent item · Shows beside your name in Voice Rooms.'}
                </p>
                {ownedQty > 0 && (
                  <p className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Owned permanently (×{ownedQty})
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {selectedItem.category === 'ring' && ownedQty > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onEquipRing(isEquipped ? '' : selectedItem.id);
                      setSelectedItem(null);
                    }}
                    className={`w-full py-3 rounded-full font-display font-bold text-sm cursor-pointer ${
                      isEquipped
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-emerald-500 text-white hover:brightness-105'
                    }`}
                  >
                    {isEquipped ? 'Unequip Ring' : 'Equip Ring on Profile & Stage'}
                  </button>
                )}

                {selectedItem.source === 'gold' ? (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => {
                      onBuyItem(selectedItem);
                      setSelectedItem(null);
                    }}
                    className="w-full py-3 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 disabled:opacity-45 text-white font-display font-extrabold text-sm cursor-pointer"
                  >
                    {canBuy
                      ? `Buy for ${selectedItem.cost.toLocaleString()} Gold`
                      : `Need ${selectedItem.cost.toLocaleString()} Gold`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="w-full py-3 rounded-full bg-slate-900 text-white font-display font-bold text-sm cursor-pointer"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
