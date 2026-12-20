import { initializeApp, getApps } from "firebase/app";
import {
  doc,
  getDoc,
  getFirestore,
  increment,
  serverTimestamp,
  setDoc,
} from "firebase/firestore/lite";

const firebaseConfig = {
  apiKey: "AIzaSyBmS8ew-QT_W35EsRpR1OLwcmAY_ZdMDhI",
  authDomain: "gencsaha-64d5d.firebaseapp.com",
  projectId: "gencsaha-64d5d",
  storageBucket: "gencsaha-64d5d.firebasestorage.app",
  messagingSenderId: "720590180396",
  appId: "1:720590180396:web:89571d3fe379f017164189",
  measurementId: "G-HCM6D90VY7",
};

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app);

const VISIT_SESSION_KEY = "gencsaha:visit_counted:v1";
const VISIT_CACHE_KEY = "gencsaha:visit_count_cache:v1";

let inFlightVisitPromise: Promise<number | null> | null = null;

function readCachedCount(): number | null {
  try {
    const raw = sessionStorage.getItem(VISIT_CACHE_KEY);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedCount(count: number): void {
  try {
    sessionStorage.setItem(VISIT_CACHE_KEY, String(count));
  } catch {
    // Ignore storage errors
  }
}

function isVisitCountedInSession(): boolean {
  try {
    return sessionStorage.getItem(VISIT_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markVisitCountedInSession(): void {
  try {
    sessionStorage.setItem(VISIT_SESSION_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

export function getCachedVisitCount(): number | null {
  return readCachedCount();
}

/**
 * Increments `/stats/visits` at most once per browser session, then returns
 * the current total visit count. Fails silently and returns null if offline
 * or blocked.
 */
export function trackAndFetchVisitCount(): Promise<number | null> {
  if (inFlightVisitPromise) return inFlightVisitPromise;

  inFlightVisitPromise = (async () => {
    try {
      const visitsRef = doc(db, "stats", "visits");

      if (!isVisitCountedInSession()) {
        await setDoc(
          visitsRef,
          {
            count: increment(1),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        markVisitCountedInSession();
      }

      const snap = await getDoc(visitsRef);
      if (snap.exists()) {
        const count = snap.data()?.count;
        if (typeof count === "number" && Number.isFinite(count)) {
          writeCachedCount(count);
          return count;
        }
      }
      return readCachedCount();
    } catch {
      return readCachedCount();
    }
  })();

  return inFlightVisitPromise;
}
