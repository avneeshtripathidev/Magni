import { NextResponse } from 'next/server';
import { getCloudWatchTelemetry } from '@/lib/cloudwatch/cloudwatchTelemetry';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const payload = await getCloudWatchTelemetry();
  return NextResponse.json(payload, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    },
  });
}
