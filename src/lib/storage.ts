import type { FishEntry, FishSession } from '../types';
import { getLocalDateKey, getOffsetDateKey, SHOP_MAP } from './constants';

const ENTRIES_KEY = 'fisherman_demo_entries_v1';
const SESSIONS_KEY = 'fisherman_demo_sessions_v1';
const DRIVER_NAME_KEY = 'fisherman_last_driver_name';

function buildInitialDemoData(): {
  entries: FishEntry[];
  sessions: Record<string, FishSession>;
} {
  const today = getLocalDateKey();
  const yesterday = getOffsetDateKey(-1);
  const now = Date.now();
  const hour = 3600 * 1000;

  const todayMorning = new Date();
  todayMorning.setHours(6, 15, 0, 0);
  const todayOpenMs = todayMorning.getTime();

  const yOpen = new Date();
  yOpen.setDate(yOpen.getDate() - 1);
  yOpen.setHours(5, 45, 0, 0);

  const yClose = new Date();
  yClose.setDate(yClose.getDate() - 1);
  yClose.setHours(21, 30, 0, 0);

  const entries: FishEntry[] = [
    {
      id: 'demo_t1',
      date: today,
      shopId: 'shop1',
      shopName: SHOP_MAP.shop1.name,
      entryType: 'stock_in',
      fishName: 'മത്തി',
      weightKg: 45,
      driverName: 'രാജേഷ്',
      createdByUid: 'demo-user',
      createdAtMs: Math.min(now - hour * 2, todayOpenMs + 15 * 60000),
    },
    {
      id: 'demo_t2',
      date: today,
      shopId: 'shop1',
      shopName: SHOP_MAP.shop1.name,
      entryType: 'stock_in',
      fishName: 'അയല',
      weightKg: 32,
      driverName: 'രാജേഷ്',
      createdByUid: 'demo-user',
      createdAtMs: Math.min(now - hour * 1.5, todayOpenMs + 25 * 60000),
    },
    {
      id: 'demo_t3',
      date: today,
      shopId: 'shop2',
      shopName: SHOP_MAP.shop2.name,
      entryType: 'stock_in',
      fishName: 'ചൂര',
      weightKg: 28.5,
      driverName: 'സുരേഷ്',
      createdByUid: 'demo-user',
      createdAtMs: now - hour * 1.2,
    },
    {
      id: 'demo_t4',
      date: today,
      shopId: 'shop3',
      shopName: SHOP_MAP.shop3.name,
      entryType: 'stock_in',
      fishName: 'ചെമ്മീൻ',
      weightKg: 18,
      driverName: 'അനിൽ',
      createdByUid: 'demo-user',
      createdAtMs: now - hour * 0.8,
    },
    {
      id: 'demo_t5',
      date: today,
      shopId: 'shop4',
      shopName: SHOP_MAP.shop4.name,
      entryType: 'stock_in',
      fishName: 'നെയ്മീൻ',
      weightKg: 22,
      driverName: 'രാജേഷ്',
      createdByUid: 'demo-user',
      createdAtMs: now - 35 * 60000,
    },
    {
      id: 'demo_t6',
      date: today,
      shopId: 'shop1',
      shopName: SHOP_MAP.shop1.name,
      entryType: 'closing',
      fishName: 'മത്തി',
      weightKg: 6.5,
      driverName: 'മനോജ്',
      createdByUid: 'demo-user',
      createdAtMs: now - 15 * 60000,
    },
    // Yesterday closed report
    {
      id: 'demo_y1',
      date: yesterday,
      shopId: 'shop1',
      shopName: SHOP_MAP.shop1.name,
      entryType: 'stock_in',
      fishName: 'മത്തി',
      weightKg: 60,
      driverName: 'രാജേഷ്',
      createdByUid: 'demo-user',
      createdAtMs: yOpen.getTime() + 20 * 60000,
    },
    {
      id: 'demo_y2',
      date: yesterday,
      shopId: 'shop2',
      shopName: SHOP_MAP.shop2.name,
      entryType: 'stock_in',
      fishName: 'ആവോലി',
      weightKg: 24,
      driverName: 'സുരേഷ്',
      createdByUid: 'demo-user',
      createdAtMs: yOpen.getTime() + 65 * 60000,
    },
    {
      id: 'demo_y3',
      date: yesterday,
      shopId: 'shop5',
      shopName: SHOP_MAP.shop5.name,
      entryType: 'stock_in',
      fishName: 'അയല',
      weightKg: 40,
      driverName: 'അനിൽ',
      createdByUid: 'demo-user',
      createdAtMs: yOpen.getTime() + 90 * 60000,
    },
    {
      id: 'demo_y4',
      date: yesterday,
      shopId: 'shop1',
      shopName: SHOP_MAP.shop1.name,
      entryType: 'closing',
      fishName: 'മത്തി',
      weightKg: 8,
      driverName: 'മനോജ്',
      createdByUid: 'demo-user',
      createdAtMs: yClose.getTime() - 25 * 60000,
    },
    {
      id: 'demo_y5',
      date: yesterday,
      shopId: 'shop5',
      shopName: SHOP_MAP.shop5.name,
      entryType: 'closing',
      fishName: 'അയല',
      weightKg: 5.5,
      driverName: 'വിഷ്ണു',
      createdByUid: 'demo-user',
      createdAtMs: yClose.getTime() - 10 * 60000,
    },
  ];

  const sessions: Record<string, FishSession> = {
    [today]: {
      date: today,
      status: 'open',
      openedAtMs: todayOpenMs,
      closedAtMs: null,
      updatedByUid: 'demo-manager',
      updatedAtMs: todayOpenMs,
    },
    [yesterday]: {
      date: yesterday,
      status: 'closed',
      openedAtMs: yOpen.getTime(),
      closedAtMs: yClose.getTime(),
      updatedByUid: 'demo-manager',
      updatedAtMs: yClose.getTime(),
    },
  };

  return { entries, sessions };
}

export function loadDemoEntries(): FishEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (!raw) {
      const seeded = buildInitialDemoData();
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(seeded.entries));
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(seeded.sessions));
      return seeded.entries;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FishEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveDemoEntries(entries: FishEntry[]): void {
  try {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export function loadDemoSessions(): Record<string, FishSession> {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) {
      const seeded = buildInitialDemoData();
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(seeded.entries));
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(seeded.sessions));
      return seeded.sessions;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, FishSession>) : {};
  } catch {
    return {};
  }
}

export function saveDemoSessions(sessions: Record<string, FishSession>): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLastDriverName(): string {
  try {
    return localStorage.getItem(DRIVER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveLastDriverName(name: string): void {
  try {
    localStorage.setItem(DRIVER_NAME_KEY, name);
  } catch {
    // ignore
  }
}
