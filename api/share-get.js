import {
  isSupabaseAdminConfigured,
  getSupabaseAdmin,
} from './_lib/supabaseAdmin.js';
import { isValidShareCode } from './_lib/shareValidation.js';

const JSON_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status, headers: JSON_HEADERS });
}

export async function GET(request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonResponse(
        { ok: false, error: 'SHARE LINK SERVICE IS NOT CONFIGURED ON THE SERVER.' },
        503
      );
    }

    const url = new URL(request.url);
    const code = (url.searchParams.get('code') || '').trim();
    if (!isValidShareCode(code)) {
      return jsonResponse({ ok: false, error: 'INVALID SHARE CODE FORMAT.' }, 400);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('shared_links')
      .select('code, kind, mode, course, title, note, sender_name, payload, view_count, expires_at, created_at')
      .eq('code', code)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return jsonResponse({ ok: false, error: 'SHARE LINK NOT FOUND OR HAS BEEN REMOVED.' }, 404);
    }

    if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) {
      return jsonResponse({ ok: false, error: 'THIS SHARE LINK HAS EXPIRED.' }, 410);
    }

    // Best-effort view count increment (never fails the read).
    supabase
      .from('shared_links')
      .update({ view_count: (Number(data.view_count) || 0) + 1 })
      .eq('code', code)
      .then(() => {})
      .catch(() => {});

    return jsonResponse({
      ok: true,
      share: {
        code: data.code,
        kind: data.kind,
        mode: data.mode,
        course: data.course,
        title: data.title,
        note: data.note,
        senderName: data.sender_name || 'Operator',
        payload: data.payload,
        createdAt: data.created_at,
        expiresAt: data.expires_at,
        viewCount: (Number(data.view_count) || 0) + 1,
      },
    });
  } catch (err) {
    console.error('[share-get] Error:', err?.message || err);
    return jsonResponse({ ok: false, error: 'FAILED TO LOAD SHARED ITEM.' }, 500);
  }
}
