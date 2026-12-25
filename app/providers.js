'use client';

// Client-only context wrapper. QueryClient is created once at module load.
// ThemeProvider (next-themes) toggles the `dark` class on <html> and
// persists the visitor's choice in localStorage (key: sge-theme).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import AccountProvider from '@/components/AccountProvider';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function Providers({ children, authEnabled = false }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="sge-theme" disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <AccountProvider authEnabled={authEnabled}>{children}</AccountProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
