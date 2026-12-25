import { ImageResponse } from 'next/og';
import config from '@/lib/config';

export const alt = `${config.businessName} — Electrical, Plumbing & Building Materials, Brahmavara`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Branded share card used by WhatsApp / Facebook / Google when the site link is shared.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, background: 'linear-gradient(135deg,#1d4ed8,#2563eb 60%,#60a5fa)', color: 'white' }}>
        <div style={{ fontSize: 30, opacity: 0.9, display: 'flex' }}>Brahmavara, Karnataka</div>
        <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05, marginTop: 16, display: 'flex' }}>{config.businessName}</div>
        <div style={{ fontSize: 38, marginTop: 24, opacity: 0.95, display: 'flex' }}>Electrical • Plumbing • Pumps • Paints • Hardware</div>
        <div style={{ fontSize: 34, marginTop: 40, display: 'flex' }}>WhatsApp {config.whatsappDisplay}</div>
      </div>
    ),
    size
  );
}
