import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

export const dynamic = 'force-dynamic';

export async function GET() {
  // 1. Try DynamoDB magnevents-private-artist first
  try {
    const region = process.env.AWS_REGION || 'ap-southeast-2';
    const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
    const table = process.env.DYNAMODB_PRIVATE_ARTIST_TABLE || 'magnevents-private-artist';
    const res = await ddb.send(new ScanCommand({ TableName: table, Limit: 500 }));
    if (Array.isArray(res.Items) && res.Items.length > 0) {
      return NextResponse.json({ artists: res.Items, source: 'dynamodb' });
    }
  } catch (err) {
    console.warn('[api/admin/artists/list] DynamoDB fallback:', err?.message || err);
  }

  // 2. Fallback to Supabase with service role key (bypasses RLS)
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      const sb = createClient(url, key, { auth: { persistSession: false } });
      const { data, error } = await sb
        .from('artists')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        return NextResponse.json({ artists: data, source: 'supabase' });
      }
    }
  } catch (err) {
    console.warn('[api/admin/artists/list] Supabase error:', err?.message || err);
  }

  return NextResponse.json({ artists: [], source: 'none' });
}
