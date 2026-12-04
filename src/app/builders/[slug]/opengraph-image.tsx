import { ImageResponse } from 'next/og';
import { publicProject } from '@/lib/builders-server';
import { BUILDERS_NAME } from '@/lib/builders';
import { awardLabel } from '@/lib/certificates';

export const alt = BUILDERS_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const dynamic = 'force-dynamic';

/** The preview card LinkedIn (and others) show when a project page is shared. Names are not on it. */
export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await publicProject(slug);
  const title = p?.project.title ?? BUILDERS_NAME;
  const pitch = p?.project.pitch ?? '';
  const footer = p ? `${p.project.course} · ${p.project.year}` : 'quantafoundry.com';
  const tags = p?.project.tags.slice(0, 4) ?? [];
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: 'linear-gradient(135deg, #0A1929 0%, #10263f 60%, #1a2f45 100%)', color: 'white', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 28, color: '#D4AF37', fontWeight: 700, letterSpacing: 2 }}>
          <div style={{ display: 'flex', width: 16, height: 16, background: '#D4AF37', transform: 'rotate(45deg)' }} />
          <div style={{ display: 'flex' }}>{BUILDERS_NAME.toUpperCase()}</div>
          {p?.featured ? <div style={{ display: 'flex', fontSize: 22, border: '2px solid #D4AF37', borderRadius: 999, padding: '4px 16px', letterSpacing: 0 }}>Featured</div> : null}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', fontSize: title.length > 40 ? 60 : 76, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
          {p?.awards.length ? (
            <div style={{ display: 'flex', fontSize: 28, color: '#D4AF37', fontWeight: 700 }}>{p.awards.map((k) => awardLabel(k)).join(' · ')}</div>
          ) : null}
          {pitch ? <div style={{ display: 'flex', fontSize: 32, color: '#cbd5e1', lineHeight: 1.35 }}>{pitch.length > 150 ? `${pitch.slice(0, 147)}…` : pitch}</div> : null}
          {tags.length > 0 ? (
            <div style={{ display: 'flex', gap: 12 }}>
              {tags.map((t) => (
                <div key={t} style={{ display: 'flex', fontSize: 22, color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 999, padding: '6px 18px' }}>{t}</div>
              ))}
            </div>
          ) : null}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#94a3b8' }}>
          <div style={{ display: 'flex' }}>{footer}</div>
          <div style={{ display: 'flex', color: '#4A90E2', fontWeight: 700 }}>Quanta Foundry</div>
        </div>
      </div>
    ),
    size,
  );
}
