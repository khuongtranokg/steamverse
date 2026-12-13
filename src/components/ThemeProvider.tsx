'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AlgoSlug, MarketingEventType } from '@/lib/automation/contracts';

export type UiTheme = 'playful' | 'pro';

interface ThemeContextValue {
  theme: UiTheme;
  setTheme: (t: UiTheme) => void;
  anonSessionId: string;
  trackEvent: (params: {
    algoSlug: AlgoSlug;
    eventType: MarketingEventType;
    jobId?: string | null;
    utmSource?: string | null;
    metadata?: { durationMs?: number; stepsCount?: number; mode?: 'learn' | 'race' | 'debug'; lang?: 'py' | 'js' };
  }) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getOrCreateAnonSession(): string {
  if (typeof window === 'undefined') return 'anon_ssr_session';
  const existing = window.sessionStorage.getItem('sv_anon_session');
  if (existing) return existing;
  const fresh = `anon_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36).slice(-4)}`;
  window.sessionStorage.setItem('sv_anon_session', fresh);
  return fresh;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<UiTheme>('playful');
  const [anonSessionId, setAnonSessionId] = useState('anon_init_session');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    setAnonSessionId(getOrCreateAnonSession());
  }, []);

  const trackEvent: ThemeContextValue['trackEvent'] = (params) => {
    const sid = anonSessionId === 'anon_init_session' ? getOrCreateAnonSession() : anonSessionId;
    fetch('/api/marketing/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId: params.jobId || undefined,
        algoSlug: params.algoSlug,
        anonSessionId: sid,
        utmSource: params.utmSource || 'direct',
        utmMedium: 'short_video',
        eventType: params.eventType,
        metadata: params.metadata ?? {},
      }),
    }).catch(() => {});
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, anonSessionId, trackEvent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
