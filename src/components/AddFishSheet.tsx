import React, { useEffect, useRef, useState } from 'react';
import { X, Plus, Scale, Fish, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import {
  QUICK_FISH_VARIETIES,
  QUICK_WEIGHTS,
  VALIDATION_LIMITS,
} from '../lib/constants';
import type { EntryType, ShopConfig } from '../types';

interface AddFishSheetProps {
  open: boolean;
  shop: ShopConfig;
  entryType: EntryType;
  driverName: string;
  submitting: boolean;
  onClose: () => void;
  onEntryTypeChange: (next: EntryType) => void;
  onSubmit: (payload: { fishName: string; weightKg: number; entryType: EntryType }) => Promise<boolean>;
}

export const AddFishSheet: React.FC<AddFishSheetProps> = ({
  open,
  shop,
  entryType,
  driverName,
  submitting,
  onClose,
  onEntryTypeChange,
  onSubmit,
}) => {
  const [fishName, setFishName] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [error, setError] = useState('');
  const weightInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setError('');
      setFishName('');
      setWeightInput('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSelectChip = (variety: string) => {
    setFishName(variety);
    setError('');
    setTimeout(() => {
      weightInputRef.current?.focus();
    }, 60);
  };

  const handleQuickWeight = (addKg: number) => {
    const current = parseFloat(weightInput);
    const next = Number.isFinite(current) && current > 0 ? current + addKg : addKg;
    setWeightInput(String(Math.min(next, VALIDATION_LIMITS.MAX_WEIGHT_KG)));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedFish = fishName.trim().slice(0, VALIDATION_LIMITS.FISH_NAME_MAX);
    const weight = parseFloat(weightInput);

    if (!cleanedFish) {
      setError('ദയവായി മീനിന്റെ പേര് നൽകുക അല്ലെങ്കിൽ താഴെ നിന്ന് തിരഞ്ഞെടുക്കുക.');
      return;
    }
    if (!Number.isFinite(weight) || weight < VALIDATION_LIMITS.MIN_WEIGHT_KG) {
      setError('ദയവായി ശരിയായ തൂക്കം (kg) നൽകുക (0.1 kg-ൽ കൂടുതൽ).');
      return;
    }
    if (weight > VALIDATION_LIMITS.MAX_WEIGHT_KG) {
      setError(`പരമാവധി തൂക്കം ${VALIDATION_LIMITS.MAX_WEIGHT_KG} kg ആണ്.`);
      return;
    }
    if (!driverName.trim()) {
      setError('ദയവായി പ്രധാന പേജിൽ ഡ്രൈവർ / ജീവനക്കാരന്റെ പേര് നൽകുക.');
      return;
    }

    setError('');
    const ok = await onSubmit({
      fishName: cleanedFish,
      weightKg: Math.round(weight * 100) / 100,
      entryType,
    });
    if (ok) {
      setFishName('');
      setWeightInput('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-fish-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FFFBF7]/95 backdrop-blur-2xl rounded-t-[2rem] sm:rounded-[2rem] border border-white shadow-2xl shadow-orange-950/15 animate-sheet-up max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* iOS Drag Handle */}
        <div className="pt-3 pb-1 flex justify-center sm:hidden">
          <div className="w-11 h-1.5 rounded-full bg-orange-200" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-4 pb-3 border-b border-orange-100/80">
          <div className="min-w-0">
            <h2
              id="add-fish-sheet-title"
              className="text-lg font-bold text-slate-900 leading-snug"
            >
              മീൻ ചേർക്കുക
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 truncate">
              {shop.shortLabel} · {shop.location}
              {driverName.trim() ? ` · ${driverName.trim()}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-10 h-10 rounded-2xl bg-white/80 border border-orange-100 text-slate-600 hover:text-slate-900 hover:bg-orange-50 flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5 pb-safe">
          {/* Entry Type Switch inside sheet */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-orange-100/70">
            <button
              type="button"
              onClick={() => onEntryTypeChange('stock_in')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                entryType === 'stock_in'
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">മീൻ ഇറക്കൽ</span>
            </button>
            <button
              type="button"
              onClick={() => onEntryTypeChange('closing')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                entryType === 'closing'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span className="truncate">ക്ലോസിങ് ബാലൻസ്</span>
            </button>
          </div>

          {/* Quick-tap fish varieties */}
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2.5">
              വേഗത്തിൽ തിരഞ്ഞെടുക്കുക
            </p>
            <div className="grid grid-cols-3 gap-2">
              {QUICK_FISH_VARIETIES.map((variety) => {
                const active = fishName.trim() === variety;
                return (
                  <button
                    key={variety}
                    type="button"
                    onClick={() => handleSelectChip(variety)}
                    className={`min-h-[44px] px-3 py-2 rounded-2xl text-sm font-semibold transition cursor-pointer active:scale-[0.97] ${
                      active
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25'
                        : 'bg-white border border-orange-100 text-slate-800 hover:border-orange-300 hover:bg-orange-50/70'
                    }`}
                  >
                    {variety}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Fish Name Input */}
          <div>
            <label
              htmlFor="fish-name-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              മീനിന്റെ പേര്
            </label>
            <div className="relative">
              <Fish className="w-4 h-4 text-orange-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="fish-name-input"
                type="text"
                value={fishName}
                maxLength={VALIDATION_LIMITS.FISH_NAME_MAX}
                onChange={(e) => {
                  setFishName(e.target.value);
                  setError('');
                }}
                placeholder="ഉദാ: മത്തി, കരിമീൻ, കോര..."
                className="w-full h-12 pl-11 pr-4 rounded-2xl bg-white border border-orange-200/80 text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition"
              />
            </div>
          </div>

          {/* Weight in kg */}
          <div>
            <label
              htmlFor="fish-weight-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              തൂക്കം (കിലോഗ്രാം - kg)
            </label>
            <div className="relative">
              <Scale className="w-4 h-4 text-orange-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={weightInputRef}
                id="fish-weight-input"
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0.1"
                max={VALIDATION_LIMITS.MAX_WEIGHT_KG}
                value={weightInput}
                onChange={(e) => {
                  setWeightInput(e.target.value);
                  setError('');
                }}
                placeholder="0.0"
                className="w-full h-14 pl-11 pr-14 rounded-2xl bg-white border border-orange-200/80 text-slate-900 placeholder:text-slate-400 text-2xl font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-orange-600 pointer-events-none">
                kg
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mt-2.5">
              {QUICK_WEIGHTS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => handleQuickWeight(w)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200/60 text-xs font-semibold text-orange-700 tabular-nums transition cursor-pointer active:scale-[0.96]"
                >
                  +{w} kg
                </button>
              ))}
              {weightInput && (
                <button
                  type="button"
                  onClick={() => setWeightInput('')}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-600 transition cursor-pointer"
                >
                  മായ്ക്കുക
                </button>
              )}
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[54px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-base shadow-lg shadow-orange-500/30 hover:brightness-105 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>{submitting ? 'സേവ് ചെയ്യുന്നു...' : 'എൻട്രി സേവ് ചെയ്യുക'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
