'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('Fatal Global Error:', error);
    // Universal auto-recovery
    const timer = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          window.location.replace('/artists');
        }
      } catch (e) {
        // ignore
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <meta name="robots" content="noindex, nofollow" />
        <title>Connecting to Verified Artists | Magnevents</title>
      </head>
      <body style={{
        margin: 0,
        backgroundColor: '#090a0f',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '520px', width: '100%' }}>
          <div style={{
            display: 'inline-block',
            background: 'rgba(251, 191, 36, 0.12)',
            color: '#fbbf24',
            padding: '6px 18px',
            borderRadius: '20px',
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '1px',
            marginBottom: '18px',
            border: '1px solid rgba(251, 191, 36, 0.25)'
          }}>
            MAGNEVENTS
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#ffffff', marginBottom: '14px' }}>
            Redirecting to Verified Artists...
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '15px', lineHeight: 1.6, marginBottom: '28px' }}>
            Taking you to our live entertainment directory where you can book singers, DJs, and bands across India.
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <a
              href="/artists"
              style={{
                backgroundColor: '#fbbf24',
                color: '#0f172a',
                padding: '12px 28px',
                borderRadius: '12px',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '14px'
              }}
            >
              Browse All Artists →
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
