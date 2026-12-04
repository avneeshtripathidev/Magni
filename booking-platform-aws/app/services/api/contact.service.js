// Contact Service to handle DB operations and Email building

/**
 * Universal Lead Channel Bifurcation Engine
 * Categorizes leads into 5 clean, distinct channels:
 * 1. GOOGLE_ADS (Paid Search: gclid, gbraid, wbraid, utm_source=google, google_ads forms)
 * 2. QUICK_AD (Fast/Instant booking components: Hero Booking Card, Discount/Diwali popup, Quick availability modal)
 * 3. MAIN_SITE (Main Organic Site: /{category}-in-{city} SEO city pages, /book, artist profiles, directory)
 * 4. ARTIST_REGISTRATION (Performer onboardings via Artist Portal)
 * 5. CALL_REQUEST (Direct callback requests)
 */
export function resolveLeadClassification(data = {}) {
  const isRegister = data.type === 'register' || data.formType === 'register' || data.type === 'artist_registration';
  const isCallRequest = data.type === 'call_request';

  if (isRegister) {
    return {
      channel: 'ARTIST_REGISTRATION',
      code: 'REG',
      icon: '🎤',
      tag: '[ARTIST REGISTRATION]',
      prefix: '🎤 [ARTIST REGISTRATION]',
      fromName: '🎤 ARTIST REGISTRATION - Magnevents',
      badgeTitle: '🎤 ARTIST REGISTRATION APPLICATION',
      badgeColor: '#c084fc',
      badgeBg: 'rgba(168, 85, 247, 0.15)',
      badgeBorder: 'rgba(168, 85, 247, 0.4)',
      cardBg: 'linear-gradient(135deg, rgba(88, 28, 135, 0.4) 0%, rgba(30, 27, 75, 0.4) 100%)',
      cardBorder: 'rgba(168, 85, 247, 0.3)',
      channelHeading: 'New Performer Profile Submission',
      channelDescription: 'Direct application submitted through Magnevents Artist Portal. Review live clips, portfolio, and fee.'
    };
  }

  if (isCallRequest) {
    return {
      channel: 'CALL_REQUEST',
      code: 'CALL',
      icon: '📞',
      tag: '[CALL REQUEST]',
      prefix: '📞 [CALL REQUEST]',
      fromName: '📞 CALL REQUEST - Magnevents',
      badgeTitle: '📞 PRIORITY CALL REQUEST',
      badgeColor: '#38bdf8',
      badgeBg: 'rgba(56, 189, 248, 0.15)',
      badgeBorder: 'rgba(56, 189, 248, 0.4)',
      cardBg: 'linear-gradient(135deg, rgba(12, 74, 110, 0.4) 0%, rgba(15, 23, 42, 0.4) 100%)',
      cardBorder: 'rgba(56, 189, 248, 0.3)',
      channelHeading: 'Client Requested an Instant Callback',
      channelDescription: 'User requested a direct phone call from the artist management desk.'
    };
  }

  const utmSource = (data.utm_source || '').toLowerCase();
  const utmMedium = (data.utm_medium || '').toLowerCase();
  const utmCampaign = (data.utm_campaign || '').toLowerCase();
  const formName = (data.formName || '').toLowerCase();
  const formType = (data.formType || '').toLowerCase();
  const notes = (data.notes || data.internalNotes || data.message || '').toLowerCase();
  const ref = (data.referenceCode || '').toLowerCase();
  const referrer = (data.referrer || '').toLowerCase();

  // 1. STRICT GOOGLE ADS IDENTIFICATION:
  // Must have a real Google ad click ID (gclid, gbraid, wbraid)
  // OR utm_source includes 'google' WITH an explicit paid ad medium (cpc, ppc, paid, ad, google_ad, paidsearch)
  // If utm_medium is 'organic', it is STRICTLY NOT Google Ads!
  const hasAdClickId = !!(data.gclid || data.gbraid || data.wbraid);
  const isPaidMedium = /^(cpc|ppc|paid|google_ad|paidsearch|ad)$/i.test(utmMedium);
  const isPaidGoogleAd = (hasAdClickId || (utmSource.includes('google') && isPaidMedium)) && utmMedium !== 'organic';

  if (isPaidGoogleAd) {
    const clickId = data.gclid || data.gbraid || data.wbraid || '';
    return {
      channel: 'GOOGLE_ADS',
      code: 'GADS',
      icon: '🎯',
      tag: '[GOOGLE ADS]',
      prefix: '🎯 [GOOGLE ADS]',
      fromName: '🎯 GOOGLE ADS - Magnevents',
      badgeTitle: '🎯 GOOGLE ADS (PAID CAMPAIGN LEAD)',
      badgeColor: '#fbbf24',
      badgeBg: 'rgba(251, 191, 36, 0.15)',
      badgeBorder: 'rgba(251, 191, 36, 0.4)',
      cardBg: 'linear-gradient(135deg, rgba(120, 53, 15, 0.4) 0%, rgba(30, 27, 75, 0.3) 100%)',
      cardBorder: 'rgba(251, 191, 36, 0.35)',
      channelHeading: 'Verified Google Ads Paid Campaign Lead',
      channelDescription: `Visitor arrived via Google Paid Search Ads (PPC).${clickId ? ` [Ad Click ID: ${clickId}]` : ''}${data.campaignName ? ` Campaign: "${data.campaignName}"` : ''} Immediate follow-up recommended to maximize ROI.`
    };
  }

  // 2. ORGANIC SEARCH ENGINE DISCOVERY:
  // Visitor searched on Google / Bing / Yahoo organically (free search result)
  const isOrganicSearch = utmMedium === 'organic' || referrer.includes('google.') || referrer.includes('bing.') || referrer.includes('yahoo.');

  if (isOrganicSearch) {
    const searchEngine = referrer.includes('bing.') ? 'Bing' : (referrer.includes('yahoo.') ? 'Yahoo' : 'Google');
    return {
      channel: 'ORGANIC_SEARCH',
      code: 'SEO',
      icon: '🌐',
      tag: '[ORGANIC SEARCH]',
      prefix: '🌐 [ORGANIC SEARCH]',
      fromName: '🌐 ORGANIC SEARCH - Magnevents',
      badgeTitle: `🌐 ORGANIC SEARCH LEAD (${searchEngine.toUpperCase()})`,
      badgeColor: '#34d399',
      badgeBg: 'rgba(52, 211, 153, 0.15)',
      badgeBorder: 'rgba(52, 211, 153, 0.4)',
      cardBg: 'linear-gradient(135deg, rgba(6, 78, 59, 0.4) 0%, rgba(15, 23, 42, 0.4) 100%)',
      cardBorder: 'rgba(52, 211, 153, 0.35)',
      channelHeading: `${searchEngine} Organic Search Discovery (0 Ad Spend)`,
      channelDescription: `Visitor found Magnevents organically via ${searchEngine} Search and landed on ${data.pagePath || data.pageUrl || 'the website'}.${data.formName ? ` Converted via: ${data.formName}.` : ''} 100% free organic traffic.`
    };
  }

  // 2. Quick Ad / Fast Form Checks:
  // - Hero booking widgets (e.g. Hero Booking Card, City Hero Booking Form)
  // - Instant quote / Availability modal
  // - Promotional / Diwali / Welcome offer popup
  // - Fast 10-second request forms
  const isQuickAd = (
    formName.includes('hero') ||
    formName.includes('offer') ||
    formName.includes('instant') ||
    formName.includes('quick') ||
    formName.includes('diwali') ||
    formName.includes('promo') ||
    formName.includes('card') ||
    formType === 'offer' ||
    formType === 'quick' ||
    formType === 'quick_ad' ||
    formType === 'hero_form' ||
    formType === 'instant_lead' ||
    notes.includes('hero lead') ||
    notes.includes('hero booking') ||
    notes.includes('direct hero') ||
    ref.includes('diw') ||
    ref.startsWith('mgn-bk-')
  );

  if (isQuickAd) {
    return {
      channel: 'QUICK_AD',
      code: 'QUICK',
      icon: '⚡',
      tag: '[QUICK AD]',
      prefix: '⚡ [QUICK AD]',
      fromName: '⚡ QUICK AD - Magnevents',
      badgeTitle: '⚡ QUICK AD (FAST CONVERSION FORM)',
      badgeColor: '#38bdf8',
      badgeBg: 'rgba(56, 189, 248, 0.15)',
      badgeBorder: 'rgba(56, 189, 248, 0.4)',
      cardBg: 'linear-gradient(135deg, rgba(8, 51, 68, 0.4) 0%, rgba(15, 23, 42, 0.4) 100%)',
      cardBorder: 'rgba(56, 189, 248, 0.35)',
      channelHeading: 'Fast 10-Second Quick Form Lead',
      channelDescription: `Captured via top page Hero / Instant Quote Card (${data.formName || 'Quick Hero Widget'}). High intent user who submitted fast availability request.`
    };
  }

  // 3. Main Site / Organic SEO Lead (Default)
  // - Programmatic SEO landing pages (e.g. /{category}-in-{city})
  // - Dedicated /book booking page
  // - Artist profile booking
  // - Main navigation / Contact form
  return {
    channel: 'MAIN_SITE',
    code: 'MAIN',
    icon: '🌐',
    tag: '[MAIN SITE]',
    prefix: '🌐 [MAIN SITE]',
    fromName: '🌐 MAIN SITE - Magnevents',
    badgeTitle: '🌐 MAIN SITE (ORGANIC / DIRECT LEAD)',
    badgeColor: '#34d399',
    badgeBg: 'rgba(52, 211, 153, 0.15)',
    badgeBorder: 'rgba(52, 211, 153, 0.4)',
    cardBg: 'linear-gradient(135deg, rgba(6, 78, 59, 0.4) 0%, rgba(15, 23, 42, 0.4) 100%)',
    cardBorder: 'rgba(52, 211, 153, 0.35)',
    channelHeading: 'Main Website & Organic Search Discovery',
    channelDescription: `Organic visitor browsing Magnevents website & city landing pages.${data.pagePath ? ` Landing URL: ${data.pagePath}` : ''}`
  };
}

export const row = (label, value, isLink = false, href = '') => {
  if (!value || value === 'N/A') return '';
  const displayValue = isLink ? `<a href="${href}" style="color: #fbbf24; text-decoration: none; font-weight: 600; word-break: break-word;">${value}</a>` : `<span style="color: #f8fafc; font-weight: 500; word-break: break-word; font-size: 15px;">${value}</span>`;
  return `<tr>
    <td style="padding: 16px 0; width: 35%; max-width: 140px; color: #94a3b8; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">${label}</td>
    <td style="padding: 16px 0; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">${displayValue}</td>
  </tr>`;
};

const BUDGET_LABEL_MAP = {
  '5k_10k': '₹5,000 - ₹10,000',
  '10k_20k': '₹10,000 - ₹20,000',
  '20k_35k': '₹20,000 - ₹35,000',
  '35k_50k': '₹35,000 - ₹50,000',
  '50k_80k': '₹50,000 - ₹80,000',
  '80k_1.2l': '₹80,000 - ₹1,20,000',
  '1.2l_1.5l': '₹1,20,000 - ₹1,50,000',
  '1.5l_2l': '₹1,50,000 - ₹2,00,000',
  '2l_3l': '₹2,00,000 - ₹3,00,000',
  '3l_5l': '₹3,00,000 - ₹5,00,000',
  '5l_plus': '₹5,00,000+',
};

export function escapeEmailHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function extractCleanUserMessage(rawMessage = '') {
  let userMsg = String(rawMessage || '').trim();
  if (!userMsg || userMsg === 'No additional message provided.') return '';
  if (userMsg.startsWith('[ARTIST BOOKING REQUEST]')) {
    const detailsMatch = userMsg.match(/\|\s*Details:\s*([^.]+)/i);
    userMsg = detailsMatch ? detailsMatch[1].trim() : '';
  } else if (
    userMsg.startsWith('[₹99 ARTIST SLOT RESERVED]') ||
    userMsg.startsWith('PAID ₹99 TOKEN') ||
    userMsg.startsWith('Quick Booking:') ||
    userMsg.startsWith('Direct SEO Lead for') ||
    userMsg.startsWith('Package Inquiry for')
  ) {
    return '';
  }
  return userMsg;
}

export function buildWhatsAppCopyText(data = {}, isRegister = false, isCallRequest = false, dbArtistInfo = null) {
  const name = (data.name || '').trim() || (isRegister ? 'Artist Applicant' : 'Event Host');
  const rawPhone = String(data.phone || '').trim();
  let phoneDisplay = rawPhone || 'N/A';
  const digits = rawPhone.replace(/[^0-9]/g, '');
  if (digits.length === 10) {
    phoneDisplay = `+91 ${digits}`;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    phoneDisplay = `+91 ${digits.slice(1)}`;
  } else if (digits.length === 12 && digits.startsWith('91')) {
    phoneDisplay = `+91 ${digits.slice(2)}`;
  }

  const header = isRegister
    ? '*Magnevents Artist Application*'
    : isCallRequest
      ? '*Magnevents Call Request*'
      : '*Magnevents Client Lead*';

  const eventType = isRegister
    ? 'Artist Registration'
    : isCallRequest
      ? 'Callback Request'
      : (data.eventType || data.service || 'Event Booking');

  const rawPage = String(data.pagePath || data.pageUrl || '').trim();
  let pageCity = '';
  if (rawPage) {
    const inMatch = rawPage.match(/-in-([a-z0-9-]+)/i);
    const cityMatch = rawPage.match(/\/city\/([a-z0-9-]+)/i);
    const slugCity = (inMatch?.[1] || cityMatch?.[1] || '').replace(/-/g, ' ').trim();
    if (slugCity) {
      pageCity = slugCity.replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  const detectedLoc = data.detectedLocation && data.detectedLocation !== 'Unknown' ? data.detectedLocation : '';
  const rawLoc = String(data.location || data.city || '').trim();
  const isGenericLoc = !rawLoc || /^(flexible|pan india|tbd|n\/a)$/i.test(rawLoc);
  const location = (!isGenericLoc ? rawLoc : (pageCity || detectedLoc || rawLoc)) || 'Flexible / TBD';
  const dateDisplay = String(data.date || '').trim() || 'Flexible / TBD';

  const artistNameVal =
    typeof data.selectedArtist === 'object' && data.selectedArtist
      ? (data.selectedArtist.name || dbArtistInfo?.alias || '')
      : (data.selectedArtist || data.artistName || dbArtistInfo?.alias || '');
  const typeVal = data.artistType && data.artistType.length > 0
    ? (Array.isArray(data.artistType) ? data.artistType.join(', ') : data.artistType)
    : (data.category || '');
  const artistSummary = [artistNameVal, typeVal].filter(Boolean).join(' • ');

  const rawBudget = String(data.budget || (data.price ? `₹${data.price}` : '') || '').trim();
  const budgetDisplay = BUDGET_LABEL_MAP[rawBudget.toLowerCase()] || rawBudget;
  const cleanNote = extractCleanUserMessage(data.message || data.eventDetails || data.bio || '');

  const lines = [
    header,
    `Phone: ${phoneDisplay}`,
    `Name: ${name}`,
    `${isRegister ? 'Category' : 'Event'}: ${eventType}`,
    `Location: ${location}`,
  ];
  if (!isRegister) {
    lines.push(`Date: ${dateDisplay}`);
  }
  if (artistSummary) {
    lines.push(`Artist / Preference: ${artistSummary}`);
  } else if (!isRegister && data.service && data.service !== eventType) {
    lines.push(`Service: ${data.service}`);
  }
  if (budgetDisplay) {
    lines.push(`Budget: ${budgetDisplay}`);
  }
  if (rawPage) {
    lines.push(`Query Page: ${rawPage}`);
  }
  if (cleanNote) {
    lines.push(`Note: ${cleanNote.slice(0, 240)}`);
  }
  return lines.join('\n');
}

export function buildWhatsAppCopySection(data = {}, isRegister = false, isCallRequest = false, dbArtistInfo = null) {
  const wpText = buildWhatsAppCopyText(data, isRegister, isCallRequest, dbArtistInfo);
  const shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(wpText)}`;
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'https://admin.magnevents.in';
  const copyUrl = isRegister ? `${adminUrl}/dashboard/artist-requests` : `${adminUrl}/dashboard/requests`;

  return `
    <div style="max-width: 440px; margin: 28px auto 0; background-color: #0f172a; border: 1px solid rgba(37, 211, 102, 0.35); border-radius: 14px; padding: 18px 18px 16px; text-align: left;">
      <div style="font-size: 11px; font-weight: 800; color: #25D366; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 6px;">
        📋 Copy-Paste for WhatsApp
      </div>
      <div style="font-size: 12px; color: #94a3b8; margin-bottom: 10px;">
        Tap &amp; hold or select the summary below to copy client phone &amp; event details:
      </div>
      <pre style="margin: 0 0 14px 0; padding: 14px; background-color: #020617; border: 1px dashed rgba(37, 211, 102, 0.4); border-radius: 10px; color: #f8fafc; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12.5px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; user-select: all; -webkit-user-select: all;">${escapeEmailHtml(wpText)}</pre>
      <div style="text-align: center;">
        <a href="${copyUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: rgba(56, 189, 248, 0.14); color: #38bdf8; padding: 10px 16px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 13px; border: 1px solid rgba(56, 189, 248, 0.4); margin: 4px;">
          📋 Copy Summary
        </a>
        <a href="${shareUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: rgba(37, 211, 102, 0.14); color: #4ade80; padding: 10px 16px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 13px; border: 1px solid rgba(37, 211, 102, 0.4); margin: 4px;">
          📲 Forward Summary on WhatsApp
        </a>
      </div>
    </div>
  `;
}

export const buildSection = (title, contentHTML) => {
    if (!contentHTML || contentHTML.trim() === '') return '';
    return `
      <div style="margin-bottom: 32px; background-color: #1e293b; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.3);">
        <div style="background: linear-gradient(90deg, rgba(251, 191, 36, 0.1) 0%, transparent 100%); padding: 18px 24px; border-bottom: 1px solid rgba(255,255,255,0.05); border-top-left-radius: 16px; border-top-right-radius: 16px;">
          <h4 style="font-size: 12px; font-weight: 700; color: #fbbf24; text-transform: uppercase; letter-spacing: 2px; margin: 0;">${title}</h4>
        </div>
        <div style="padding: 8px 24px;">
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
            ${contentHTML}
          </table>
        </div>
    </div>
  `;
};

export const parseDevice = (uaString = '', clientDeviceType = '') => {
  let device = '';
  let os = '';
  let browser = '';

  const ua = (uaString || '').toLowerCase();

  // 1. Detect OS & Device type
  if (ua.includes('iphone')) {
    device = '📱 iPhone';
    os = 'iOS';
  } else if (ua.includes('ipad')) {
    device = '📱 iPad';
    os = 'iPadOS';
  } else if (ua.includes('android')) {
    const isTablet = !ua.includes('mobile') || ua.includes('tablet');
    device = isTablet ? '📱 Android Tablet' : '📱 Android Mobile';
    os = 'Android';
  } else if (ua.includes('windows nt 10.0')) {
    device = '💻 Windows PC';
    os = 'Windows 10/11';
  } else if (ua.includes('windows')) {
    device = '💻 Windows PC';
    os = 'Windows';
  } else if (ua.includes('macintosh') || ua.includes('mac os x')) {
    device = '💻 Apple Mac';
    os = 'macOS';
  } else if (ua.includes('cros')) {
    device = '💻 Chromebook';
    os = 'ChromeOS';
  } else if (ua.includes('linux')) {
    device = '💻 Linux PC';
    os = 'Linux';
  } else if (clientDeviceType === 'M' || clientDeviceType === 'Mobile') {
    device = '📱 Mobile Device';
  } else if (clientDeviceType === 'T' || clientDeviceType === 'Tablet') {
    device = '📱 Tablet Device';
  } else if (clientDeviceType === 'D' || clientDeviceType === 'Desktop') {
    device = '💻 Desktop PC';
  } else if (clientDeviceType) {
    device = clientDeviceType;
  }

  // 2. Detect Browser
  if (ua.includes('edg/')) {
    browser = 'Edge';
  } else if (ua.includes('opr/') || ua.includes('opera')) {
    browser = 'Opera';
  } else if (ua.includes('samsungbrowser')) {
    browser = 'Samsung Internet';
  } else if (ua.includes('chrome') || ua.includes('crios')) {
    browser = 'Chrome';
  } else if (ua.includes('firefox') || ua.includes('fxios')) {
    browser = 'Firefox';
  } else if (ua.includes('safari') && !ua.includes('chrome')) {
    browser = 'Safari';
  }

  const parts = [];
  if (device) parts.push(device);
  if (os && !device.includes(os)) parts.push(os);
  if (browser) parts.push(browser);

  return parts.length > 0 ? parts.join(' • ') : (clientDeviceType === 'M' ? '📱 Mobile' : clientDeviceType === 'T' ? '📱 Tablet' : clientDeviceType === 'D' ? '💻 Desktop' : '💻 Desktop');
};

export const buildEmailTemplate = (data, isRegister, isCallRequest, dbArtistInfo, coverPhotoHtml) => {
  let contentSections = '';
  const leadClassification = resolveLeadClassification(data);
  const deviceDisplay = data.device || data.deviceInfo || parseDevice(data.userAgent, data.deviceType);
  
  // High-visibility Lead Channel Badge Banner at top of email body
  const channelBadgeHtml = `
    <div style="margin-bottom: 24px; padding: 18px 20px; border-radius: 14px; background: ${leadClassification.cardBg}; border: 1px solid ${leadClassification.cardBorder}; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
        <span style="font-size: 11px; font-weight: 800; color: ${leadClassification.badgeColor}; text-transform: uppercase; letter-spacing: 1.5px;">
          ${leadClassification.icon} Lead Channel Bifurcation
        </span>
        <span style="display: inline-block; background: ${leadClassification.badgeBg}; color: ${leadClassification.badgeColor}; border: 1px solid ${leadClassification.badgeBorder}; padding: 4px 12px; border-radius: 20px; font-weight: 800; font-size: 11px; letter-spacing: 0.5px;">
          ${leadClassification.tag}
        </span>
      </div>
      <div style="font-size: 17px; font-weight: 800; color: #ffffff; margin-bottom: 6px;">
        ${leadClassification.channelHeading}
      </div>
      <div style="font-size: 13px; color: #cbd5e1; line-height: 1.5;">
        ${leadClassification.channelDescription}
      </div>
    </div>
  `;
  contentSections += channelBadgeHtml;

  if (isRegister) {
    contentSections += buildSection('🎤 Artist Details', 
      row('Artist Name', data.name) +
      row('Email', data.email, true, `mailto:${data.email}`) +
      row('Phone', data.phone, true, `tel:${data.phone}`) +
      (deviceDisplay ? row('Device', deviceDisplay) : '') +
      row('Category', data.category) +
      row('City / Location', (data.city || data.location) ? `${data.city || data.location}${data.ipAddress ? ` (IP: ${data.ipAddress})` : ''}` : (data.detectedLocation ? `${data.detectedLocation} (via IP${data.ipAddress ? ': ' + data.ipAddress : ''})` : (data.ipAddress ? `IP: ${data.ipAddress}` : 'Flexible / Pan-India'))) +
      row('Price', data.price ? '₹' + data.price : 'N/A')
    );
    contentSections += buildSection('🎵 Portfolio & Socials', row('Portfolio', data.portfolio, true, data.portfolio));
    
    const formUrl = data.formLink || data.pageUrl || '';
    if (formUrl || data.formName || data.formNumber) {
      if (formUrl) {
        const extraLabel = data.formName ? `<div style="margin-top: 4px; font-size: 12px; color: #94a3b8; font-weight: 400;">(${data.formName})</div>` : '';
        const linkDisplay = `<a href="${formUrl}" target="_blank" style="color: #fbbf24; text-decoration: underline; font-weight: 600; word-break: break-all;">${formUrl} ↗</a>${extraLabel}`;
        contentSections += buildSection('📋 Source Form', `<tr>
          <td style="padding: 16px 0; width: 35%; max-width: 140px; color: #94a3b8; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">Form Link</td>
          <td style="padding: 16px 0; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">${linkDisplay}</td>
        </tr>`);
      } else {
        contentSections += buildSection('📋 Source Form', row('Form Link', (data.formName || data.formNumber)));
      }
    }

    if (data.bio && data.bio.trim() && data.bio !== 'No bio provided.') {
      contentSections += buildSection('🎭 Bio & Experience', `<tr><td style="padding: 8px 0; color: #fbbf24;">${data.bio}</td></tr>`);
    }
  } else {
    contentSections += buildSection('👤 User & Contact Details', 
      row('Name', data.name) +
      row('Email', data.email, true, `mailto:${data.email}`) +
      row('Phone', data.phone, true, `tel:${data.phone}`) +
      (deviceDisplay ? row('Device', deviceDisplay) : '') +
      (data.ipAddress ? row('IP Address', data.ipAddress) : '')
    );
    const artistNameVal = typeof data.selectedArtist === 'object' && data.selectedArtist ? (data.selectedArtist.name || '') : (data.selectedArtist || data.artistName || '');
    contentSections += buildSection('📅 Event Details', 
      row('Event Type', data.eventType) +
      row('Event Date', data.date) +
      row('Event Location', (data.location || data.city) ? `${data.location || data.city}${data.ipAddress ? ` (IP: ${data.ipAddress})` : ''}` : (data.detectedLocation ? `${data.detectedLocation} (via IP${data.ipAddress ? ': ' + data.ipAddress : ''})` : (data.ipAddress ? `IP: ${data.ipAddress}` : 'Flexible / TBD'))) +
      row('Requested Artist', artistNameVal) +
      row('Requested Type', data.artistType && data.artistType.length > 0 ? (Array.isArray(data.artistType) ? data.artistType.join(', ') : data.artistType) : '') +
      row('Budget', data.budget)
    );

    // 🌐 Lead Attribution & Search Context
    let contextHtml = '';
    const channelTagHtml = `<span style="display: inline-block; background: ${leadClassification.badgeBg}; color: ${leadClassification.badgeColor}; border: 1px solid ${leadClassification.badgeBorder}; padding: 4px 12px; border-radius: 16px; font-weight: 800; font-size: 12px; letter-spacing: 0.5px;">${leadClassification.tag} ${leadClassification.channel}</span>`;
    contextHtml += `<tr>
      <td style="padding: 16px 0; width: 35%; max-width: 140px; color: #94a3b8; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">Channel Classification</td>
      <td style="padding: 16px 0; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">${channelTagHtml}</td>
    </tr>`;

    if (data.formName || data.formType) {
      contextHtml += row('Source Form', data.formName || data.formType);
    }
    if (data.gclid) {
      contextHtml += row('Google Click ID (GCLID)', data.gclid);
    }
    if (data.gbraid) {
      contextHtml += row('Google GBRAID (iOS)', data.gbraid);
    }
    if (data.wbraid) {
      contextHtml += row('Google WBRAID (Web)', data.wbraid);
    }
    if (data.campaignName || data.campaignId) {
      contextHtml += row('Ad Campaign', `${data.campaignName || ''}${data.campaignId ? ` (ID: ${data.campaignId})` : ''}`);
    }
    if (data.utm_source || data.utm_medium) {
      contextHtml += row('UTM Attribution', `${data.utm_source || 'direct'} / ${data.utm_medium || 'none'}${data.utm_campaign ? ` [Campaign: ${data.utm_campaign}]` : ''}`);
    }
    if (data.pageUrl) {
      contextHtml += row('Page URL / Endpoint', data.pageUrl, true, data.pageUrl);
    } else if (data.pagePath) {
      contextHtml += row('Page Endpoint', data.pagePath);
    }
    if (data.keywords) {
      const kwFormatted = `<span style="display: inline-block; background: rgba(251, 191, 36, 0.15); color: #fbbf24; padding: 4px 12px; border-radius: 20px; font-weight: 700; font-size: 13px; border: 1px solid rgba(251, 191, 36, 0.35); letter-spacing: 0.5px;">🔍 ${data.keywords}</span>`;
      contextHtml += `<tr>
        <td style="padding: 16px 0; width: 35%; max-width: 140px; color: #94a3b8; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">Keywords Used</td>
        <td style="padding: 16px 0; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">${kwFormatted}</td>
      </tr>`;
    }
    if (data.referrer) {
      contextHtml += row('Traffic Source', data.referrer);
    }
    if (contextHtml) {
      contentSections += buildSection('🌐 Lead Channel & Attribution Context', contextHtml);
    }

    // 📍 User Location & Geolocation (Silent IP-Based, No Permission Prompt)
    let geoHtml = '';
    if (data.detectedLocation) geoHtml += row('Detected Location', data.detectedLocation);
    if (data.city) geoHtml += row('City', data.city);
    if (data.region || data.state) geoHtml += row('State / Region', data.region || data.state);
    if (data.country) geoHtml += row('Country', data.country);
    if (data.isp) geoHtml += row('ISP / Network', data.isp);
    if (data.ipAddress) geoHtml += row('Client IP', data.ipAddress);
    if (data.latitude && data.longitude) {
      geoHtml += row('Coordinates', `${data.latitude}, ${data.longitude}`);
      const mapsUrl = `https://www.google.com/maps?q=${data.latitude},${data.longitude}`;
      geoHtml += row('Google Maps', 'View on Google Maps 🗺️', true, mapsUrl);
    }
    if (geoHtml) {
      contentSections += buildSection('📍 User Location & Geolocation', geoHtml);
    }

    if (coverPhotoHtml) {
      contentSections += coverPhotoHtml;
    }

    const formUrl = data.formLink || data.pageUrl || '';
    if (formUrl || data.formName || data.formNumber) {
      if (formUrl) {
        const extraLabel = data.formName ? `<div style="margin-top: 4px; font-size: 12px; color: #94a3b8; font-weight: 400;">(${data.formName})</div>` : '';
        const linkDisplay = `<a href="${formUrl}" target="_blank" style="color: #fbbf24; text-decoration: underline; font-weight: 600; word-break: break-all;">${formUrl} ↗</a>${extraLabel}`;
        contentSections += buildSection('📋 Source Form', `<tr>
          <td style="padding: 16px 0; width: 35%; max-width: 140px; color: #94a3b8; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">Form Link</td>
          <td style="padding: 16px 0; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,0.05);">${linkDisplay}</td>
        </tr>`);
      } else {
        contentSections += buildSection('📋 Source Form', row('Form Link', (data.formName || data.formNumber)));
      }
    }

    // Only display 'Additional Message' if user actually filled one in
    const userMsg = extractCleanUserMessage(data.message);

    if (userMsg) {
      contentSections += buildSection('📝 Additional Message', `<tr><td style="padding: 16px; background-color: #f8fafc; border-radius: 8px; font-style: italic; color: #475569; border: 1px solid #e2e8f0;">"${userMsg}"</td></tr>`);
    }

    if (dbArtistInfo) {
      let details = '';
      const keys = Object.keys(dbArtistInfo);
      for (const key of keys) {
          if (['id', 'created_at', 'updated_at', 'artist_images', 'images', 'bio', 'cover_image_url', 'created_by', 'adminProfile'].includes(key)) continue;
          if (dbArtistInfo[key] === null || dbArtistInfo[key] === undefined || dbArtistInfo[key] === '') continue;
          
          const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          let valStr = String(dbArtistInfo[key]);
          if (valStr.length > 200) valStr = valStr.substring(0, 200) + '...';
          details += row(label, valStr);
      }
      contentSections += buildSection('✨ Requested Artist Details', details);
      
      if (dbArtistInfo.adminProfile) {
        const ap = dbArtistInfo.adminProfile;
        let adminDetails = '';
        if (ap.avatar_url) {
          adminDetails += `<tr><td colspan="2" style="text-align: center; padding-bottom: 24px;"><img src="${ap.avatar_url}" alt="Admin Avatar" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover; border: 3px solid #3b82f6; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);" /></td></tr>`;
        }
        adminDetails += row('Admin Name', ap.full_name || ap.username || 'Admin');
        adminDetails += row('Admin Email', ap.email, true, `mailto:${ap.email}`);
        adminDetails += row('Admin Phone', ap.phone_no, true, `tel:${ap.phone_no}`);
        contentSections += buildSection('👑 Artist Manager / Agent Details', adminDetails);
      }
    }
  }

  return contentSections;
};
