import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import { Providers } from './providers';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StickyWhatsApp from '@/components/StickyWhatsApp';
import CompareTray from '@/components/CompareTray';
import { Toaster } from '@/components/ui/sonner';
import SiteChrome from '@/components/SiteChrome';
import config from '@/lib/config';

const base = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata = {
  metadataBase: new URL(base),
  title: {
    default: `${config.businessName} | Building & Home Materials in Brahmavara`,
    template: `%s | ${config.businessName}`,
  },
  description:
    'Browse plumbing, pipes & fittings, sanitaryware, bathroom fittings, electrical, hardware, Berger Paints, water tanks, lights & fans and tools. Enquire on WhatsApp for price and availability.',
  keywords: [
    'building materials Brahmavara', 'plumbing', 'sanitaryware', 'bathroom fittings',
    'electrical', 'Berger Paints', 'water tanks', 'hardware', 'pipes and fittings',
  ],
  alternates: { canonical: './' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    title: `${config.businessName} | Building & Home Materials in Brahmavara`,
    description: 'Your complete building & home materials showroom in Brahmavara. Enquire on WhatsApp.',
    siteName: config.businessName,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: config.businessName, description: config.tagline },
  robots: { index: true, follow: true },
};

// LocalBusiness structured data (shop name, address, phone). No prices \u2014 they are private.
const localBusinessJsonLd = {
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'HardwareStore'],
  '@id': `${base}/#shop`,
  name: config.businessName,
  url: base,
  image: `${base}/opengraph-image`,
  description: config.tagline,
  telephone: config.phone,
  email: config.email,
  hasMap: config.googleMapsUrl,
  address: {
    '@type': 'PostalAddress',
    streetAddress: config.address.line1,
    addressLocality: 'Brahmavara',
    addressRegion: 'Karnataka',
    postalCode: '576213',
    addressCountry: 'IN',
  },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:00', closes: '20:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: '08:00', closes: '14:00' },
  ],
  areaServed: 'Brahmavara, Karnataka',
};

export default function RootLayout({ children }) {
  // Clerk keys are read from the server environment (never NEXT_PUBLIC_).
  // Without them the shop still works: sign-in and prices are simply hidden.
  const clerkKey = process.env.CLERK_PUBLISHABLE_KEY || '';
  const authEnabled = !!(clerkKey && process.env.CLERK_SECRET_KEY);
  const useProxy = clerkKey.startsWith('pk_live_') && process.env.CLERK_DISABLE_PROXY !== '1';
  const app = (
    <Providers authEnabled={authEnabled}>
      <SiteChrome
        header={<Header />}
        footer={<Footer />}
        sticky={<><CompareTray /><StickyWhatsApp /></>}
        toaster={<Toaster position="top-center" richColors />}
      >
        {children}
      </SiteChrome>
    </Providers>
  );
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html:'window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"&&e.message&&e.message.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault()}},true);'}} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
      </head>
      <body>
        {authEnabled ? (
          <ClerkProvider
            publishableKey={clerkKey}
            proxyUrl={useProxy ? '/api/__clerk' : undefined}
            appearance={{ variables: { colorPrimary: '#2563EB', borderRadius: '0.75rem' } }}
            signInUrl="/sign-in" signUpUrl="/sign-up"
            signInFallbackRedirectUrl="/" signUpFallbackRedirectUrl="/" afterSignOutUrl="/"
          >
            {app}
          </ClerkProvider>
        ) : app}
      </body>
    </html>
  );
}
