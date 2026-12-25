'use client';

import Link from 'next/link';
import { UserButton } from '@clerk/nextjs';
import { useTheme } from 'next-themes';
import { dark } from '@clerk/ui/themes';
import { LogIn, ShieldCheck } from 'lucide-react';
import { useAccount } from './AccountProvider';

// Header sign-in / account area. Renders nothing until Clerk keys exist.
export default function AccountMenu({ compact = false }) {
  const { authEnabled, loaded, signedIn, me } = useAccount();
  const { resolvedTheme } = useTheme();
  if (!authEnabled) return null;
  if (!loaded) return <span className="h-10 w-10 animate-pulse rounded-full bg-muted" />;
  if (!signedIn) {
    return (
      <Link href="/sign-in" data-testid="header-signin" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-secondary">
        <LogIn className="h-4 w-4 text-primary" /> {!compact && <span className="hidden sm:inline">Sign in</span>}
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      {me?.isAdmin && (
        <Link href="/admin" data-testid="header-admin-link" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground">
          <ShieldCheck className="h-4 w-4" /> <span className="hidden sm:inline">Admin</span>
        </Link>
      )}
      <UserButton appearance={resolvedTheme === 'dark' ? { theme: dark } : undefined} />
    </div>
  );
}
