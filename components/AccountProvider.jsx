'use client';

// Account + price context. Prices are fetched from the authenticated
// /api/prices route ONLY for approved customers and admins; guests and
// pending customers never receive them.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';

const GUEST = { authEnabled: false, loaded: true, signedIn: false, me: null, prices: {}, refresh: () => {} };
const AccountContext = createContext(GUEST);

export const useAccount = () => useContext(AccountContext);

function ClerkAccountProvider({ children }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [state, setState] = useState({ loaded: false, me: null, prices: {} });

  const load = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) { setState({ loaded: true, me: null, prices: {} }); return; }
    try {
      const token = await getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const me = await fetch('/api/me', { headers, cache: 'no-store' }).then((r) => r.json());
      let prices = {};
      if (me?.canSeePrices) {
        const res = await fetch('/api/prices', { headers, cache: 'no-store' });
        if (res.ok) prices = (await res.json()).prices || {};
      }
      setState({ loaded: true, me, prices });
    } catch {
      setState({ loaded: true, me: { signedIn: true, canSeePrices: false, isAdmin: false, error: true }, prices: {} });
    }
  }, [isLoaded, isSignedIn, getToken]);

  useEffect(() => { load(); }, [load]);

  return (
    <AccountContext.Provider value={{ authEnabled: true, loaded: isLoaded && state.loaded, signedIn: !!isSignedIn, me: state.me, prices: state.prices, refresh: load, getToken }}>
      {children}
    </AccountContext.Provider>
  );
}

export default function AccountProvider({ authEnabled, children }) {
  if (!authEnabled) return <AccountContext.Provider value={GUEST}>{children}</AccountContext.Provider>;
  return <ClerkAccountProvider>{children}</ClerkAccountProvider>;
}
