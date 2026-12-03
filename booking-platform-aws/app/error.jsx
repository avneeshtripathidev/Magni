'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Sparkles, ArrowRight, RefreshCw, Mic2, Music, Headphones } from 'lucide-react';

export default function ErrorBoundary({ error, reset }) {
  const router = useRouter();

  useEffect(() => {
    // Log error to console without breaking SSR
    console.error('Unhandled Application Error:', error);
    
    // Smooth universal recovery: redirect to universal verified artists directory
    const timer = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          window.location.replace('/artists');
        }
      } catch (e) {
        router.replace('/artists');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [error, router]);

  return (
    <div style={{
      backgroundColor: '#090a0f',
      color: '#f8fafc',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 24px',
      textAlign: 'center'
    }}>
      <div style={{ maxWidth: '560px', width: '100%' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(251, 191, 36, 0.12)',
          color: '#fbbf24',
          padding: '6px 18px',
          borderRadius: '20px',
          fontSize: '13px',
          fontWeight: 700,
          letterSpacing: '1px',
          marginBottom: '20px',
          border: '1px solid rgba(251, 191, 36, 0.25)'
        }}>
          <Sparkles size={14} /> LIVE ARTIST BOOKING
        </div>

        <h1 style={{
          fontSize: 'clamp(28px, 5vw, 42px)',
          fontWeight: 900,
          color: '#ffffff',
          lineHeight: 1.2,
          marginBottom: '16px'
        }}>
          Redirecting to Verified Artists...
        </h1>

        <p style={{
          color: '#94a3b8',
          fontSize: '15px',
          lineHeight: 1.6,
          marginBottom: '28px',
          maxWidth: '460px',
          margin: '0 auto 28px auto'
        }}>
          Taking you to our verified live performers directory where you can explore top singers, DJs, and live bands across India with zero middleman markup.
        </p>

        {/* Quick Category Chips */}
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

        <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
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
              boxShadow: '0 8px 20px -4px rgba(251, 191, 36, 0.4)'
            }}
          >
            Browse All Artists <ArrowRight size={16} />
          </Link>

          <button
            onClick={() => reset()}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              color: '#ffffff',
              padding: '12px 22px',
              borderRadius: '12px',
              fontWeight: 600,
              fontSize: '14px',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <RefreshCw size={15} /> Reload
          </button>
        </div>
      </div>
    </div>
  );
}
