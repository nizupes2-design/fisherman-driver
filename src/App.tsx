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
  LogOut,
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
  db,
  getEntriesCollectionPath,
  getSessionsCollectionPath,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  loadDemoEntries,
  loadDemoSessions,
  loadLastDriverName,
  saveDemoEntries,
  saveLastDriverName,
} from './lib/storage';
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
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [bootLoading, setBootLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [driverName, setDriverName] = useState<string>(() => loadLastDriverName());

  const [entries, setEntries] = useState<FishEntry[]>([]);
  const [todaySession, setTodaySession] = useState<FishSession | null>(null);
  const [firestoreOnline, setFirestoreOnline] = useState(isFirebaseConfigured);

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

  // Startup connection check & Auth state listener
  useEffect(() => {
    let active = true;
    const minSplash = window.setTimeout(() => {
      if (active) setBootLoading(false);
    }, 550);

    if (!isFirebaseConfigured || !auth || !db) {
      setFirestoreOnline(false);
      setAuthReady(true);
      return () => {
        active = false;
        window.clearTimeout(minSplash);
      };
    }

    void testConnection().then((ok) => {
      if (active) setFirestoreOnline(ok);
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
    });

    return () => {
      active = false;
      window.clearTimeout(minSplash);
      unsub();
    };
  }, []);

  // Active data mode: real-time Firestore when authenticated, localStorage Demo Mode otherwise
  const isLiveMode = Boolean(authReady && user && db && firestoreOnline);

  // Load demo data when not signed into Firebase
  useEffect(() => {
    if (!authReady || isLiveMode) return;
    setEntries(loadDemoEntries());
    const demoSessions = loadDemoSessions();
    setTodaySession(demoSessions[todayKey] ?? null);
  }, [authReady, isLiveMode, todayKey]);

  // Real-time Firestore listener for driver's fish_entries
  useEffect(() => {
    if (!isLiveMode || !db || !user) return;
    const colPath = getEntriesCollectionPath(APP_ID);
    const liveQuery = query(
      collection(db, colPath),
      where('createdByUid', '==', user.uid),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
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
            driverName: String(data.driverName ?? ''),
            createdByUid: String(data.createdByUid ?? ''),
            createdAtMs: toMs(data.createdAt) ?? Date.now(),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setEntries(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );

    return unsubscribe;
  }, [isLiveMode, user, todayKey]);

  // Real-time read-only listener for today's fish_sessions/{todayKey} status badge
  useEffect(() => {
    if (!isLiveMode || !db || !user) return;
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
        handleFirestoreError(error, OperationType.GET, todayDocPath);
      }
    );

    return unsubscribe;
  }, [isLiveMode, user, todayKey]);

  const isTodayClosed = todaySession?.status === 'closed';

  const handleDriverNameChange = useCallback((name: string) => {
    setDriverName(name);
    saveLastDriverName(name);
  }, []);

  const handleSignIn = async () => {
    if (!isFirebaseConfigured) {
      showToast('Firebase കോൺഫിഗറേഷൻ ലഭ്യമല്ല. ഡെമോ മോഡിൽ തുടരുക.', 'info');
      return;
    }
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast('വിജയകരമായി ലോഗിൻ ചെയ്തു.', 'success');
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      showToast('ലോഗിൻ ചെയ്യുന്നതിൽ പിശക് സംഭവിച്ചു. വീണ്ടും ശ്രമിക്കുക.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      showToast('ലോഗൗട്ട് ചെയ്തു. ഡെമോ മോഡിലേക്ക് മാറി.', 'info');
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
      driverName: string;
    }): Promise<boolean> => {
      if (todaySession?.status === 'closed') {
        showToast('ഇന്നത്തെ സെഷൻ ക്ലോസ് ചെയ്തതിനാൽ എൻട്രി ചേർക്കാനാവില്ല.', 'error');
        return false;
      }

      const cleanedFish = payload.fishName.trim().slice(0, VALIDATION_LIMITS.FISH_NAME_MAX);
      const cleanedDriver = payload.driverName.trim().slice(0, VALIDATION_LIMITS.DRIVER_NAME_MAX);
      const weight = Number(payload.weightKg);

      if (
        !cleanedFish ||
        !cleanedDriver ||
        !Number.isFinite(weight) ||
        weight <= 0 ||
        weight > VALIDATION_LIMITS.MAX_WEIGHT_KG
      ) {
        showToast('ദയവായി വിവരങ്ങൾ ശരിയാണോ എന്ന് പരിശോധിക്കുക.', 'error');
        return false;
      }

      const shop = SHOP_MAP[payload.shopId];
      const entryId = createEntryId(payload.shopId);

      setSubmitting(true);
      try {
        if (isLiveMode && db && user) {
          if (!user.emailVerified) {
            showToast('എൻട്രി ചേർക്കാൻ ഇമെയിൽ വെരിഫൈ ചെയ്ത അക്കൗണ്ട് ആവശ്യമാണ്.', 'error');
            return false;
          }
          const colPath = getEntriesCollectionPath(APP_ID);
          const docRef = doc(db, colPath, entryId);
          await setDoc(docRef, {
            id: entryId,
            date: todayKey,
            shopId: shop.id,
            shopName: shop.name.slice(0, VALIDATION_LIMITS.SHOP_NAME_MAX),
            entryType: payload.entryType,
            fishName: cleanedFish,
            weightKg: Math.round(weight * 100) / 100,
            driverName: cleanedDriver,
            createdByUid: user.uid,
            createdAt: serverTimestamp(),
          });
        } else {
          const newEntry: FishEntry = {
            id: entryId,
            date: todayKey,
            shopId: shop.id,
            shopName: shop.name,
            entryType: payload.entryType,
            fishName: cleanedFish,
            weightKg: Math.round(weight * 100) / 100,
            driverName: cleanedDriver,
            createdByUid: 'demo-user',
            createdAtMs: Date.now(),
          };
          setEntries((prev) => {
            const next = [newEntry, ...prev];
            saveDemoEntries(next);
            return next;
          });
        }

        showToast(`${shop.shortLabel}: ${cleanedFish} (${weight} kg) ചേർത്തു.`, 'success');
        return true;
      } catch (error) {
        if (isLiveMode) {
          handleFirestoreError(
            error,
            OperationType.CREATE,
            `${getEntriesCollectionPath(APP_ID)}/${entryId}`
          );
        }
        showToast('എൻട്രി സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല.', 'error');
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [isLiveMode, user, todayKey, todaySession?.status, showToast]
  );

  const canDeleteEntry = useCallback(
    (entry: FishEntry) => {
      if (!isLiveMode) return true;
      if (!user || !user.emailVerified) return false;
      return entry.createdByUid === user.uid;
    },
    [isLiveMode, user]
  );

  const handleDeleteEntry = useCallback(
    async (entry: FishEntry) => {
      if (isLiveMode && db && user) {
        const docPath = `${getEntriesCollectionPath(APP_ID)}/${entry.id}`;
        try {
          await deleteDoc(doc(db, getEntriesCollectionPath(APP_ID), entry.id));
          showToast(`${entry.fishName} എൻട്രി മായ്ച്ചു.`, 'info');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        }
      } else {
        setEntries((prev) => {
          const next = prev.filter((item) => item.id !== entry.id);
          saveDemoEntries(next);
          return next;
        });
        showToast(`${entry.fishName} എൻട്രി മായ്ച്ചു.`, 'info');
      }
    },
    [isLiveMode, user, showToast]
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

          {/* Read-only Session Status Badge & Account Zone */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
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

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={authBusy}
                title={user.email ?? 'ലോഗൗട്ട്'}
                aria-label="ലോഗൗട്ട് ചെയ്യുക"
                className="w-10 h-10 rounded-xl bg-white/85 border border-orange-100 text-slate-700 hover:text-orange-600 hover:bg-orange-50 flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={authBusy}
                aria-label="ഗൂഗിൾ വഴി ലോഗിൻ ചെയ്യുക"
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold shadow-sm hover:brightness-105 flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ലോഗിൻ</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {/* Subtle Demo Mode notice strip (only when not connected to live Firebase auth) */}
        {!isLiveMode && (
          <div className="glass-soft rounded-2xl px-4 py-2.5 mb-5 flex items-center justify-between gap-3 text-xs text-slate-700 border-orange-200/70">
            <p className="leading-snug">
              <span className="font-bold text-orange-700">ഡെമോ മോഡ്</span>
              <span className="text-slate-500"> · വിവരങ്ങൾ ഈ ഉപകരണത്തിൽ സൂക്ഷിക്കുന്നു. ലൈവ് സിങ്കിനായി ഗൂഗിൾ അക്കൗണ്ടിൽ ലോഗിൻ ചെയ്യുക.</span>
            </p>
            <button
              type="button"
              onClick={handleSignIn}
              disabled={authBusy}
              className="text-xs font-bold text-orange-600 hover:text-orange-700 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              ലോഗിൻ
            </button>
          </div>
        )}

        <DriverView
          todayKey={todayKey}
          entries={entries}
          session={todaySession}
          driverName={driverName}
          submitting={submitting}
          onDriverNameChange={handleDriverNameChange}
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
