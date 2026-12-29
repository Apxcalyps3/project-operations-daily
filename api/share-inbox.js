import {
  isSupabaseAdminConfigured,
  getSupabaseAdmin,
  verifySupabaseBearerToken,
} from './_lib/supabaseAdmin.js';

const JSON_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status, headers: JSON_HEADERS });
}

function mapDirectShare(row) {
  return {
    id: row.id,
    senderName: row.sender_name || 'Operator',
    recipientName: row.recipient_name || 'Operator',
    kind: row.kind,
    mode: row.mode,
    course: row.course,
    title: row.title,
    note: row.note,
    payload: row.payload,
    isRead: Boolean(row.is_read),
    isDismissed: Boolean(row.is_dismissed),
    createdAt: row.created_at,
  };
}

export async function GET(request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonResponse({ ok: true, received: [], sent: [], unreadCount: 0, configured: false });
    }

    const authResult = await verifySupabaseBearerToken(request);
    if (!authResult.ok) {
      return jsonResponse({ ok: false, error: authResult.error }, authResult.status);
    }

    const uid = authResult.user.uid;
    const supabase = getSupabaseAdmin();

    const [{ data: receivedRows, error: recvErr }, { data: sentRows, error: sentErr }] =
      await Promise.all([
        supabase
          .from('direct_shares')
          .select('id, sender_name, recipient_name, kind, mode, course, title, note, payload, is_read, is_dismissed, created_at')
          .eq('recipient_id', uid)
          .eq('is_dismissed', false)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('direct_shares')
          .select('id, sender_name, recipient_name, kind, mode, course, title, note, payload, is_read, is_dismissed, created_at')
          .eq('sender_id', uid)
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

    if (recvErr) throw recvErr;
    if (sentErr) throw sentErr;

    const received = (receivedRows || []).map(mapDirectShare);
    const sent = (sentRows || []).map(mapDirectShare);
    const unreadCount = received.filter((item) => !item.isRead).length;

    return jsonResponse({ ok: true, received, sent, unreadCount, configured: true });
  } catch (err) {
    console.error('[share-inbox GET] Error:', err?.message || err);
    return jsonResponse({ ok: false, error: 'FAILED TO LOAD SHARED INBOX.' }, 500);
  }
}

export async function PATCH(request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonResponse({ ok: false, error: 'SHARE SERVICE NOT CONFIGURED.' }, 503);
    }

    const authResult = await verifySupabaseBearerToken(request);
    if (!authResult.ok) {
      return jsonResponse({ ok: false, error: authResult.error }, authResult.status);
    }

    let body = {};
    try {
      body = (await request.json()) || {};
    } catch {
      body = {};
    }

    const uid = authResult.user.uid;
    const supabase = getSupabaseAdmin();

    if (body.markAllRead === true) {
      const { error } = await supabase
        .from('direct_shares')
        .update({ is_read: true })
        .eq('recipient_id', uid)
        .eq('is_dismissed', false)
        .eq('is_read', false);
      if (error) throw error;
      return jsonResponse({ ok: true });
    }

    const id = String(body.id || '').trim();
    if (!id) {
      return jsonResponse({ ok: false, error: 'SHARE ID IS REQUIRED.' }, 400);
    }

    const patch = {};
    if (typeof body.isRead === 'boolean') patch.is_read = body.isRead;
    if (typeof body.isDismissed === 'boolean') {
      patch.is_dismissed = body.isDismissed;
      if (body.isDismissed) patch.is_read = true;
    }

    if (Object.keys(patch).length === 0) {
      return jsonResponse({ ok: false, error: 'NO VALID UPDATE FIELDS PROVIDED.' }, 400);
    }

    const { error } = await supabase
      .from('direct_shares')
      .update(patch)
      .eq('id', id)
      .eq('recipient_id', uid);

    if (error) throw error;
    return jsonResponse({ ok: true });
  } catch (err) {
    console.error('[share-inbox PATCH] Error:', err?.message || err);
    return jsonResponse({ ok: false, error: 'FAILED TO UPDATE SHARED ITEM.' }, 500);
  }
}
