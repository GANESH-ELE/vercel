import Link from 'next/link';
import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import SearchBar from './SearchBar';
import config, { WHATSAPP_GREEN } from '@/lib/config';
import { generalEnquiryUrl } from '@/lib/whatsapp';

export default function Hero({ categories = [] }) {
  const heroImg =
    'https://images.pexels.com/photos/12340557/pexels-photo-12340557.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';
  const quick = (categories || []).slice(0, 6);
  return (
    <section className="relative overflow-hidden bg-primary-dark" data-testid="hero">
      <img src={heroImg} alt="Building materials showroom" className="absolute inset-0 h-full w-full object-cover opacity-20" />
      <div className="absolute inset-0 bg-gradient-to-br from-primary-dark/95 via-primary/85 to-primary-dark/90" />
      <div className="container relative py-14 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25">
            <MapPin className="h-3.5 w-3.5" /> Brahmavara’s trusted electricals &amp; building materials outlet
          </span>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight text-white sm:text-5xl">
            Everything for your home &amp; construction, all in one place
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-white/85 sm:text-lg">
            Search plumbing, sanitaryware, electrical, paints, tanks, tools and more from trusted brands.
          </p>

          {/* Large search */}
          <div className="mx-auto mt-8 max-w-2xl">
            <SearchBar size="lg" placeholder="What are you looking for? e.g. PVC pipe, LED bulb, Jaquar tap" />
          </div>

          {quick.length > 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {quick.map((c) => (
                <Link
                  key={c.id}
                  href={`/categories/${c.slug}`}
                  className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href={generalEnquiryUrl()}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="hero-whatsapp-button"
              className="inline-flex h-12 items-center gap-2 rounded-lg px-6 text-sm font-bold text-white shadow-sm transition hover:brightness-95"
              style={{ backgroundColor: WHATSAPP_GREEN }}
            >
              <MessageCircle className="h-4 w-4" /> Enquire on WhatsApp
            </a>
            <Link
              href="/products"
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 text-sm font-bold text-primary-dark shadow-sm transition hover:bg-white/90"
            >
              Explore Products <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={config.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-lg border-2 border-white/60 px-6 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <MapPin className="h-4 w-4" /> Visit Us
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
