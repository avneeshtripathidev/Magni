import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const mem = process.memoryUsage();
  return NextResponse.json(
    {
      status: 'ok',
      service: 'magnevents-booking-platform-aws',
      uptimeSeconds: Math.floor(process.uptime()),
      rssMb: Math.round(mem.rss / 1024 / 1024),
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
