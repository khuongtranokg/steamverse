'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Flame, Code2, Compass, Users, GraduationCap, PlaySquare } from 'lucide-react';
import { useApp } from './AppProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Khám phá', icon: Compass },
  { href: '/explore/algorithms', label: 'Thuật toán', icon: PlaySquare },
  { href: '/create/playground', label: 'Playground 5 Bước', icon: Code2 },
  { href: '/create/slime', label: 'Slime 9:16', icon: Sparkles },
  { href: '/classroom', label: 'Lớp học', icon: GraduationCap },
  { href: '/community', label: 'Cộng đồng', icon: Users },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, setTheme, user, devUsers, selectUser } = useApp();

  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-md"
      style={{
        background: 'var(--bg-surface)',
        borderBottom: 'var(--border-width) solid var(--border-color)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Zone 1: Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-base font-extrabold text-white"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--secondary))' }}
          >
            S
          </div>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight">STEAMVERSE</div>
            <div className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {theme === 'playful' ? 'Playful Studio • 6–13t' : 'Pro Workspace • 14+/18+'}
            </div>
          </div>
        </Link>

        {/* Zone 2: Primary Navigation (No dense LMS sidebar) */}
        <nav
          className="flex flex-wrap items-center gap-1 p-1"
          style={{ background: 'var(--bg-subtle)', borderRadius: 'var(--radius-btn)' }}
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition-all sm:text-sm"
                style={{
                  borderRadius: 'calc(var(--radius-btn) - 4px)',
                  background: active ? 'var(--bg-surface)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: active ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Persona Switcher + XP */}
        <div className="flex items-center gap-2">
          <div
            className="flex rounded-full p-0.5 text-[11px] font-bold"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
          >
            <button
              type="button"
              onClick={() => setTheme('playful')}
              className="rounded-full px-2.5 py-1 transition"
              style={{
                background: theme === 'playful' ? 'var(--accent)' : 'transparent',
                color: theme === 'playful' ? '#fff' : 'var(--text-secondary)',
              }}
            >
              Playful
            </button>
            <button
              type="button"
              onClick={() => setTheme('pro')}
              className="rounded-full px-2.5 py-1 transition"
              style={{
                background: theme === 'pro' ? 'var(--accent)' : 'transparent',
                color: theme === 'pro' ? '#fff' : 'var(--text-secondary)',
              }}
            >
              Pro 18+
            </button>
          </div>

          <select
            aria-label="Chuyển tài khoản trải nghiệm"
            value={user?.id ?? 'guest'}
            onChange={(e) => selectUser(e.target.value === 'guest' ? null : e.target.value)}
            className="rounded-lg px-2 py-1 text-xs font-semibold outline-none"
            style={{
              background: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
          >
            <option value="guest">Khách (Guest)</option>
            {devUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName}
              </option>
            ))}
          </select>

          {user && (
            <div
              className="font-mono-num flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{user.xpTotal} XP</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
