import type { ShopConfig, ShopId } from '../types';

export const APP_ID = 'fisherman_stock_v1';

export const ADMIN_EMAIL = 'nizupes2@gmail.com';

export const BRAND_LOGO_URL = '/assets/aistudio/logo.jpg_e555688f.jpeg';

// Validation constraints synced verbatim with firebase-blueprint.json
export const VALIDATION_LIMITS = {
  ENTRY_ID_MAX: 128,
  ENTRY_ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  SHOP_NAME_MAX: 80,
  FISH_NAME_MAX: 60,
  DRIVER_NAME_MAX: 80,
  MIN_WEIGHT_KG: 0.1,
  MAX_WEIGHT_KG: 50000,
} as const;

export const SHOPS: readonly ShopConfig[] = [
  { id: 'shop1', shortLabel: 'നെല്ലിപ്പറമ്പ്', name: 'നെല്ലിപ്പറമ്പ് (Nellipparamb)', location: 'Nellipparamb' },
  { id: 'shop2', shortLabel: 'പാറക്കാവ്', name: 'പാറക്കാവ് (Parakkavu)', location: 'Parakkavu' },
  { id: 'shop3', shortLabel: 'മേലാക്കം', name: 'മേലാക്കം (Melakkam)', location: 'Melakkam' },
  { id: 'shop4', shortLabel: 'നെല്ലിക്കുത്ത്', name: 'നെല്ലിക്കുത്ത് (Nellikkuth)', location: 'Nellikkuth' },
  { id: 'shop5', shortLabel: 'കൂളിമാട്', name: 'കൂളിമാട് (Koolimad)', location: 'Koolimad' },
  { id: 'shop6', shortLabel: 'ചോലക്കൽ', name: 'ചോലക്കൽ (Cholakkal)', location: 'Cholakkal' },
] as const;

export const SHOP_MAP: Record<ShopId, ShopConfig> = SHOPS.reduce(
  (acc, shop) => {
    acc[shop.id] = shop;
    return acc;
  },
  {} as Record<ShopId, ShopConfig>
);

export const QUICK_FISH_VARIETIES: readonly string[] = [
  'മത്തി',
  'അയല',
  'ചൂര',
  'ചെമ്മീൻ',
  'ആവോലി',
  'നെയ്മീൻ',
] as const;

export const QUICK_WEIGHTS: readonly number[] = [5, 10, 20, 25, 50] as const;

/**
 * Returns local calendar date key YYYY-MM-DD (aligns with 12:00 AM daily cycle).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getLocalDateKey(d);
}

export function formatMalayalamDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('ml-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'short',
  }).format(dateObj);
}

export function formatTime(ms: number | null | undefined): string {
  if (!ms) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms));
}

export function formatKg(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
}

export function createEntryId(shopId: ShopId): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${shopId}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, VALIDATION_LIMITS.ENTRY_ID_MAX);
}
