export type EntryType = 'stock_in' | 'closing';

export type ShopId = 'shop1' | 'shop2' | 'shop3' | 'shop4' | 'shop5' | 'shop6';

export type SessionStatus = 'open' | 'closed';

export type DataMode = 'firebase' | 'demo';

export interface ShopConfig {
  id: ShopId;
  shortLabel: string;
  name: string;
  location: string;
}

export interface FishEntry {
  id: string;
  date: string; // YYYY-MM-DD (12:00 AM cycle)
  shopId: ShopId;
  shopName: string;
  entryType: EntryType;
  fishName: string;
  weightKg: number;
  driverName: string;
  createdByUid: string;
  createdAtMs: number;
}

export interface FishSession {
  date: string; // YYYY-MM-DD
  status: SessionStatus;
  openedAtMs: number | null;
  closedAtMs: number | null;
  updatedByUid: string;
  updatedAtMs: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}
