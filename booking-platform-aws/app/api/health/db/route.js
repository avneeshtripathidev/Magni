import { NextResponse } from 'next/server';
import { ScanCommand } from '@aws-sdk/lib-dynamodb';
import { dynamoDocClient, DYNAMODB_TABLES } from '../../../../lib/db/dynamoClient.js';
import { supabasePublic } from '../../../utils/supabasePublic.js';

export const dynamic = 'force-dynamic';

export async function GET() {
  const report = {
    dynamodb: { ok: false },
    supabase: { ok: false },
  };

  // Test DynamoDB independently
  try {
    const res = await dynamoDocClient.send(
      new ScanCommand({
        TableName: DYNAMODB_TABLES.PUBLIC_BOOKING,
        Select: 'COUNT',
      })
    );
    report.dynamodb = {
      ok: true,
      count: typeof res.Count === 'number' ? res.Count : 0,
    };
  } catch (err) {
    report.dynamodb = {
      ok: false,
      error: err?.name ? `${err.name}: ${err.message}` : err?.message || String(err),
    };
  }

  // Test Supabase independently
  try {
    if (!supabasePublic) {
      report.supabase = {
        ok: false,
        error: 'Supabase client not configured (missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY)',
      };
    } else {
      const { count, error } = await supabasePublic
        .from('artists')
        .select('id', { count: 'exact', head: true })
        .eq('is_live', true);

      if (error) {
        report.supabase = {
          ok: false,
          error: error.message || String(error),
        };
      } else {
        report.supabase = {
          ok: true,
          count: typeof count === 'number' ? count : 0,
        };
      }
    }
  } catch (err) {
    report.supabase = {
      ok: false,
      error: err?.message || String(err),
    };
  }

  return NextResponse.json(report, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
