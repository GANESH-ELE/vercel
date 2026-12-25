'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Phone, Menu, X, Store, MessageCircle, MapPin } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import SearchBar from './SearchBar';
import ThemeToggle from './ThemeToggle';
import AccountMenu from './AccountMenu';
import CartLink from './CartLink';
import { useCompare } from '@/lib/compare';
import config, { WHATSAPP_GREEN } from '@/lib/config';
import { generalEnquiryUrl } from '@/lib/whatsapp';

const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'Categories', href: '/categories' },
  { label: 'Brands', href: '/brands' },
  { label: 'Pump Selector', href: '/pump-selector' },
  { label: 'Compare', href: '/compare' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || '/';
  const isHome = pathname === '/';
  const { count: compareCount } = useCompare();
  const badge = (n) => (n.href === '/compare' && compareCount > 0
    ? <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground" data-testid="compare-count-badge">{compareCount}</span>
    : null);
  const phoneHref = `tel:${config.phone.replace(/\s/g, '')}`;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {/* Info strip: address + WhatsApp */}
      <div className="bg-primary-dark text-white">
        <div className="container flex h-9 items-center justify-between gap-3 text-xs">
          <a
            href={config.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-address"
            className="flex min-w-0 items-center gap-1.5 hover:underline"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{config.address.full}</span>
          </a>
          <a
            href={generalEnquiryUrl()}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-whatsapp-number"
            className="flex shrink-0 items-center gap-1.5 font-semibold hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">WhatsApp</span> {config.whatsappDisplay}
          </a>
        </div>
      </div>

      <div className="container">
        {/* Top row */}
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2" data-testid="header-logo">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Store className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base font-extrabold text-foreground sm:text-lg">{config.businessName}</span>
              <span className="hidden text-[11px] text-muted-foreground sm:block">{config.city}</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 xl:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`inline-flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary hover:text-primary ${pathname === n.href ? 'text-primary' : 'text-foreground'}`}
              >
                {n.label}{badge(n)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={phoneHref}
              className="hidden h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-secondary lg:inline-flex"
            >
              <Phone className="h-4 w-4 text-primary" /> Call
            </a>
            <a
              href={generalEnquiryUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-white hover:brightness-95 sm:inline-flex"
              style={{ backgroundColor: WHATSAPP_GREEN }}
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
            <ThemeToggle />
            <CartLink />
            <AccountMenu />

            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <button
                  aria-label="Open menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground xl:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-border p-4">
                  <span className="text-lg font-extrabold">{config.businessName}</span>
                  <SheetClose asChild>
                    <button aria-label="Close menu" className="rounded-md p-1 hover:bg-secondary">
                      <X className="h-5 w-5" />
                    </button>
                  </SheetClose>
                </div>
                <nav className="flex flex-col p-2">
                  {NAV.map((n) => (
                    <SheetClose asChild key={n.href}>
                      <Link
                        href={n.href}
                        className="flex items-center rounded-lg px-4 py-3 text-base font-medium text-foreground hover:bg-secondary"
                      >
                        {n.label}{badge(n)}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
                <div className="mt-auto flex flex-col gap-2 border-t border-border p-4">
                  <p className="flex items-start gap-2 text-sm text-muted-foreground">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {config.address.full}
                  </p>
                  <a href={phoneHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border font-semibold">
                    <Phone className="h-4 w-4 text-primary" /> {config.phone}
                  </a>
                  <a
                    href={generalEnquiryUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg font-semibold text-white"
                    style={{ backgroundColor: WHATSAPP_GREEN }}
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp {config.whatsappDisplay}
                  </a>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Search row (home page shows the large hero search instead) */}
        {!isHome && (
          <div className="pb-3">
            <SearchBar />
          </div>
        )}
      </div>
    </header>
  );
}
