import {
  isSupabaseAdminConfigured,
  getSupabaseAdmin,
  verifySupabaseBearerToken,
} from './_lib/supabaseAdmin.js';
import { validateAndSanitizeShareInput } from './_lib/shareValidation.js';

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
        { ok: false, error: 'DIRECT SEND SERVICE IS NOT CONFIGURED ON THE SERVER YET.' },
        503
      );
    }

    const authResult = await verifySupabaseBearerToken(request);
    if (!authResult.ok) {
      return jsonResponse({ ok: false, error: authResult.error }, authResult.status);
    }

    let body = null;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID JSON REQUEST BODY.' }, 400);
    }

    const recipientQuery = String(body?.recipientQuery || '').trim().slice(0, 254);
    if (!recipientQuery || recipientQuery.length < 2) {
      return jsonResponse(
        { ok: false, error: 'ENTER A RECIPIENT EMAIL OR DISPLAY NAME.' },
        400
      );
    }

    const validation = validateAndSanitizeShareInput(body);
    if (!validation.ok) {
      return jsonResponse({ ok: false, error: validation.error }, 400);
    }

    const supabase = getSupabaseAdmin();
    const senderId = authResult.user.uid;

    // Rate limit: max 30 direct sends per sender per hour.
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from('direct_shares')
      .select('id', { count: 'exact', head: true })
      .eq('sender_id', senderId)
      .gte('created_at', oneHourAgo);

    if (typeof count === 'number' && count >= 30) {
      return jsonResponse(
        { ok: false, error: 'HOURLY SEND LIMIT REACHED (30). PLEASE TRY AGAIN LATER.' },
        429
      );
    }

    // Exact case-insensitive lookup server-side (prevents public email scraping/enumeration).
    const looksLikeEmail = recipientQuery.includes('@');
    const escapeLike = (str) => str.replace(/[\\%_]/g, '\\$&');
    const safePattern = escapeLike(recipientQuery);

    let recipient = null;
    if (looksLikeEmail) {
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name, email')
        .ilike('email', safePattern)
        .limit(1)
        .maybeSingle();
      recipient = data || null;
    } else {
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name')
        .ilike('display_name', safePattern)
        .limit(2);
      if (Array.isArray(data) && data.length === 1) {
        recipient = data[0];
      } else if (Array.isArray(data) && data.length > 1) {
        return jsonResponse(
          { ok: false, error: 'MULTIPLE OPERATORS SHARE THAT DISPLAY NAME. PLEASE USE THEIR EXACT EMAIL.' },
          409
        );
      }
    }

    if (!recipient) {
      return jsonResponse(
        { ok: false, error: 'NO REGISTERED OPERATOR FOUND MATCHING THAT EMAIL OR DISPLAY NAME.' },
        404
      );
    }

    if (recipient.id === senderId) {
      return jsonResponse(
        { ok: false, error: 'YOU CANNOT SEND A SHARED ITEM TO YOURSELF.' },
        400
      );
    }

    const { data: senderProfile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', senderId)
      .maybeSingle();

    const senderName = String(senderProfile?.display_name || authResult.user.displayName || 'Operator')
      .trim()
      .slice(0, 120);
    const recipientName = String(recipient.display_name || 'Operator').trim().slice(0, 120);

    const { kind, mode, course, title, note, payload } = validation.sanitized;

    const { data: inserted, error: insertErr } = await supabase
      .from('direct_shares')
      .insert({
        sender_id: senderId,
        sender_name: senderName,
        recipient_id: recipient.id,
        recipient_name: recipientName,
        kind,
        mode,
        course,
        title,
        note,
        payload,
      })
      .select('id, created_at')
      .single();

    if (insertErr) throw insertErr;

    return jsonResponse({
      ok: true,
      shareId: inserted.id,
      recipientName,
      createdAt: inserted.created_at,
    });
  } catch (err) {
    console.error('[share-send] Error:', err?.message || err);
    return jsonResponse({ ok: false, error: 'FAILED TO SEND SHARED ITEM.' }, 500);
  }
}
