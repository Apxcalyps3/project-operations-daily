import {
  isSupabaseAdminConfigured,
  getSupabaseAdmin,
  verifySupabaseBearerToken,
} from './_lib/supabaseAdmin.js';
import {
  generateShareCode,
  validateAndSanitizeShareInput,
} from './_lib/shareValidation.js';

const JSON_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status, headers: JSON_HEADERS });
}

export async function POST(request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonResponse(
        {
          ok: false,
          fallbackAllowed: true,
          error: 'SHARE LINK DATABASE IS NOT CONFIGURED. USING STATELESS LINK FALLBACK.',
        },
        503
      );
    }

    let body = null;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID JSON REQUEST BODY.' }, 400);
    }

    const validation = validateAndSanitizeShareInput(body);
    if (!validation.ok) {
      return jsonResponse({ ok: false, error: validation.error }, 400);
    }

    const supabase = getSupabaseAdmin();

    // Optional Bearer auth: guests can also create short links.
    let senderId = null;
    let senderName = 'Guest Operator';
    const authHeader = request.headers.get('authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      const authResult = await verifySupabaseBearerToken(request);
      if (authResult.ok) {
        senderId = authResult.user.uid;
        const { data: profile } = await supabase
          .from('profiles')
          .select('display_name')
          .eq('id', senderId)
          .maybeSingle();
        senderName = String(profile?.display_name || authResult.user.displayName || 'Operator')
          .trim()
          .slice(0, 120);
      }
    }

    // Burst rate limiting for signed-in users (max 20 links per 10 minutes).
    if (senderId) {
      const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from('shared_links')
        .select('code', { count: 'exact', head: true })
        .eq('sender_id', senderId)
        .gte('created_at', tenMinAgo);
      if (typeof count === 'number' && count >= 20) {
        return jsonResponse(
          { ok: false, error: 'RATE LIMIT REACHED. PLEASE WAIT A FEW MINUTES BEFORE CREATING MORE LINKS.' },
          429
        );
      }
    }

    const rawExpiry = body?.expiryDays;
    let expiresAt = null;
    if (rawExpiry !== null && rawExpiry !== 0 && rawExpiry !== 'never') {
      const days = Number.isFinite(Number(rawExpiry)) ? Math.min(365, Math.max(1, Math.floor(Number(rawExpiry)))) : 30;
      expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    }

    const { kind, mode, course, title, note, payload } = validation.sanitized;

    let code = '';
    let insertError = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      code = generateShareCode(10);
      const { error } = await supabase.from('shared_links').insert({
        code,
        kind,
        mode,
        course,
        title,
        note,
        sender_id: senderId,
        sender_name: senderName,
        payload,
        payload_bytes: validation.payloadBytes,
        expires_at: expiresAt,
      });
      if (!error) {
        insertError = null;
        break;
      }
      insertError = error;
      if (error.code !== '23505') break; // retry only on unique code collision
    }

    if (insertError) throw insertError;

    const origin = (process.env.APP_PUBLIC_URL || request.headers.get('origin') || '').replace(/\/+$/, '');
    const shareUrl = origin ? `${origin}/#/share/${code}` : `/#/share/${code}`;

    return jsonResponse({
      ok: true,
      code,
      shareUrl,
      expiresAt,
      senderName,
    });
  } catch (err) {
    console.error('[share-create] Error:', err?.message || err);
    return jsonResponse(
      { ok: false, fallbackAllowed: true, error: 'FAILED TO CREATE SHARE LINK.' },
      500
    );
  }
}
