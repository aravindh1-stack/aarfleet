import React from 'react';
import { Check } from 'lucide-react';
import { AarFleetBrandMark } from './AarFleetShell';

interface AuthSplitLayoutProps {
  quote: string;
  attribution: string;
  highlights: string[];
  isDark?: boolean;
  onToggleTheme?: () => void;
  onNavigateRoute: (path: string) => void;
  footerSecurityText?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  quote,
  attribution,
  highlights,
  onNavigateRoute,
  footerSecurityText = 'Protected by AarFleet Role-Based Authentication',
  maxWidthClass = 'max-w-[440px]',
  children,
}) => {
  return (
    <div style={{ minHeight: '100vh', width: '100%', display: 'flex' }}>
      <div
        className="af-app"
        style={{
          minHeight: '100vh',
          width: '100%',
          maxWidth: '100%',
          padding: 0,
          overflow: 'hidden',
          borderRadius: 0,
          border: 'none',
          boxShadow: 'none',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            alignItems: 'stretch',
            minHeight: '100vh',
          }}
        >
          {/* Left Frosted Showcase Panel */}
          <aside
            style={{
              background: '#181A1A',
              color: '#F9FAFB',
              padding: '32px 30px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 28,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <button
                type="button"
                className="af-brand"
                onClick={() => onNavigateRoute('/')}
                style={{ color: '#FFFFFF' }}
              >
                <AarFleetBrandMark size={34} />
                <span>AarFleet</span>
              </button>
              <button
                type="button"
                className="af-btn af-btn-sm"
                onClick={() => onNavigateRoute('/')}
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  color: '#FFFFFF',
                  borderColor: 'rgba(255,255,255,0.16)',
                }}
              >
                Home
              </button>
            </div>

            <div style={{ display: 'grid', gap: 18 }}>
              <blockquote
                style={{
                  margin: 0,
                  fontSize: 24,
                  lineHeight: 1.32,
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                }}
              >
                “{quote}”
              </blockquote>
              <p style={{ margin: 0, color: 'rgba(249,250,251,0.72)', fontSize: 14 }}>
                {attribution}
              </p>

              <div
                style={{
                  paddingTop: 18,
                  borderTop: '1px solid rgba(255,255,255,0.12)',
                  display: 'grid',
                  gap: 10,
                }}
              >
                {highlights.map((item) => (
                  <div
                    key={item}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 14,
                      color: '#F3F4F6',
                    }}
                  >
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 8,
                        background: 'var(--mint)',
                        color: '#181A1A',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Check size={14} strokeWidth={2.5} />
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(249,250,251,0.55)' }}>
              © 2026 AarFleet · Part of AarGa Hub
            </p>
          </aside>

          {/* Right Form Card Panel */}
          <section
            style={{
              padding: '32px 28px',
              background: 'linear-gradient(165deg, var(--panel-a), var(--panel-b))',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 20,
            }}
          >
            <div className={`w-full mx-auto ${maxWidthClass}`} style={{ marginBlock: 'auto' }}>
              <div className="af-card">{children}</div>
            </div>

            <p
              className="af-small af-muted"
              style={{ margin: 0, textAlign: 'center' }}
            >
              {footerSecurityText}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
