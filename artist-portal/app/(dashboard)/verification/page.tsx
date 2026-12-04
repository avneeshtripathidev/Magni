'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

/**
 * Legacy ID Verification (KYC) route removed under platform data-safety policy.
 * Redirects performers back to their Dashboard cleanly without requesting Govt IDs.
 */
export default function VerificationRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-slate-500 text-xs font-medium">
      <Loader2 className="w-5 h-5 animate-spin text-sky-600" />
      <span>Redirecting to your Artist Dashboard...</span>
    </div>
  );
}
