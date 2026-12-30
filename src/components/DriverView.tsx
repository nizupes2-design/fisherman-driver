import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  MapPin,
  UserRound,
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  Fish,
  Check,
  X,
} from 'lucide-react';
import {
  formatKg,
  formatMalayalamDate,
  formatTime,
  SHOP_MAP,
  SHOPS,
  VALIDATION_LIMITS,
} from '../lib/constants';
import type { EntryType, FishEntry, FishSession, ShopId } from '../types';
import { AddFishSheet } from './AddFishSheet';

interface DriverViewProps {
  todayKey: string;
  entries: FishEntry[];
  session: FishSession | null;
  driverName: string;
  submitting: boolean;
  onDriverNameChange: (name: string) => void;
  onAddEntry: (payload: {
    shopId: ShopId;
    entryType: EntryType;
    fishName: string;
    weightKg: number;
    driverName: string;
  }) => Promise<boolean>;
  onDeleteEntry: (entry: FishEntry) => Promise<void>;
  canDeleteEntry: (entry: FishEntry) => boolean;
}

export const DriverView: React.FC<DriverViewProps> = ({
  todayKey,
  entries,
  session,
  driverName,
  submitting,
  onDriverNameChange,
  onAddEntry,
  onDeleteEntry,
  canDeleteEntry,
}) => {
  const [entryType, setEntryType] = useState<EntryType>('stock_in');
  const [selectedShopId, setSelectedShopId] = useState<ShopId>('shop1');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [nameWarning, setNameWarning] = useState(false);

  const selectedShop = SHOP_MAP[selectedShopId];
  const isClosed = session?.status === 'closed';

  const shopEntries = useMemo(() => {
    return entries
      .filter((item) => item.date === todayKey && item.shopId === selectedShopId)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [entries, todayKey, selectedShopId]);

  const shopSummaries = useMemo(() => {
    const map: Record<ShopId, { stockIn: number; closing: number; count: number }> = {
      shop1: { stockIn: 0, closing: 0, count: 0 },
      shop2: { stockIn: 0, closing: 0, count: 0 },
      shop3: { stockIn: 0, closing: 0, count: 0 },
      shop4: { stockIn: 0, closing: 0, count: 0 },
      shop5: { stockIn: 0, closing: 0, count: 0 },
      shop6: { stockIn: 0, closing: 0, count: 0 },
    };
    entries
      .filter((item) => item.date === todayKey)
      .forEach((item) => {
        const bucket = map[item.shopId];
        if (!bucket) return;
        bucket.count += 1;
        if (item.entryType === 'stock_in') {
          bucket.stockIn += item.weightKg;
        } else {
          bucket.closing += item.weightKg;
        }
      });
    return map;
  }, [entries, todayKey]);

  const selectedSummary = shopSummaries[selectedShopId];

  const handleOpenAddSheet = () => {
    if (!driverName.trim()) {
      setNameWarning(true);
      const input = document.getElementById('driver-name-field');
      input?.focus();
      return;
    }
    setNameWarning(false);
    setSheetOpen(true);
  };

  const handleSubmitEntry = async (payload: {
    fishName: string;
    weightKg: number;
    entryType: EntryType;
  }) => {
    return onAddEntry({
      shopId: selectedShopId,
      entryType: payload.entryType,
      fishName: payload.fishName,
      weightKg: payload.weightKg,
      driverName: driverName.trim(),
    });
  };

  return (
    <div className="space-y-6 pb-28 lg:pb-10">
      {/* Closed-day notice if manager closed today */}
      {isClosed && (
        <div className="glass-card rounded-3xl p-4 flex items-center gap-3.5 border-rose-200/80 bg-rose-50/80">
          <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-rose-900">ഇന്നത്തെ സെഷൻ ക്ലോസ് ചെയ്തു</p>
            <p className="text-xs text-rose-700 mt-0.5">
              മാനേജർ ഇന്നത്തെ കണക്ക് അവസാനിപ്പിച്ചിരിക്കുകയാണ്. പുതിയ എൻട്രികൾ ചേർക്കാൻ അടുത്ത ദിവസം ഓപ്പൺ ആകുന്നത് വരെ കാത്തിരിക്കുക.
            </p>
          </div>
        </div>
      )}

      {/* Main Responsive Split Grid: 1 col mobile -> 12-col desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Controls & Shop Selector */}
        <section className="lg:col-span-6 space-y-5">
          {/* Date & Title */}
          <div className="px-1">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
              ഡ്രൈവർ &amp; സ്റ്റാഫ് എൻട്രി
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {formatMalayalamDate(todayKey)} · 12:00 AM സൈക്കിൾ
            </p>
          </div>

          {/* Entry Type Toggle Card */}
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div>
              <span className="block text-xs font-semibold text-slate-600 mb-2">
                എൻട്രി തരം തിരഞ്ഞെടുക്കുക
              </span>
              <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-orange-100/75">
                <button
                  type="button"
                  onClick={() => setEntryType('stock_in')}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    entryType === 'stock_in'
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25'
                      : 'text-slate-700 hover:bg-white/60'
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4 shrink-0" />
                  <span className="truncate">മീൻ ഇറക്കൽ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEntryType('closing')}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    entryType === 'closing'
                      ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                      : 'text-slate-700 hover:bg-white/60'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                  <span className="truncate">ക്ലോസിങ് ബാലൻസ്</span>
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                {entryType === 'stock_in'
                  ? 'ഷോപ്പിലേക്ക് ഇറക്കുന്ന പുതിയ മീൻ സ്റ്റോക്ക് രേഖപ്പെടുത്തുക.'
                  : 'ദിവസം അവസാനിക്കുമ്പോൾ ബാക്കിയുള്ള മീനിന്റെ തൂക്കം രേഖപ്പെടുത്തുക.'}
              </p>
            </div>

            {/* Driver / Staff Name Input */}
            <div className="pt-1 border-t border-orange-100/80">
              <label
                htmlFor="driver-name-field"
                className="block text-xs font-semibold text-slate-700 mb-2 mt-3"
              >
                ഡ്രൈവർ / ജീവനക്കാരന്റെ പേര്
              </label>
              <div className="relative">
                <UserRound className="w-4 h-4 text-orange-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="driver-name-field"
                  type="text"
                  maxLength={VALIDATION_LIMITS.DRIVER_NAME_MAX}
                  value={driverName}
                  onChange={(e) => {
                    onDriverNameChange(e.target.value);
                    if (nameWarning && e.target.value.trim()) setNameWarning(false);
                  }}
                  placeholder="നിങ്ങളുടെ പേര് ഇവിടെ ടൈപ്പ് ചെയ്യുക..."
                  className={`w-full h-12 pl-11 pr-4 rounded-2xl bg-white/95 border text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-400 transition ${
                    nameWarning ? 'border-red-400 ring-2 ring-red-200' : 'border-orange-200/80'
                  }`}
                />
              </div>
              {nameWarning && (
                <p className="text-xs font-medium text-red-600 mt-1.5">
                  മീൻ ചേർക്കുന്നതിന് മുമ്പ് ദയവായി നിങ്ങളുടെ പേര് നൽകുക.
                </p>
              )}
            </div>
          </div>

          {/* 6 Shops 3x2 Selector Grid */}
          <div className="glass-card rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-bold text-slate-900">ഷോപ്പ് തിരഞ്ഞെടുക്കുക</h2>
              <span className="text-xs text-slate-500 tabular-nums">6 ഷോപ്പുകൾ</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SHOPS.map((shop) => {
                const isSelected = shop.id === selectedShopId;
                const summary = shopSummaries[shop.id];
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => {
                      setSelectedShopId(shop.id);
                      setConfirmDeleteId(null);
                    }}
                    className={`min-h-[96px] p-3.5 rounded-2xl text-left flex flex-col justify-between gap-2 transition cursor-pointer active:scale-[0.98] ${
                      isSelected
                        ? 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25 ring-2 ring-orange-300/60'
                        : 'bg-white/85 border border-orange-100/90 text-slate-800 hover:border-orange-300 hover:bg-orange-50/50'
                    }`}
                  >
                    <div className="w-full min-w-0">
                      <span className="block text-[13px] sm:text-sm font-bold leading-snug">
                        {shop.shortLabel}
                      </span>
                      <div
                        className={`flex items-center gap-1 text-[11px] sm:text-xs mt-1 leading-tight ${
                          isSelected ? 'text-orange-50' : 'text-slate-500'
                        }`}
                      >
                        <MapPin className="w-3 h-3 shrink-0 opacity-85" />
                        <span className="truncate">{shop.location}</span>
                      </div>
                    </div>
                    {summary.count > 0 && (
                      <span
                        className={`text-xs font-bold tabular-nums leading-none ${
                          isSelected ? 'text-white' : 'text-orange-600'
                        }`}
                      >
                        {formatKg(summary.stockIn)} kg
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Prominent desktop/inline '+' Add Fish Button */}
            <button
              type="button"
              onClick={handleOpenAddSheet}
              disabled={isClosed}
              className="mt-5 w-full min-h-[58px] px-6 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-base shadow-xl shadow-orange-500/30 hover:brightness-105 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 transition cursor-pointer"
            >
              <span className="w-8 h-8 rounded-xl bg-white/25 flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </span>
              <span>
                {selectedShop.shortLabel}-ലേക്ക് മീൻ ചേർക്കുക
              </span>
            </button>
          </div>
        </section>

        {/* Right Column: Today's Entries List for Selected Shop */}
        <section className="lg:col-span-6 space-y-4">
          <div className="glass-card rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-orange-100/80">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedShop.shortLabel} · ഇന്നത്തെ എൻട്രികൾ
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {selectedShop.location} · കയറിയത് {formatKg(selectedSummary.stockIn)} kg · ക്ലോസിങ് {formatKg(selectedSummary.closing)} kg
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddSheet}
                disabled={isClosed}
                aria-label="പുതിയ മീൻ ചേർക്കുക"
                className="w-11 h-11 rounded-2xl bg-orange-100 hover:bg-orange-200 text-orange-600 flex items-center justify-center transition disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {shopEntries.length === 0 ? (
              <div className="py-12 text-center px-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 text-orange-400 flex items-center justify-center mb-3.5">
                  <Fish className="w-7 h-7" />
                </div>
                <p className="text-sm font-bold text-slate-800">
                  ഇന്ന് ഈ ഷോപ്പിൽ എൻട്രികളൊന്നുമില്ല
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
                  മീൻ ഇറക്കുകയോ ക്ലോസിങ് ബാലൻസ് നൽകുകയോ ചെയ്യാൻ ഓറഞ്ച് '+' ബട്ടണിൽ ക്ലിക്ക് ചെയ്യുക.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-orange-100/70">
                {shopEntries.map((item) => {
                  const isIn = item.entryType === 'stock_in';
                  const allowedDelete = canDeleteEntry(item);
                  const isConfirming = confirmDeleteId === item.id;
                  return (
                    <li
                      key={item.id}
                      className="py-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                            isIn
                              ? 'bg-orange-100 text-orange-600'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isIn ? (
                            <ArrowDownLeft className="w-5 h-5" />
                          ) : (
                            <ArrowUpRight className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 truncate">
                              {item.fishName}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                isIn ? 'text-orange-600' : 'text-slate-600'
                              }`}
                            >
                              {isIn ? 'മീൻ ഇറക്കൽ' : 'ക്ലോസിങ്'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
                            {item.driverName} · {formatTime(item.createdAtMs)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-base font-bold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatKg(item.weightKg)}{' '}
                          <span className="text-xs font-semibold text-slate-500">kg</span>
                        </span>

                        {allowedDelete && (
                          isConfirming ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  setConfirmDeleteId(null);
                                  await onDeleteEntry(item);
                                }}
                                aria-label="മായ്ക്കുന്നത് ഉറപ്പാക്കുക"
                                className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition cursor-pointer"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                aria-label="റദ്ദാക്കുക"
                                className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`${item.fishName} മായ്ക്കുക`}
                              className="w-10 h-10 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Prominent Thumb-Zone Mobile FAB */}
      <button
        type="button"
        onClick={handleOpenAddSheet}
        disabled={isClosed}
        aria-label="പുതിയ മീൻ എൻട്രി ചേർക്കുക"
        className="lg:hidden fixed right-5 bottom-5 z-30 w-16 h-16 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-[0_12px_32px_rgba(249,115,22,0.45)] flex items-center justify-center active:scale-95 disabled:opacity-50 transition cursor-pointer ring-4 ring-white/80"
      >
        <Plus className="w-8 h-8 stroke-[2.5]" />
      </button>

      {/* Bottom Sheet Modal */}
      <AddFishSheet
        open={sheetOpen}
        shop={selectedShop}
        entryType={entryType}
        driverName={driverName}
        submitting={submitting}
        onClose={() => setSheetOpen(false)}
        onEntryTypeChange={setEntryType}
        onSubmit={handleSubmitEntry}
      />
    </div>
  );
};
