'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AgeTier,
  defaultThemeForAgeTier,
  ParentalConsentStatus,
  PublicUserProfile,
  UiTheme,
} from '@steamverse/shared';
import { apiFetch } from '@/lib/api';

export interface ActiveUser extends PublicUserProfile {
  parentalConsentStatus: ParentalConsentStatus;
}

interface AppContextValue {
  theme: UiTheme;
  setTheme: (t: UiTheme) => void;
  ageTier: AgeTier;
  setAgeTier: (tier: AgeTier) => void;
  user: ActiveUser | null;
  devUsers: ActiveUser[];
  selectUser: (userId: string | null) => void;
  refreshUser: () => Promise<void>;
  bumpXpLocal: (xpDelta: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const FALLBACK_DEV_USERS: ActiveUser[] = [
  {
    id: 'user-creator-han',
    displayName: 'Gia Hân (12 tuổi)',
    role: 'learner',
    ageTier: 'creator',
    uiTheme: 'playful',
    parentalConsentStatus: 'verified',
    xpTotal: 420,
    streakDays: 5,
  },
  {
    id: 'user-explorer-khoi',
    displayName: 'Minh Khôi (8 tuổi)',
    role: 'learner',
    ageTier: 'explorer',
    uiTheme: 'playful',
    parentalConsentStatus: 'pending',
    xpTotal: 150,
    streakDays: 3,
  },
  {
    id: 'user-innovator-vy',
    displayName: 'Thảo Vy (18+ Innovator)',
    role: 'learner',
    ageTier: 'innovator',
    uiTheme: 'pro',
    parentalConsentStatus: 'not_required',
    xpTotal: 680,
    streakDays: 8,
  },
  {
    id: 'user-teacher-nam',
    displayName: 'Thầy Hoàng Nam (Giáo viên)',
    role: 'educator',
    ageTier: 'innovator',
    uiTheme: 'pro',
    parentalConsentStatus: 'not_required',
    xpTotal: 1250,
    streakDays: 14,
  },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<UiTheme>('playful');
  const [ageTier, setAgeTierState] = useState<AgeTier>('creator');
  const [devUsers, setDevUsers] = useState<ActiveUser[]>(FALLBACK_DEV_USERS);
  const [user, setUser] = useState<ActiveUser | null>(FALLBACK_DEV_USERS[0]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    apiFetch<{ users: ActiveUser[] }>('/api/v1/auth/dev-users').then((res) => {
      if (res.ok && res.data?.users?.length) {
        setDevUsers(res.data.users);
        const defaultUser = res.data.users.find((u) => u.id === 'user-creator-han') ?? res.data.users[0];
        setUser(defaultUser);
        setThemeState(defaultUser.uiTheme);
        setAgeTierState(defaultUser.ageTier);
      }
    });
  }, []);

  const setTheme = (t: UiTheme) => setThemeState(t);

  const setAgeTier = (tier: AgeTier) => {
    setAgeTierState(tier);
    setThemeState(defaultThemeForAgeTier(tier));
  };

  const selectUser = (userId: string | null) => {
    if (!userId) {
      setUser(null);
      return;
    }
    const found = devUsers.find((u) => u.id === userId) ?? null;
    setUser(found);
    if (found) {
      setAgeTierState(found.ageTier);
      setThemeState(found.uiTheme);
    }
  };

  const refreshUser = async () => {
    if (!user) return;
    const res = await apiFetch<{ user: ActiveUser }>('/api/v1/auth/sync', {
      method: 'POST',
      userId: user.id,
    });
    if (res.ok && res.data?.user) {
      setUser(res.data.user);
    }
  };

  const bumpXpLocal = (xpDelta: number) => {
    if (!xpDelta) return;
    setUser((prev) => (prev ? { ...prev, xpTotal: prev.xpTotal + xpDelta } : prev));
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        ageTier,
        setAgeTier,
        user,
        devUsers,
        selectUser,
        refreshUser,
        bumpXpLocal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
