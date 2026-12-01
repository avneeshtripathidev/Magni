import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

export async function GET(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const type = searchParams.get('type');
    const action = searchParams.get('action');

    if (!id || !type || !action) {
      return new NextResponse('Missing required parameters', { status: 400 });
    }

    if (type === 'client_request') {
      const origin = process.env.NEXT_PUBLIC_APP_URL || 'https://admin.magnevents.in';
      return NextResponse.redirect(`${origin}/dashboard/requests?reply=${id}&action=${action}`);
    }

    let error = null;

    if (type === 'duplicate_approval') {
      const { error: err } = await supabase
        .from('duplicate_approvals')
        .update({
          status: action === 'approve' ? 'approved' : 'rejected',
          approved_by: 'Email Action',
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
      error = err;
    } else if (type === 'pricing_plan') {
      const { error: err } = await supabase
        .from('pricing_plans')
        .update({
          is_live: action === 'approve',
          pending_approval: false
        })
        .eq('id', id);
      error = err;
    } else if (type === 'client_request') {
      const { data: booking, error: fetchErr } = await supabase
        .from('bookings')
        .select('*, artists(name)')
        .eq('id', id)
        .maybeSingle();
      
      if (fetchErr) {
        error = fetchErr;
      } else if (!booking) {
        return new NextResponse(`
          <html>
            <body style="background-color: #0f172a; color: white; font-family: sans-serif; text-align: center; padding-top: 50px;">
              <h2>Booking Not Found</h2>
              <p>This request no longer exists in the system. It may have been deleted.</p>
            </body>
          </html>
        `, { status: 404, headers: { 'Content-Type': 'text/html' } });
      } else {
        let newStatus = 'cancelled';
        if (action === 'confirm' || action === 'approve') newStatus = 'confirmed';
        else if (action === 'more_info') newStatus = 'pending';

        const { error: err } = await supabase
          .from('bookings')
          .update({ status: newStatus })
          .eq('id', id);
        error = err;

        if (!error && booking && booking.client_email && booking.client_email !== 'N/A') {
          try {
            const transporter = nodemailer.createTransport({
              service: 'gmail',
              auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
              },
            });

            let clientMessage = '';
            let subject = '';
            let actionColor = '#3b82f6';
            let actionLabel = 'Updated';

            if (action === 'approve') {
              subject = 'Good News! Your Magnevents Request is Approved';
              clientMessage = `Great news! We have reviewed your request and it has been approved. Our team will be in touch shortly to proceed with the next steps for your event.`;
              actionColor = '#10b981';
              actionLabel = 'Request Approved';
              if (booking && booking.event_type === 'Artist Registration') {
                subject = 'Welcome to Magnevents!';
                clientMessage = `Your artist registration has been reviewed and approved by our team. Welcome aboard!`;
                actionLabel = 'Registration Approved';
              }
            } else if (action === 'confirm') {
              subject = 'Confirmation: Your Magnevents Booking';
              clientMessage = `Your booking has been fully confirmed! We are excited to be part of your upcoming event. You will receive further details from our coordination team soon.`;
              actionColor = '#059669';
              actionLabel = 'Booking Confirmed';
            } else if (action === 'unavailable') {
              subject = 'Update on your Magnevents Request: Artist Unavailable';
              clientMessage = `Thank you for choosing Magnevents. Unfortunately, the requested artist is unavailable for your specified date. Our team can help you find excellent alternative options if you'd like to explore them.`;
              actionColor = '#f59e0b';
              actionLabel = 'Artist Unavailable';
            } else if (action === 'reject') {
              subject = 'Update regarding your Magnevents Request';
              clientMessage = `Thank you for reaching out to Magnevents. Unfortunately, we are unable to fulfill your request at this time. We apologize for the inconvenience and wish you the best for your event.`;
              actionColor = '#ef4444';
              actionLabel = 'Request Rejected';
            } else if (action === 'more_info') {
              subject = 'Magnevents - Action Required for your Request';
              clientMessage = `Thank you for reaching out to Magnevents! We are reviewing your request, but we need a few more details to proceed. One of our specialists will call you shortly to discuss your specific needs.`;
            }

            let contextHtml = '';
            if (booking) {
              contextHtml = `
                <div style="background-color: #f1f5f9; padding: 40px; border-top: 1px solid #e2e8f0;">
                  <h3 style="font-size: 13px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; margin: 0 0 24px 0;">Original Request Details</h3>
                  
                  <div style="margin-bottom: 32px;">
                    <h4 style="font-size: 16px; color: #0f172a; margin: 0 0 12px 0; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px;">Client Information</h4>
                    <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px; color: #475569; line-height: 1.6;">
                      <tr><td style="padding: 6px 0; width: 120px;"><strong>Name:</strong></td><td style="padding: 6px 0;">${booking.client_name || 'N/A'}</td></tr>
                      <tr><td style="padding: 6px 0;"><strong>Email:</strong></td><td style="padding: 6px 0;">${booking.client_email || 'N/A'}</td></tr>
                      <tr><td style="padding: 6px 0;"><strong>Phone:</strong></td><td style="padding: 6px 0;">${booking.client_phone || 'N/A'}</td></tr>
                    </table>
                  </div>

                  <div>
                    <h4 style="font-size: 16px; color: #0f172a; margin: 0 0 12px 0; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px;">Event Specifications</h4>
                    <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px; color: #475569; line-height: 1.6;">
                      <tr><td style="padding: 6px 0; width: 120px;"><strong>Event Type:</strong></td><td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${booking.event_type || 'N/A'}</td></tr>
                      ${booking.artists?.name ? `<tr><td style="padding: 6px 0;"><strong>Artist:</strong></td><td style="padding: 6px 0; color: #3b82f6; font-weight: 700;">${booking.artists.name}</td></tr>` : ''}
                      ${booking.event_date ? `<tr><td style="padding: 6px 0;"><strong>Date:</strong></td><td style="padding: 6px 0;">${booking.event_date} ${booking.event_time ? `at ${booking.event_time}` : ''}</td></tr>` : ''}
                      ${booking.venue ? `<tr><td style="padding: 6px 0;"><strong>Venue:</strong></td><td style="padding: 6px 0;">${booking.venue}</td></tr>` : ''}
                      ${booking.budget ? `<tr><td style="padding: 6px 0;"><strong>Budget:</strong></td><td style="padding: 6px 0; color: #10b981; font-weight: 600;">${booking.budget}</td></tr>` : ''}
                    </table>
                  </div>
                  
                  ${booking.notes ? `
                    <div style="margin-top: 32px; background-color: #ffffff; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                      <p style="font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 12px 0;">Client Message</p>
                      <p style="font-size: 15px; color: #334155; margin: 0; font-style: italic; line-height: 1.6;">"${booking.notes}"</p>
                    </div>
                  ` : ''}
                </div>
              `;
            }

            const htmlBody = `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
              </head>
              <body style="background-color: #f8fafc; font-family: 'Inter', 'Helvetica Neue', Helvetica, Arial, sans-serif; margin: 0; padding: 40px 20px; color: #0f172a; -webkit-font-smoothing: antialiased;">
                <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 40px -15px rgba(0,0,0,0.05), 0 0 0 1px rgba(0,0,0,0.05);">
                  
                  <!-- Header -->
                  <div style="background-color: #0f172a; padding: 40px; text-align: center;">
                    <h1 style="color: #ffffff; font-size: 28px; font-weight: 900; margin: 0; letter-spacing: -1px;">MAGNEVENTS</h1>
                    <p style="color: #94a3b8; font-size: 14px; margin: 8px 0 0 0; font-weight: 500; letter-spacing: 2px; text-transform: uppercase;">Artist Booking Agency</p>
                  </div>

                  <!-- Body -->
                  <div style="padding: 40px;">
                    <h2 style="margin-top: 0; font-size: 24px; color: #0f172a; font-weight: 800; letter-spacing: -0.5px;">Hello ${booking ? booking.client_name : 'there'},</h2>
                    <p style="font-size: 16px; line-height: 1.7; color: #475569; margin-bottom: 32px; white-space: pre-wrap;">${clientMessage}</p>
                    
                    <div style="text-align: center; margin: 32px 0;">
                      <a href="https://magnevents.in/track" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: ${actionColor}; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                        Status: ${actionLabel}
                      </a>
                    </div>

                    <div style="margin-top: 40px; border-left: 4px solid #3b82f6; padding-left: 16px;">
                      <p style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 0;">Best regards,</p>
                      <p style="font-size: 16px; font-weight: 700; color: #3b82f6; margin: 4px 0 0 0;">The Magnevents Team</p>
                    </div>
                  </div>

                  <!-- Context Block -->
                  ${contextHtml}

                  <!-- Footer -->
                  <div style="background-color: #f8fafc; padding: 40px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; font-weight: 600;">Connect with Magnevents</p>
                    <div style="margin-bottom: 24px;">
                      <a href="https://instagram.com/magnevents" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                        <img src="https://cdn-icons-png.flaticon.com/512/2111/2111463.png" alt="Instagram" width="24" height="24" style="opacity: 0.6;">
                      </a>
                      <a href="https://facebook.com/magnevents" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                        <img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" alt="Facebook" width="24" height="24" style="opacity: 0.6;">
                      </a>
                      <a href="https://x.com/magnevents94" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                        <img src="https://cdn-icons-png.flaticon.com/512/5969/5969020.png" alt="X (Twitter)" width="24" height="24" style="opacity: 0.6;">
                      </a>
                      <a href="https://linkedin.com/company/magnevents" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                        <img src="https://cdn-icons-png.flaticon.com/512/3536/3536505.png" alt="LinkedIn" width="24" height="24" style="opacity: 0.6;">
                      </a>
                      <a href="https://magnevents.in" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                        <img src="https://cdn-icons-png.flaticon.com/512/1006/1006771.png" alt="Website" width="24" height="24" style="opacity: 0.6;">
                      </a>
                    </div>
                    <p style="font-size: 12px; color: #94a3b8; margin: 0 0 8px 0;">This email was sent by Magnevents Artist Booking Agency.</p>
                    <p style="font-size: 12px; color: #94a3b8; margin: 0; font-weight: 500;">
                      © ${new Date().getFullYear()} Magnevents. All rights reserved. &nbsp;|&nbsp; <a href="https://magnevents.in/privacy" style="color: #94a3b8; text-decoration: underline;">Privacy</a> &nbsp;|&nbsp; <a href="https://magnevents.in/terms" style="color: #94a3b8; text-decoration: underline;">Terms</a>
                    </p>
                  </div>
                </div>
              </body>
              </html>
            `;

            let emailStatus = 'sent';
            try {
              await transporter.sendMail({
                from: `"Magnevents Bookings" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
                to: booking.client_email,
                replyTo: 'bookings@magnevents.in',
                subject: subject,
                html: htmlBody,
              });
              console.log(`Client email sent successfully for action: ${action}`);
            } catch (mailErr) {
              console.error("Failed to send client email:", mailErr);
              emailStatus = 'failed';
            }
            
            try {
              await supabase.from('emails')
                .insert([{
                  booking_id: booking.id,
                  recipient_email: booking.client_email,
                  subject: subject,
                  body: htmlBody,
                  email_type: action,
                  status: emailStatus,
                  sent_at: new Date().toISOString()
                }]);
            } catch (dbErr) {
              console.error("Failed to log email to database:", dbErr);
            }
          } catch (err) {
            console.error("Outer email block error:", err);
          }
        }
      }
    } else {
      return new NextResponse('Invalid request type', { status: 400 });
    }

    if (error) throw error;

    let bgColor = '#10b981';
    let text = 'Action Processed Successfully!';
    let titleStr = 'Success';
    let icon = '✓';

    if (action === 'approve' || action === 'confirm') {
      bgColor = '#10b981';
      text = 'Request Approved Successfully!';
      titleStr = 'Approved';
      icon = '✓';
    } else if (action === 'more_info') {
      bgColor = '#3b82f6';
      text = 'Client Notified for More Info!';
      titleStr = 'More Info';
      icon = '📞';
    } else if (action === 'unavailable') {
      bgColor = '#f59e0b';
      text = 'Client Notified: Artist Unavailable';
      titleStr = 'Unavailable';
      icon = '🗓️';
    } else if (action === 'reject') {
      bgColor = '#ef4444'; 
      text = 'Request Rejected Successfully!';
      titleStr = 'Rejected';
      icon = '✕';
    }
    
    return new NextResponse(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${titleStr} - Magnevents</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800;900&display=swap');
            
            body {
              font-family: 'Inter', sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              margin: 0;
              background-color: #0B0E14; /* Dark sleek background */
              background-image: radial-gradient(circle at top right, rgba(91, 90, 247, 0.1), transparent 400px), 
                                radial-gradient(circle at bottom left, rgba(91, 90, 247, 0.05), transparent 400px);
            }
            .card {
              text-align: center;
              background: #141824;
              padding: 48px 40px;
              border-radius: 24px;
              box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
              border: 1px solid rgba(255, 255, 255, 0.05);
              max-width: 400px;
              width: 90%;
              animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
            }
            .logo-container {
              margin-bottom: 32px;
            }
            .logo-container img {
              height: 48px;
              width: auto;
            }
            .icon-circle {
              background-color: ${bgColor};
              color: white;
              width: 72px;
              height: 72px;
              border-radius: 50%;
              display: flex;
              justify-content: center;
              align-items: center;
              margin: 0 auto 24px auto;
              font-size: 36px;
              box-shadow: 0 0 24px ${bgColor}66;
              animation: scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) 0.2s both;
            }
            h1 {
              color: #ffffff;
              margin: 0 0 12px 0;
              font-size: 24px;
              font-weight: 800;
              letter-spacing: -0.02em;
            }
            p {
              color: #94a3b8;
              font-size: 15px;
              line-height: 1.6;
              margin: 0;
            }
            .button {
              display: inline-block;
              margin-top: 32px;
              padding: 12px 24px;
              background-color: rgba(255, 255, 255, 0.05);
              color: #ffffff;
              text-decoration: none;
              border-radius: 12px;
              font-weight: 600;
              font-size: 14px;
              transition: all 0.2s;
              border: 1px solid rgba(255, 255, 255, 0.1);
              cursor: pointer;
              font-family: inherit;
            }
            .button:hover {
              background-color: rgba(255, 255, 255, 0.1);
            }
            @keyframes slideUp {
              from { opacity: 0; transform: translateY(20px); }
              to { opacity: 1; transform: translateY(0); }
            }
            @keyframes scaleIn {
              from { opacity: 0; transform: scale(0.5); }
              to { opacity: 1; transform: scale(1); }
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="logo-container">
              <!-- Using the same logo as the dashboard -->
              <img src="/logo.webp" alt="Magnevents Logo" onerror="this.src='https://ui-avatars.com/api/?name=Magnevents&background=0D8ABC&color=fff&rounded=true'"/>
            </div>
            <div class="icon-circle">
              ${icon}
            </div>
            <h1>${text}</h1>
            <p>Your action has been recorded in the database and confirmation emails have been dispatched.</p>
            <button onclick="closeOrRedirect()" class="button">Return to Dashboard</button>
          </div>
          <script>
            function closeOrRedirect() {
              window.close();
              setTimeout(function() {
                window.location.href = '/dashboard';
              }, 100);
            }
          </script>
        </body>
      </html>
    `, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  } catch (err: any) {
    console.error("Action error:", err);
    return new NextResponse('Internal Server Error: ' + err.message, { status: 500 });
  }
}
