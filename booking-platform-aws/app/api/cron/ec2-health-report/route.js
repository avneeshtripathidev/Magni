import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { buildEc2ReportEmailHtml } from '@/lib/reporting/ec2ReportFormatter.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 45;

// Recipient configured strictly via .env (EC2_REPORT_EMAIL / ADMIN_ALERT_EMAIL / EMAIL_USER)

function timingSafeBearerMatch(authHeader, secret) {
  if (!secret || !authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;
  const h1 = crypto.createHash('sha256').update(token, 'utf8').digest();
  const h2 = crypto.createHash('sha256').update(String(secret).trim(), 'utf8').digest();
  return crypto.timingSafeEqual(h1, h2);
}

export async function POST(req) {
  try {
    const authHeader = req.headers.get('authorization');
    if (process.env.CRON_SECRET && !timingSafeBearerMatch(authHeader, process.env.CRON_SECRET)) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } }
      );
    }

    const body = await req.json().catch(() => ({}));
    const smtpUser = (process.env.EMAIL_USER || '').replace(/['"]/g, '').trim();
    const smtpPass = (process.env.EMAIL_PASS || '').replace(/['"]/g, '').trim();
    const recipient = (
      process.env.EC2_REPORT_EMAIL ||
      process.env.ADMIN_ALERT_EMAIL ||
      smtpUser ||
      ''
    ).trim();

    if (!smtpUser || !smtpPass || !recipient) {
      return NextResponse.json(
        { error: 'SMTP credentials (EMAIL_USER / EMAIL_PASS) or recipient (EC2_REPORT_EMAIL) not configured in env.' },
        { status: 500, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const html = buildEc2ReportEmailHtml(body);
    const totalReqs = body?.traffic?.totalRequests ?? 0;
    const status5xx = body?.traffic?.status5xx ?? 0;
    const memPct = body?.host?.memUsedPct ?? '?';
    const load1m = String(body?.host?.loadAvg || 'N/A').split(',')[0].trim();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const subject = `[Magnevents EC2 5h Report] Load ${load1m} | RAM ${memPct}% | ${totalReqs} Reqs (${status5xx} 5xx)`;

    await transporter.sendMail({
      from: `"Magnevents EC2 Monitor" <${process.env.EMAIL_FROM || smtpUser}>`,
      to: recipient,
      subject,
      html,
    });

    return NextResponse.json(
      {
        success: true,
        sentTo: recipient,
        subject,
        sentAt: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      }
    );
  } catch (error) {
    console.error('[EC2 5h Report Error]:', error);
    return NextResponse.json(
      { error: 'Failed to send EC2 5h report', details: error?.message || String(error) },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
