import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import {
  buildCloudWatchEmailReport,
  getCloudWatchTelemetry,
} from '@/lib/cloudwatch/cloudwatchTelemetry';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const requestedRecipient = typeof body?.recipientEmail === 'string' ? body.recipientEmail.trim() : '';

    if (requestedRecipient && !EMAIL_RE.test(requestedRecipient)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid recipient email address.' },
        { status: 400 }
      );
    }

    const smtpUser = (process.env.EMAIL_USER || '').replace(/['"]/g, '').trim();
    const smtpPass = (process.env.EMAIL_PASS || '').replace(/['"]/g, '').trim();
    const fallbackRecipient = (
      process.env.EC2_REPORT_EMAIL ||
      process.env.ADMIN_ALERT_EMAIL ||
      process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAIL ||
      smtpUser
    ).trim();
    const recipient = requestedRecipient || fallbackRecipient;

    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        {
          success: false,
          error: 'SMTP credentials (EMAIL_USER / EMAIL_PASS) are not configured on the admin server.',
        },
        { status: 500 }
      );
    }

    if (!recipient || !EMAIL_RE.test(recipient)) {
      return NextResponse.json(
        {
          success: false,
          error: 'No valid recipient email address found. Enter an email or configure ADMIN_ALERT_EMAIL.',
        },
        { status: 400 }
      );
    }

    const telemetry = await getCloudWatchTelemetry();
    const { subject, html, text } = buildCloudWatchEmailReport(telemetry);

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"Magnevents AWS CloudWatch" <${process.env.EMAIL_FROM || smtpUser}>`,
      to: recipient,
      subject,
      text,
      html,
    });

    // Best-effort log entry in emails table for Admin Email Logs visibility
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
      const supabaseKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
      if (supabaseUrl && supabaseKey) {
        const sb = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
        await sb.from('emails').insert([
          {
            recipient_email: recipient,
            subject,
            body: html,
            email_type: 'custom',
            status: 'sent',
            sent_at: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      // Non-blocking audit log
    }

    return NextResponse.json(
      {
        success: true,
        sentTo: recipient,
        subject,
        snapshotAvailable: telemetry.snapshotAvailable,
        sentAt: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        },
      }
    );
  } catch (err: any) {
    console.error('[CloudWatch Send Email Error]:', err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Failed to send CloudWatch email report.',
      },
      { status: 500 }
    );
  }
}
