"use client";

import { useEffect } from 'react';

/**
 * Client-Side DevTools & Inspect Deterrence Guard
 * Protects against casual code inspection, right-click cloning, and DevTools shortcuts:
 * - Disables right-click context menu (while preserving input/textarea right-click for customer paste)
 * - Blocks F12 (DevTools toggle)
 * - Blocks Ctrl+Shift+I / Cmd+Option+I (Inspect Element)
 * - Blocks Ctrl+Shift+J / Cmd+Option+J (Developer Console)
 * - Blocks Ctrl+Shift+C / Cmd+Option+C (DOM Element Inspector)
 * - Blocks Ctrl+U / Cmd+Option+U (View Page Source)
 * - Blocks Ctrl+S / Cmd+S (Save Web Page)
 * 
 * Safe for SEO: Search engine crawlers (Googlebot) fetch HTML directly and are never blocked.
 * Safe for UX: Preserves form inputs, typing, and mobile gestures.
 */
export default function InspectGuard() {
  return null;
  useEffect(() => {
    // Only activate in production or when running on the live domain
    if (typeof window === 'undefined') return;
    
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (process.env.NODE_ENV !== 'production' && isLocalhost) {
      return; // Keep inspect enabled during local development
    }

    // 1. Block Right-Click Context Menu
    const handleContextMenu = (e) => {
      // Allow right-click on form inputs so users can paste phone numbers or text
      const targetTag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') {
        return;
      }
      e.preventDefault();
      return false;
    };

    // 2. Block Inspect & Source Keyboard Shortcuts
    const handleKeyDown = (e) => {
      const key = e.key || '';
      const keyCode = e.keyCode || e.which || 0;
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      // F12 key
      if (keyCode === 123 || key === 'F12') {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl+Shift+I (Inspect), Ctrl+Shift+J (Console), Ctrl+Shift+C (Element Picker)
      if (isCtrlOrCmd && e.shiftKey) {
        if (key.toLowerCase() === 'i' || keyCode === 73 || 
            key.toLowerCase() === 'j' || keyCode === 74 || 
            key.toLowerCase() === 'c' || keyCode === 67) {
          e.preventDefault();
          e.stopPropagation();
          return false;
        }
      }

      // Ctrl+U (View Page Source)
      if (isCtrlOrCmd && (key.toLowerCase() === 'u' || keyCode === 85)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl+S (Save HTML File)
      if (isCtrlOrCmd && (key.toLowerCase() === 's' || keyCode === 83)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  return null;
}
