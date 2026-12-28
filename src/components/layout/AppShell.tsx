import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { CommandPalette } from '@/features/intelligence/components/CommandPalette';

export interface AppShellProps extends PropsWithChildren {
  mainClassName?: string;
}

const defaultMainClassName = 'flex flex-1 items-center justify-center px-5 py-12 sm:px-8 sm:py-16';
const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-control px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-muted hover:text-ink'}`;

export function AppShell({ children, mainClassName = defaultMainClassName }: AppShellProps) {
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 h-header shrink-0 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-full w-full max-w-page items-center gap-2 px-5 sm:px-8">
          <NavLink className="mr-2 text-lg font-semibold tracking-widest text-ink" to="/dashboard">ILMORA</NavLink>
          <nav aria-label="Primary" className="flex items-center gap-1 overflow-x-auto">
            <NavLink className={navClass} to="/dashboard">Dashboard</NavLink>
            <NavLink className={navClass} to="/semesters">Academics</NavLink>
            <NavLink className={navClass} to="/matters">What matters</NavLink>
            <NavLink className={navClass} to="/roadmap">Roadmap</NavLink>
            <NavLink className={navClass} to="/journal">Daily Notes</NavLink>
            <NavLink className={navClass} to="/drive">Drive</NavLink>
          </nav>
          <span className="ml-auto hidden items-center gap-1.5 rounded-control border border-line px-2.5 py-1.5 text-xs text-muted sm:inline-flex">
            Search <kbd className="font-sans font-semibold text-ink">Ctrl K</kbd>
          </span>
          {signedIn && (
            <button
              className="rounded-control px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface-muted hover:text-ink"
              onClick={() => { void supabase?.auth.signOut().then(() => navigate('/')); }}
              type="button"
            >
              Sign out
            </button>
          )}
        </div>
      </header>
      <main className={mainClassName}>{children}</main>
      <CommandPalette />
    </div>
  );
}
