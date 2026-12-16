import { ImageResponse } from 'next/og';

// Shared share-card design. Every `opengraph-image.tsx` that uses it must stay
// prerenderable (no request-time APIs): scripts/cf-slim-og.mjs strips the
// @vercel/og runtime payloads from the Worker.

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = 'image/png';

export const OG_COLORS = {
  accent: '#F7931A',
  softAccent: 'rgba(247, 147, 26, 0.16)',
  border: 'rgba(247, 147, 26, 0.34)',
  background: 'linear-gradient(145deg, #080D0B 0%, #0A1511 52%, #10231B 100%)',
} as const;

interface OgCardProps {
  /** Uppercase pill in the top left. */
  label: string;
  /** Muted text beside the pill, e.g. a date. */
  meta?: string;
  title: string;
  /** Orange line under the title. */
  subtitle?: string;
  /** Muted paragraph under the title. */
  body?: string;
  footer: string;
}

function titleSize(length: number): number {
  if (length > 80) return 48;
  if (length > 55) return 56;
  if (length > 35) return 66;
  if (length > 20) return 80;
  return 104;
}

export function renderOgCard({ label, meta, title, subtitle, body, footer }: OgCardProps) {
  const { accent, softAccent, border, background } = OG_COLORS;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background,
        color: '#FFFFFF',
        padding: '64px 72px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-210px',
          right: '-100px',
          width: '620px',
          height: '620px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(247,147,26,0.2) 0%, transparent 68%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '10px',
          height: '100%',
          background: accent,
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: softAccent,
              border: `1px solid ${border}`,
              borderRadius: '999px',
              padding: '10px 22px',
              color: accent,
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
            }}
          >
            {label}
          </div>
          {meta && (
            <div style={{ display: 'flex', color: 'rgba(255,255,255,0.68)', fontSize: '22px' }}>
              {meta}
            </div>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            color: 'rgba(255,255,255,0.78)',
            fontSize: '26px',
            fontWeight: 700,
            letterSpacing: '0.04em',
          }}
        >
          saucy.tech
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div
          style={{
            display: 'flex',
            fontSize: `${titleSize(title.length)}px`,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.035em',
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              display: 'flex',
              color: accent,
              fontSize: '34px',
              fontWeight: 600,
              letterSpacing: '0.01em',
            }}
          >
            {subtitle}
          </div>
        )}
        {body && (
          <div
            style={{
              display: 'flex',
              color: 'rgba(255,255,255,0.74)',
              fontSize: '26px',
              lineHeight: 1.4,
              maxWidth: '960px',
            }}
          >
            {body}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{ width: '14px', height: '14px', borderRadius: '999px', background: accent }} />
        <div
          style={{
            display: 'flex',
            color: 'rgba(255,255,255,0.64)',
            fontSize: '22px',
            fontWeight: 500,
          }}
        >
          {footer}
        </div>
      </div>
    </div>,
    { ...OG_SIZE }
  );
}
