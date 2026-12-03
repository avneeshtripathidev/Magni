'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Sparkles, Mic2, Music, Headphones } from 'lucide-react';

export default function NotFound() {
  const router = useRouter();

  useEffect(() => {
    // Universal auto-recovery for human users landing on missing/expired links
    const timer = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          window.location.replace('/artists');
        }
      } catch (e) {
        router.replace('/artists');
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div
      style={{
        backgroundColor: '#090a0f',
        color: '#f8fafc',
        minHeight: '85vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 24px',
        textAlign: 'center',
      }}
    >
      <div style={{ maxWidth: '580px', width: '100%' }}>
        <div
          style={{
            fontSize: '76px',
            fontWeight: '900',
            color: '#fbbf24',
            fontFamily: 'var(--font-display, serif)',
            lineHeight: 1,
            marginBottom: '16px',
            letterSpacing: '-2px',
          }}
        >
          404
        </div>
        <h1
          style={{
            fontSize: '28px',
            fontWeight: '800',
            marginBottom: '14px',
            color: '#ffffff',
          }}
        >
          Connecting You to Verified Artists
        </h1>
        <p
          style={{
            color: '#94a3b8',
            fontSize: '15px',
            lineHeight: 1.6,
            marginBottom: '28px',
            maxWidth: '480px',
            margin: '0 auto 28px auto',
          }}
        >
          The page or performer profile you requested was updated or moved. Redirecting you to our verified live entertainment directory...
        </p>

        {/* Quick Genre Chips */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '28px' }}>
          <Link
            href="/artists?category=Singer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '20px',
              background: 'rgba(255,255,255,0.06)',
              color: '#f8fafc',
              fontSize: '13px',
              textDecoration: 'none',
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          >
            <Mic2 size={14} color="#fbbf24" /> Singers
          </Link>
          <Link
            href="/artists?category=Live%20band"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '20px',
              background: 'rgba(255,255,255,0.06)',
              color: '#f8fafc',
              fontSize: '13px',
              textDecoration: 'none',
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          >
            <Music size={14} color="#fbbf24" /> Live Bands
          </Link>
          <Link
            href="/artists?category=Djs"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '20px',
              background: 'rgba(255,255,255,0.06)',
              color: '#f8fafc',
              fontSize: '13px',
              textDecoration: 'none',
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          >
            <Headphones size={14} color="#fbbf24" /> DJs
          </Link>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', justifyContent: 'center' }}>
          <Link
            href="/artists"
            style={{
              backgroundColor: '#fbbf24',
              color: '#0f172a',
              padding: '12px 28px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '14px',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 8px 20px -4px rgba(251, 191, 36, 0.4)',
            }}
          >
            Explore All Artists <ArrowRight size={16} />
          </Link>
          <Link
            href="/ai-search"
            style={{
              backgroundColor: 'rgba(255,255,255,0.06)',
              color: '#f8fafc',
              border: '1px solid rgba(255,255,255,0.12)',
              padding: '12px 24px',
              borderRadius: '12px',
              fontWeight: 600,
              fontSize: '14px',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Sparkles size={14} /> AI Musician Search
          </Link>
        </div>
      </div>
    </div>
  );
}
