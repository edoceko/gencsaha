import { create } from "zustand";
import {
  fetchLiveTffPatch,
  mergeLivePatchIntoSnapshot,
} from "../lib/liveSync";
import {
  getKasimpasaDefaultFavoriteKeys,
  sanitizeDevelopmentSnapshot,
} from "../lib/selectors";
import type { SharePayload } from "../lib/share";
import type {
  BottomNavTab,
  CascadeFilterState,
  CategoryCode,
  DatasetSnapshot,
  ScopeFilter,
} from "../types/gencsaha";

const FAVORITES_STORAGE_KEY = "gencsaha:favorites:v3";
const NOTIFICATIONS_READ_KEY = "gencsaha:notifications_read:v3";
const NAV_STATE_STORAGE_KEY = "gencsaha:nav:v3";

const VALID_BOTTOM_TABS: readonly BottomNavTab[] = [
  "HOME",
  "FAVORITES",
  "SEARCH",
  "FIXTURE",
];
const VALID_SUB_TABS: readonly DetailSubTab[] = [
  "OVERVIEW",
  "MATCHES",
  "STANDINGS",
  "HISTORY",
];

interface PersistedNavState {
  bottomTab: BottomNavTab;
  selectedTeamRef: SelectedTeamRef | null;
}

interface HistoryNavState extends PersistedNavState {
  gencsahaNav: true;
  navIndex: number;
}

function sanitizeSelectedTeamRef(raw: unknown): SelectedTeamRef | null {
  if (!raw || typeof raw !== "object") return null;
  const ref = raw as Partial<SelectedTeamRef>;
  if (typeof ref.teamId !== "string" || ref.teamId.length === 0) return null;
  return {
    teamId: ref.teamId,
    groupId: typeof ref.groupId === "string" ? ref.groupId : undefined,
    initialSubTab:
      ref.initialSubTab && VALID_SUB_TABS.includes(ref.initialSubTab)
        ? ref.initialSubTab
        : undefined,
    highlightMatchId:
      typeof ref.highlightMatchId === "string"
        ? ref.highlightMatchId
        : undefined,
  };
}

function getCurrentHistoryNavState(): HistoryNavState | null {
  try {
    const st = window.history.state as Partial<HistoryNavState> | null;
    if (st && st.gencsahaNav === true && typeof st.navIndex === "number") {
      return {
        gencsahaNav: true,
        navIndex: st.navIndex,
        bottomTab:
          st.bottomTab && VALID_BOTTOM_TABS.includes(st.bottomTab)
            ? st.bottomTab
            : "HOME",
        selectedTeamRef: sanitizeSelectedTeamRef(st.selectedTeamRef),
      };
    }
  } catch {
    // Ignore history access errors
  }
  return null;
}

function pushHistoryNav(
  bottomTab: BottomNavTab,
  selectedTeamRef: SelectedTeamRef | null
): void {
  try {
    const cur = getCurrentHistoryNavState();
    const nextState: HistoryNavState = {
      gencsahaNav: true,
      navIndex: (cur?.navIndex ?? 0) + 1,
      bottomTab,
      selectedTeamRef,
    };
    window.history.pushState(nextState, "");
  } catch {
    // Ignore history errors
  }
}

function replaceHistoryNav(
  bottomTab: BottomNavTab,
  selectedTeamRef: SelectedTeamRef | null,
  navIndexOverride?: number
): void {
  try {
    const cur = getCurrentHistoryNavState();
    const nextState: HistoryNavState = {
      gencsahaNav: true,
      navIndex: navIndexOverride ?? cur?.navIndex ?? 0,
      bottomTab,
      selectedTeamRef,
    };
    window.history.replaceState(nextState, "");
  } catch {
    // Ignore history errors
  }
}

function loadSavedNavState(): PersistedNavState {
  try {
    const raw = sessionStorage.getItem(NAV_STATE_STORAGE_KEY);
    if (!raw) return { bottomTab: "HOME", selectedTeamRef: null };
    const parsed = JSON.parse(raw) as Partial<PersistedNavState>;
    const bottomTab =
      parsed.bottomTab && VALID_BOTTOM_TABS.includes(parsed.bottomTab)
        ? parsed.bottomTab
        : "HOME";
    const ref = parsed.selectedTeamRef;
    const selectedTeamRef: SelectedTeamRef | null =
      ref && typeof ref.teamId === "string" && ref.teamId.length > 0
        ? {
            teamId: ref.teamId,
            groupId: typeof ref.groupId === "string" ? ref.groupId : undefined,
            initialSubTab:
              ref.initialSubTab && VALID_SUB_TABS.includes(ref.initialSubTab)
                ? ref.initialSubTab
                : undefined,
            highlightMatchId:
              typeof ref.highlightMatchId === "string"
                ? ref.highlightMatchId
                : undefined,
          }
        : null;
    return { bottomTab, selectedTeamRef };
  } catch {
    return { bottomTab: "HOME", selectedTeamRef: null };
  }
}

function persistNavState(state: PersistedNavState): void {
  try {
    sessionStorage.setItem(NAV_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function loadSavedFavorites(): string[] | null {
  try {
    localStorage.removeItem("gencsaha:favorites:v1");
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
    // Ignore storage quota / privacy mode errors
  }
}

function getNotificationsFingerprint(snapshot: DatasetSnapshot | null): string {
  if (!snapshot) return "";
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const minTs = startOfToday.getTime();
  return snapshot.matches
    .filter((m) => {
      if (m.status !== "SCHEDULED" || !m.scheduled_at || !m.is_kasimpasa_match) {
        return false;
      }
      const ts = Date.parse(m.scheduled_at);
      return !Number.isNaN(ts) && ts >= minTs;
    })
    .sort(
      (a, b) =>
        Date.parse(a.scheduled_at as string) -
        Date.parse(b.scheduled_at as string)
    )
    .slice(0, 6)
    .map((m) => `${m.id}@${m.scheduled_at}`)
    .join("|");
}

function loadNotificationsRead(fingerprint?: string): boolean {
  try {
    const saved = localStorage.getItem(NOTIFICATIONS_READ_KEY);
    if (!saved) return false;
    return fingerprint ? saved === fingerprint : true;
  } catch {
    return false;
  }
}

export type DetailSubTab = "OVERVIEW" | "MATCHES" | "STANDINGS" | "HISTORY";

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
  filterMode: "CASCADE" | "SEARCH";
  filters: CascadeFilterState;
  favoriteKeys: string[];
  selectedTeamRef: SelectedTeamRef | null;
  activeShare: SharePayload | null;

  loadSnapshot: (options?: { forceRevalidate?: boolean }) => Promise<void>;
  markNotificationsRead: () => void;
  setBottomTab: (tab: BottomNavTab) => void;
  setFilterMode: (mode: "CASCADE" | "SEARCH") => void;
  setScope: (scope: ScopeFilter) => void;
  setProvince: (province: string) => void;
  setCategoryCode: (code: CategoryCode | "ALL") => void;
  setGroupId: (groupId: string | "ALL") => void;
  setQuery: (query: string) => void;
  resetFilters: () => void;
  resetKasimpasaFavorites: () => void;
  clearFavorites: () => void;
  toggleFavorite: (teamId: string, groupId: string) => void;
  openTeamDetail: (
    teamId: string,
    groupId?: string,
    options?: { initialSubTab?: DetailSubTab; highlightMatchId?: string }
  ) => void;
  updateTeamDetailState: (patch: {
    groupId?: string;
    initialSubTab?: DetailSubTab;
    highlightMatchId?: string;
  }) => void;
  closeTeamDetail: () => void;
  initHistoryNavigation: () => void;
  syncFromHistoryState: (rawState: unknown) => void;
  openShare: (payload: SharePayload) => void;
  closeShare: () => void;
}

const DEFAULT_FILTERS: CascadeFilterState = {
  scope: "ALL",
  province: "ALL",
  categoryCode: "ALL",
  groupId: "ALL",
  query: "",
};

const INITIAL_NAV_STATE = loadSavedNavState();

export const useAppStore = create<AppState>((set, get) => ({
  snapshot: null,
  loading: false,
  error: null,
  lastSyncedAt: null,
  notificationsRead: false,

  bottomTab: INITIAL_NAV_STATE.bottomTab,
  filterMode: "SEARCH",
  filters: { ...DEFAULT_FILTERS },
  favoriteKeys: [],
  selectedTeamRef: INITIAL_NAV_STATE.selectedTeamRef,
  activeShare: null,

  loadSnapshot: async (options) => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const cacheMode: RequestCache = options?.forceRevalidate
        ? "no-cache"
        : "default";
      const bust = options?.forceRevalidate ? `?t=${Date.now()}` : "";
      const resp = await fetch(`/data/snapshot.json${bust}`, {
        cache: cacheMode,
      });
      if (!resp.ok) {
        throw new Error(`TFF verisi yüklenemedi (HTTP ${resp.status})`);
      }
      const rawSnapshot = (await resp.json()) as DatasetSnapshot;
      let snapshot = sanitizeDevelopmentSnapshot(rawSnapshot);

      // On manual pull-to-refresh, wait for live TFF patch before completing
      if (options?.forceRevalidate) {
        const livePatch = await fetchLiveTffPatch(snapshot);
        if (livePatch) {
          snapshot = sanitizeDevelopmentSnapshot(
            mergeLivePatchIntoSnapshot(snapshot, livePatch)
          );
        }
      }

      const saved = loadSavedFavorites();
      const validSet = new Set(
        Object.entries(snapshot.standings_by_group).flatMap(([gid, rows]) =>
          rows.map((r) => `${r.team_id}::${gid}`)
        )
      );

      const favoriteKeys =
        saved !== null
          ? saved.filter((k) => validSet.has(k))
          : getKasimpasaDefaultFavoriteKeys(snapshot);
      if (saved === null) {
        persistFavorites(favoriteKeys);
      }

      const notificationsRead = loadNotificationsRead(
        getNotificationsFingerprint(snapshot)
      );

      set({
        snapshot,
        favoriteKeys,
        notificationsRead,
        lastSyncedAt: new Date().toISOString(),
        loading: false,
      });

      // On initial load, silently fetch live TFF patch in background so scores
      // stay fresh without delaying initial render
      if (!options?.forceRevalidate) {
        const baseSnapshot = snapshot;
        void fetchLiveTffPatch(baseSnapshot).then((livePatch) => {
          if (!livePatch) return;
          const current = get().snapshot;
          if (!current) return;
          const merged = sanitizeDevelopmentSnapshot(
            mergeLivePatchIntoSnapshot(current, livePatch)
          );
          set({
            snapshot: merged,
            lastSyncedAt: new Date().toISOString(),
          });
        });
      }
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Bilinmeyen veri hatası",
        loading: false,
      });
    }
  },

  markNotificationsRead: () => {
    const fp = getNotificationsFingerprint(get().snapshot) || "read";
    try {
      localStorage.setItem(NOTIFICATIONS_READ_KEY, fp);
    } catch {
      // Ignore storage errors
    }
    set({ notificationsRead: true });
  },

  setBottomTab: (bottomTab) => {
    const cur = get();
    if (cur.bottomTab === bottomTab && cur.selectedTeamRef === null) return;
    pushHistoryNav(bottomTab, null);
    persistNavState({ bottomTab, selectedTeamRef: null });
    set({ bottomTab, selectedTeamRef: null });
  },
  setFilterMode: (filterMode) => set({ filterMode }),

  setScope: (scope) =>
    set((state) => ({ filters: { ...state.filters, scope } })),

  setProvince: (province) =>
    set((state) => ({
      filters: {
        ...state.filters,
        province,
        categoryCode: "ALL",
        groupId: "ALL",
      },
    })),

  setCategoryCode: (categoryCode) =>
    set((state) => ({
      filters: { ...state.filters, categoryCode, groupId: "ALL" },
    })),

  setGroupId: (groupId) =>
    set((state) => ({ filters: { ...state.filters, groupId } })),

  setQuery: (query) =>
    set((state) => ({ filters: { ...state.filters, query } })),

  resetFilters: () =>
    set({
      filters: { ...DEFAULT_FILTERS },
    }),

  resetKasimpasaFavorites: () => {
    const snap = get().snapshot;
    if (!snap) return;
    const defaults = getKasimpasaDefaultFavoriteKeys(snap);
    persistFavorites(defaults);
    set({ favoriteKeys: defaults });
  },

  clearFavorites: () => {
    persistFavorites([]);
    set({
      favoriteKeys: [],
    });
  },

  toggleFavorite: (teamId, groupId) => {
    const key = `${teamId}::${groupId}`;
    const current = get().favoriteKeys;
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];
    persistFavorites(next);
    set({ favoriteKeys: next });
  },

  openTeamDetail: (teamId, groupId, options) => {
    const selectedTeamRef: SelectedTeamRef = {
      teamId,
      groupId,
      initialSubTab: options?.initialSubTab,
      highlightMatchId: options?.highlightMatchId,
    };
    const bottomTab = get().bottomTab;
    pushHistoryNav(bottomTab, selectedTeamRef);
    persistNavState({ bottomTab, selectedTeamRef });
    set({ selectedTeamRef });
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  updateTeamDetailState: (patch) => {
    const current = get().selectedTeamRef;
    if (!current) return;
    const selectedTeamRef: SelectedTeamRef = {
      ...current,
      ...patch,
      highlightMatchId:
        "highlightMatchId" in patch ? patch.highlightMatchId : undefined,
    };
    const bottomTab = get().bottomTab;
    replaceHistoryNav(bottomTab, selectedTeamRef);
    persistNavState({ bottomTab, selectedTeamRef });
    set({ selectedTeamRef });
  },

  closeTeamDetail: () => {
    const curHistory = getCurrentHistoryNavState();
    if (curHistory && curHistory.navIndex > 0) {
      window.history.back();
      return;
    }
    const bottomTab = get().bottomTab;
    replaceHistoryNav(bottomTab, null, 0);
    persistNavState({ bottomTab, selectedTeamRef: null });
    set({ selectedTeamRef: null });
  },

  initHistoryNavigation: () => {
    const existing = getCurrentHistoryNavState();
    if (existing) {
      persistNavState({
        bottomTab: existing.bottomTab,
        selectedTeamRef: existing.selectedTeamRef,
      });
      set({
        bottomTab: existing.bottomTab,
        selectedTeamRef: existing.selectedTeamRef,
      });
      return;
    }

    const { bottomTab, selectedTeamRef } = get();
    if (selectedTeamRef) {
      replaceHistoryNav(bottomTab, null, 0);
      pushHistoryNav(bottomTab, selectedTeamRef);
    } else if (bottomTab !== "HOME") {
      replaceHistoryNav("HOME", null, 0);
      pushHistoryNav(bottomTab, null);
    } else {
      replaceHistoryNav("HOME", null, 0);
    }
  },

  syncFromHistoryState: (rawState) => {
    const st = rawState as Partial<HistoryNavState> | null;
    if (st && st.gencsahaNav === true) {
      const bottomTab =
        st.bottomTab && VALID_BOTTOM_TABS.includes(st.bottomTab)
          ? st.bottomTab
          : "HOME";
      const selectedTeamRef = sanitizeSelectedTeamRef(st.selectedTeamRef);
      persistNavState({ bottomTab, selectedTeamRef });
      set({ bottomTab, selectedTeamRef, activeShare: null });
      return;
    }
    persistNavState({ bottomTab: "HOME", selectedTeamRef: null });
    set({ bottomTab: "HOME", selectedTeamRef: null, activeShare: null });
  },

  openShare: (activeShare) => set({ activeShare }),

  closeShare: () => set({ activeShare: null }),
}));
