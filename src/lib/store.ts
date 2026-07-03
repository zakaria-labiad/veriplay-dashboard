import { useSyncExternalStore } from "react";

import { DEFAULT_LOCALE, normalizeLocale, type AppLocale } from "@/i18n/config";
import type { User } from "@/types/users.types";

export type { User } from "@/types/users.types";
export type UserPermissions = string[];

interface AppState {
  user: User | null;
  permissions: UserPermissions | null;
  locale: AppLocale;
  setUser: (user: User | null) => void;
  setPermissions: (permissions: UserPermissions | null) => void;
  setLocale: (locale: AppLocale) => void;
  clearAll: () => void;
}

type PersistedState = Pick<AppState, "user" | "permissions" | "locale">;
type Listener = () => void;

const STORE_KEY = "app-store";
const listeners = new Set<Listener>();

function readPersistedState(): Partial<PersistedState> {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const rawValue = window.localStorage.getItem(STORE_KEY);
    if (!rawValue) {
      return {};
    }

    const parsed = JSON.parse(rawValue) as any;
    const state = (parsed?.state ?? parsed) as Partial<PersistedState>;

    return {
      user: state?.user ?? null,
      permissions: state?.permissions ?? null,
      locale: normalizeLocale(state?.locale)
    };
  } catch {
    return {};
  }
}

function persistState() {
  if (typeof window === "undefined") {
    return;
  }

  const persisted: PersistedState = {
    user: state.user,
    permissions: state.permissions,
    locale: state.locale
  };

  window.localStorage.setItem(STORE_KEY, JSON.stringify({ state: persisted }));
}

function emit() {
  persistState();
  listeners.forEach((listener) => listener());
}

const persistedState = readPersistedState();

let state: AppState = {
  user: persistedState.user ?? null,
  permissions: persistedState.permissions ?? null,
  locale: persistedState.locale ?? DEFAULT_LOCALE,
  setUser: (user) => {
    state = { ...state, user };
    emit();
  },
  setPermissions: (permissions) => {
    state = { ...state, permissions };
    emit();
  },
  setLocale: (locale) => {
    state = { ...state, locale: normalizeLocale(locale) };
    emit();
  },
  clearAll: () => {
    state = { ...state, user: null, permissions: null, locale: DEFAULT_LOCALE };
    emit();
  }
};

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(getSnapshot()),
    () => selector(getSnapshot())
  );
}

export function getAppState() {
  return state;
}
