import { NextResponse } from 'next/server';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SNAPSHOT_KEY = 'telemetry/ec2-cloudwatch-snapshot.json';

function createR2Client() {
  return new S3Client({
    region: 'auto',
    endpoint: process.env.R2_S3_ENDPOINT || '',
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    },
  });
}

async function fetchLiveOriginProbe() {
  const targetUrl =
    (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.magnevents.in').replace(/\/+$/, '') + '/api/health';
  const started = performance.now();
  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    const latencyMs = Math.round(performance.now() - started);
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return {
      url: targetUrl,
      ok: res.ok,
      statusCode: res.status,
      latencyMs,
      checkedAt: new Date().toISOString(),
      upstream: body,
    };
  } catch (err: any) {
    return {
      url: targetUrl,
      ok: false,
      statusCode: 0,
      latencyMs: Math.round(performance.now() - started),
      checkedAt: new Date().toISOString(),
      error: err?.message || 'Probe failed',
    };
  }
}

export async function GET() {
  const bucket = process.env.R2_BUCKET_NAME || '';
  const hasR2 = Boolean(bucket && process.env.R2_S3_ENDPOINT && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);

  const [originProbe, snapshotResult] = await Promise.all([
    fetchLiveOriginProbe(),
    (async () => {
      if (!hasR2) {
        return { available: false, error: 'R2 storage credentials not configured.', snapshot: null };
      }
      try {
        const client = createR2Client();
        const res = await client.send(
          new GetObjectCommand({
            Bucket: bucket,
            Key: SNAPSHOT_KEY,
          })
        );
        const text = await res.Body?.transformToString('utf-8');
        if (!text) {
          return { available: false, error: 'Empty CloudWatch snapshot object.', snapshot: null };
        }
        return { available: true, error: null, snapshot: JSON.parse(text) };
      } catch (err: any) {
        return {
          available: false,
          error: err?.name === 'NoSuchKey' ? 'Waiting for first EC2 CloudWatch snapshot sync.' : (err?.message || 'Failed to read CloudWatch snapshot'),
          snapshot: null,
        };
      }
    })(),
  ]);

  return NextResponse.json(
    {
      ok: true,
      snapshotAvailable: snapshotResult.available,
      snapshotError: snapshotResult.error,
      snapshot: snapshotResult.snapshot,
      originProbe,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      },
    }
  );
}
