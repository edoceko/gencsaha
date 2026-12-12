import { create } from "zustand";
import { getKasimpasaDefaultFavoriteKeys } from "../lib/selectors";
import type { SharePayload } from "../lib/share";
import type {
  BottomNavTab,
  DatasetSnapshot,
  DetailSubTab,
} from "../types/gencsaha";

const FAVORITES_STORAGE_KEY = "gencsaha:favorites:v1";
const NOTIFICATIONS_READ_KEY = "gencsaha:notifications_read:v1";

function loadSavedFavorites(): string[] | null {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function persistFavorites(keys: string[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // Ignore storage quota errors
  }
}

export interface SelectedTeamRef {
  teamId: string;
  groupId?: string;
  initialSubTab?: DetailSubTab;
  highlightMatchId?: string;
}

interface AppState {
  snapshot: DatasetSnapshot | null;
  loading: boolean;
  error: string | null;
  lastSyncedAt: string | null;
  notificationsRead: boolean;

  bottomTab: BottomNavTab;
  favoriteKeys: string[];
  selectedTeamRef: SelectedTeamRef | null;
  activeShare: SharePayload | null;

  loadSnapshot: (options?: { forceRevalidate?: boolean }) => Promise<void>;
  markNotificationsRead: () => void;
  setBottomTab: (tab: BottomNavTab) => void;
  toggleFavorite: (teamId: string, groupId: string) => void;
  resetKasimpasaFavorites: () => void;
  clearFavorites: () => void;
  openTeamDetail: (
    teamId: string,
    groupId?: string,
    options?: { initialSubTab?: DetailSubTab; highlightMatchId?: string }
  ) => void;
  closeTeamDetail: () => void;
  openShare: (payload: SharePayload) => void;
  closeShare: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  snapshot: null,
  loading: false,
  error: null,
  lastSyncedAt: null,
  notificationsRead: false,

  bottomTab: "HOME",
  favoriteKeys: loadSavedFavorites() ?? [],
  selectedTeamRef: null,
  activeShare: null,

  loadSnapshot: async (options) => {
    set({ loading: true, error: null });
    try {
      const bust = options?.forceRevalidate ? `?t=${Date.now()}` : "";
      const res = await fetch(`/data/snapshot.json${bust}`, {
        cache: options?.forceRevalidate ? "no-store" : "default",
      });
      if (!res.ok) {
        throw new Error(`TFF verisi yüklenemedi (HTTP ${res.status})`);
      }
      const data = (await res.json()) as DatasetSnapshot;

      const savedFavs = loadSavedFavorites();
      const nextFavs =
        savedFavs !== null ? savedFavs : getKasimpasaDefaultFavoriteKeys(data);
      if (savedFavs === null) {
        persistFavorites(nextFavs);
      }

      let notifRead = false;
      try {
        notifRead = localStorage.getItem(NOTIFICATIONS_READ_KEY) === data.generated_at;
      } catch {
        notifRead = false;
      }

      set({
        snapshot: data,
        loading: false,
        error: null,
        lastSyncedAt: new Date().toISOString(),
        favoriteKeys: nextFavs,
        notificationsRead: notifRead,
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Bilinmeyen veri hatası",
      });
    }
  },

  markNotificationsRead: () => {
    const gen = get().snapshot?.generated_at;
    try {
      if (gen) localStorage.setItem(NOTIFICATIONS_READ_KEY, gen);
    } catch {
      // ignore
    }
    set({ notificationsRead: true });
  },

  setBottomTab: (tab) => set({ bottomTab: tab, selectedTeamRef: null }),

  toggleFavorite: (teamId, groupId) => {
    const key = `${teamId}::${groupId}`;
    const current = get().favoriteKeys;
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];
    persistFavorites(next);
    set({ favoriteKeys: next });
  },

  resetKasimpasaFavorites: () => {
    const snap = get().snapshot;
    if (!snap) return;
    const defaults = getKasimpasaDefaultFavoriteKeys(snap);
    persistFavorites(defaults);
    set({ favoriteKeys: defaults });
  },

  clearFavorites: () => {
    persistFavorites([]);
    set({ favoriteKeys: [] });
  },

  openTeamDetail: (teamId, groupId, options) =>
    set({
      selectedTeamRef: {
        teamId,
        groupId,
        initialSubTab: options?.initialSubTab,
        highlightMatchId: options?.highlightMatchId,
      },
    }),

  closeTeamDetail: () => set({ selectedTeamRef: null }),

  openShare: (payload) => set({ activeShare: payload }),
  closeShare: () => set({ activeShare: null }),
}));
