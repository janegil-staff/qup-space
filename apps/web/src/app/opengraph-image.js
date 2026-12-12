// apps/web/src/app/opengraph-image.js
import { ImageResponse } from 'next/og';

export const alt = 'Qup Space · Plan, track and ship together';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** The preview image shown when the site is shared on social media and in chats. */
export default function OpengraphImage() {
  const columns = [
    { name: 'To do', dot: '#94a3b8', cards: [70, 52] },
    { name: 'In progress', dot: '#fbbf24', cards: [84, 60] },
    { name: 'Done', dot: '#10b981', cards: [64, 76] },
  ];
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background:
          'radial-gradient(circle at 12% 8%, rgba(99,102,241,0.55), transparent 45%), radial-gradient(circle at 95% 85%, rgba(14,165,233,0.3), transparent 40%), #0b0d12',
        color: 'white',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            background: 'linear-gradient(135deg, #6366f1, #4338ca)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'relative',
              display: 'flex',
              width: 28,
              height: 28,
              borderRadius: 7,
              border: '5px solid white',
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: -12,
                bottom: -9,
                width: 13,
                height: 5,
                borderRadius: 3,
                background: 'white',
                transform: 'rotate(45deg)',
              }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 36, fontWeight: 700 }}>
          Qup <span style={{ color: '#818cf8', marginLeft: 10 }}>Space</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 620 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            Plan, track and ship together.
          </div>
          <div style={{ marginTop: 24, fontSize: 28, color: '#b4bac6' }}>
            Projects, boards and tasks for small teams. Free while in beta.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          {columns.map((c) => (
            <div
              key={c.name}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                width: 120,
                padding: 12,
                borderRadius: 16,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 15,
                  color: '#b4bac6',
                }}
              >
                <div style={{ width: 9, height: 9, borderRadius: 9, background: c.dot }} />
                {c.name}
              </div>
              {c.cards.map((h, i) => (
                <div
                  key={i}
                  style={{ height: h, borderRadius: 10, background: 'rgba(255,255,255,0.92)' }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>,
    size,
  );
}
