import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import {
  CheckCircle2,
  AlertCircle,
  LogIn,
  RefreshCw,
} from 'lucide-react';
import {
  APP_ID,
  createEntryId,
  getLocalDateKey,
  SHOP_MAP,
  VALIDATION_LIMITS,
} from './lib/constants';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  getEntriesCollectionPath,
  getSessionsCollectionPath,
  OperationType,
  signInWithGoogle,
  testConnection,
} from './lib/firebase';
import type {
  EntryType,
  FishEntry,
  FishSession,
  ShopId,
  ToastMessage,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo, LoadingScreen } from './components/LoadingScreen';
import { DriverView } from './components/DriverView';

function toMs(val: unknown): number | null {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    const s = (val as { seconds: number }).seconds;
    if (typeof s === 'number') return s * 1000;
  }
  return null;
}

function FishermanDriverApp() {
  const [user, setUser] = useState<User | null>(null);
  const [bootLoading, setBootLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [entries, setEntries] = useState<FishEntry[]>([]);
  const [todaySession, setTodaySession] = useState<FishSession | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Keep todayKey aligned with 12:00 AM rollover
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = getLocalDateKey();
      setTodayKey((prev) => (prev !== next ? next : prev));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Track optional auth state & startup connectivity check
  useEffect(() => {
    let active = true;
    const minSplash = window.setTimeout(() => {
      if (active) setBootLoading(false);
    }, 550);

    void testConnection();

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      if (active) setUser(nextUser);
    });

    return () => {
      active = false;
      window.clearTimeout(minSplash);
      unsub();
    };
  }, []);

  // Real-time Firestore listener for today's fish_entries (artifacts/default-fish-app/public/data/fish_entries)
  useEffect(() => {
    const colPath = getEntriesCollectionPath(APP_ID);
    const liveQuery = query(
      collection(db, colPath),
      where('date', '==', todayKey),
      limit(300)
    );

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        setSyncError(null);
        const rows: FishEntry[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            date: String(data.date ?? todayKey),
            shopId: (data.shopId as ShopId) ?? 'shop1',
            shopName: String(data.shopName ?? SHOP_MAP.shop1.name),
            entryType: data.entryType === 'closing' ? 'closing' : 'stock_in',
            fishName: String(data.fishName ?? ''),
            weightKg: Number(data.weightKg ?? 0),
            createdByUid: String(data.createdByUid ?? ''),
            createdAtMs: toMs(data.createdAt) ?? Date.now(),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setEntries(rows);
      },
      (error) => {
        const info = buildFirestoreErrorInfo(error, OperationType.LIST, colPath);
        if (info.error.toLowerCase().includes('permission')) {
          setSyncError('ഡാറ്റാബേസ് ആക്സസ് ചെയ്യാൻ അനുമതിയില്ല (Firestore Rules പരിശോധിക്കുക).');
        } else {
          setSyncError('Firebase ഡാറ്റാബേസുമായി ബന്ധിപ്പിക്കാൻ കഴിഞ്ഞില്ല. ഇന്റർനെറ്റ് പരിശോധിക്കുക.');
        }
      }
    );

    return unsubscribe;
  }, [todayKey, retryKey, user?.uid]);

  // Real-time read-only listener for today's session status (artifacts/default-fish-app/public/data/fish_sessions/{todayKey})
  useEffect(() => {
    const colPath = getSessionsCollectionPath(APP_ID);
    const todayDocPath = `${colPath}/${todayKey}`;

    const unsubscribe = onSnapshot(
      doc(db, colPath, todayKey),
      (snap) => {
        if (!snap.exists()) {
          setTodaySession(null);
          return;
        }
        const data = snap.data();
        setTodaySession({
          date: String(data.date ?? todayKey),
          status: data.status === 'closed' ? 'closed' : 'open',
          openedAtMs: toMs(data.openedAt),
          closedAtMs: toMs(data.closedAt),
          updatedByUid: String(data.updatedByUid ?? ''),
          updatedAtMs: toMs(data.updatedAt) ?? Date.now(),
        });
      },
      (error) => {
        buildFirestoreErrorInfo(error, OperationType.GET, todayDocPath);
      }
    );

    return unsubscribe;
  }, [todayKey, retryKey, user?.uid]);

  const isTodayClosed = todaySession?.status === 'closed';

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      setSyncError(null);
      setRetryKey((k) => k + 1);
      showToast('വിജയകരമായി ലോഗിൻ ചെയ്തു.', 'success');
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      showToast('ലോഗിൻ ചെയ്യുന്നതിൽ പിശക് സംഭവിച്ചു.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAddEntry = useCallback(
    async (payload: {
      shopId: ShopId;
      entryType: EntryType;
      fishName: string;
      weightKg: number;
    }): Promise<boolean> => {
      if (todaySession?.status === 'closed') {
        showToast('ഇന്നത്തെ സെഷൻ ക്ലോസ് ചെയ്തതിനാൽ എൻട്രി ചേർക്കാനാവില്ല.', 'error');
        return false;
      }

      const cleanedFish = payload.fishName.trim().slice(0, VALIDATION_LIMITS.FISH_NAME_MAX);
      const weight = Number(payload.weightKg);

      if (
        !cleanedFish ||
        !Number.isFinite(weight) ||
        weight <= 0 ||
        weight > VALIDATION_LIMITS.MAX_WEIGHT_KG
      ) {
        showToast('ദയവായി വിവരങ്ങൾ ശരിയാണോ എന്ന് പരിശോധിക്കുക.', 'error');
        return false;
      }

      const shop = SHOP_MAP[payload.shopId];
      const entryId = createEntryId(payload.shopId);
      const colPath = getEntriesCollectionPath(APP_ID);

      setSubmitting(true);
      try {
        await setDoc(doc(db, colPath, entryId), {
          id: entryId,
          date: todayKey,
          shopId: shop.id,
          shopName: shop.name.slice(0, VALIDATION_LIMITS.SHOP_NAME_MAX),
          entryType: payload.entryType,
          fishName: cleanedFish,
          weightKg: Math.round(weight * 100) / 100,
          createdByUid: user?.uid ?? 'driver',
          createdAt: serverTimestamp(),
        });

        showToast(`${shop.shortLabel}: ${cleanedFish} (${weight} kg) ചേർത്തു.`, 'success');
        return true;
      } catch (error) {
        buildFirestoreErrorInfo(error, OperationType.CREATE, `${colPath}/${entryId}`);
        showToast('Firebase-ൽ എൻട്രി സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല.', 'error');
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [user?.uid, todayKey, todaySession?.status, showToast]
  );

  const canDeleteEntry = useCallback(() => true, []);

  const handleDeleteEntry = useCallback(
    async (entry: FishEntry) => {
      const colPath = getEntriesCollectionPath(APP_ID);
      try {
        await deleteDoc(doc(db, colPath, entry.id));
        showToast(`${entry.fishName} എൻട്രി മായ്ച്ചു.`, 'info');
      } catch (error) {
        buildFirestoreErrorInfo(error, OperationType.DELETE, `${colPath}/${entry.id}`);
        showToast('എൻട്രി മായ്ക്കാൻ കഴിഞ്ഞില്ല.', 'error');
      }
    },
    [showToast]
  );

  if (bootLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen relative overflow-x-clip bg-[#FFF8F2]">
      {/* Ambient soft orange/amber Liquid Glass blur blobs */}
      <div className="ambient-blob w-[26rem] h-[26rem] bg-orange-300/45 -top-32 -left-24" />
      <div className="ambient-blob w-[24rem] h-[24rem] bg-amber-200/55 top-40 -right-24" />
      <div className="ambient-blob w-[22rem] h-[22rem] bg-orange-200/40 bottom-0 left-1/3" />

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-30 glass-header">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Zone */}
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <BrandLogo className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl" />
            <div className="leading-tight">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap block">
                FISHERMAN
              </span>
              <span className="text-[11px] font-semibold text-orange-600 whitespace-nowrap block">
                ഡ്രൈവർ എൻട്രി
              </span>
            </div>
          </div>

          {/* Read-only Session Status Badge */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 ${
              isTodayClosed
                ? 'bg-rose-100/90 text-rose-700'
                : 'bg-emerald-100/90 text-emerald-700'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isTodayClosed ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
            {isTodayClosed ? 'ക്ലോസ്ഡ്' : 'ഓപ്പൺ'}
          </span>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {/* Live Firestore connection/permission error notice */}
        {syncError && (
          <div
            role="alert"
            className="glass-card rounded-2xl px-4 py-3.5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-rose-200 bg-rose-50/90 text-xs text-rose-800"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{syncError}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSyncError(null);
                  setRetryKey((k) => k + 1);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-700 font-semibold flex items-center gap-1.5 hover:bg-rose-100/60 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>വീണ്ടും</span>
              </button>
              {!user && syncError.includes('അനുമതിയില്ല') && (
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold flex items-center gap-1.5 hover:brightness-105 transition cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>ലോഗിൻ</span>
                </button>
              )}
            </div>
          </div>
        )}

        <DriverView
          todayKey={todayKey}
          entries={entries}
          session={todaySession}
          submitting={submitting}
          onAddEntry={handleAddEntry}
          onDeleteEntry={handleDeleteEntry}
          canDeleteEntry={canDeleteEntry}
        />
      </main>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm animate-fade-scale"
        >
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-xl flex items-center gap-2.5 text-sm font-semibold ${
              toast.tone === 'success'
                ? 'bg-slate-900/95 text-white border-slate-700'
                : toast.tone === 'error'
                ? 'bg-rose-600/95 text-white border-rose-500'
                : 'bg-white/95 text-slate-900 border-orange-200'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-orange-400" />
            )}
            <span className="leading-snug">{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FishermanDriverApp />
    </ErrorBoundary>
  );
}
