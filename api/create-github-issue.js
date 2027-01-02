/**
 * api/create-github-issue.js
 * Vercel Serverless Function (Web Fetch API handler) to publish Bug Reports
 * and Recommendations directly as GitHub Issues using server-side env vars:
 *   - GITHUB_TOKEN (fine-grained PAT with Issues: Read & Write)
 *   - GITHUB_REPO  (e.g. "owner/repo")
 */

const JSON_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status, headers: JSON_HEADERS });
}

function sanitizeLine(value, maxLen = 120) {
  return String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizeType(raw) {
  const s = String(raw || '').trim().toUpperCase();
  return s.includes('RECOMMEND') || s.includes('ENHANC') || s.includes('FEATURE')
    ? 'RECOMMENDATION'
    : 'BUG';
}

function normalizeSeverityLabel(raw) {
  const s = String(raw || 'medium').trim().toLowerCase();
  if (s.includes('high') || s.includes('critical')) return 'severity:high';
  if (s.includes('low')) return 'severity:low';
  return 'severity:medium';
}

function buildFallbackUrl(repo, title, body, labels) {
  const safeRepo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(String(repo || ''))
    ? String(repo).trim()
    : 'project-operationsresearch/project-operations-daily';
  const params = new URLSearchParams();
  params.set('title', title);
  params.set('body', body);
  if (Array.isArray(labels) && labels.length > 0) {
    params.set('labels', labels.join(','));
  }
  return `https://github.com/${safeRepo}/issues/new?${params.toString()}`;
}

export async function POST(request) {
  try {
    let body = {};
    try {
      body = (await request.json()) || {};
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID JSON PAYLOAD.' }, 400);
    }

    // Honeypot spam trap — silently succeed without calling GitHub
    if (String(body.website || '').trim().length > 0) {
      return jsonResponse({ ok: true, ignored: true }, 200);
    }

    const type = normalizeType(body.type);
    const moduleName = sanitizeLine(body.module || 'General', 80) || 'General';
    const severity = sanitizeLine(body.severity || 'Medium', 40) || 'Medium';
    const category = sanitizeLine(body.category || '', 80);
    const description = String(body.description || '').trim();
    const contact = sanitizeLine(body.contact || '', 200);
    const appVersion = sanitizeLine(body.appVersion || 'POD.VER.8.0.0', 40);
    const pageUrl = sanitizeLine(body.pageUrl || '', 300);

    if (!description) {
      return jsonResponse(
        { ok: false, error: 'DESCRIPTION IS REQUIRED.' },
        400
      );
    }
    if (description.length > 2000) {
      return jsonResponse(
        { ok: false, error: 'DESCRIPTION MUST BE 2000 CHARACTERS OR LESS.' },
        400
      );
    }

    const summarySnippet = description.replace(/[\r\n]+/g, ' ').slice(0, 60);
    const title = `[${type}][${moduleName}] ${summarySnippet}${description.length > 60 ? '...' : ''}`;
    const labels =
      type === 'BUG'
        ? ['bug', normalizeSeverityLabel(severity)]
        : ['enhancement'];

    const timestamp = new Date().toISOString();
    const markdownBody = [
      `## ${type === 'BUG' ? 'Bug Report' : 'Recommendation'}`,
      '',
      `- **Type:** ${type === 'BUG' ? 'Bug Report' : 'Recommendation'}`,
      `- **Module:** ${moduleName}`,
      type === 'BUG'
        ? `- **Severity:** ${severity}`
        : `- **Category:** ${category || 'General Enhancement'}`,
      `- **App Version:** \`${appVersion}\``,
      pageUrl ? `- **Page URL:** ${pageUrl}` : null,
      `- **Submitted:** ${timestamp}`,
      contact ? `- **Contact:** ${contact}` : null,
      '',
      '### Description / Steps',
      '',
      description,
      '',
      '---',
      `_Submitted automatically from Project Operations Daily ${appVersion} Settings → Review._`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const repo = String(process.env.GITHUB_REPO || '').trim();
    const token = String(process.env.GITHUB_TOKEN || '').trim();
    const fallbackUrl = buildFallbackUrl(repo, title, markdownBody, labels);

    if (!token || !repo || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
      return jsonResponse(
        {
          ok: false,
          configured: false,
          fallbackUrl,
          error: 'GITHUB_TOKEN or GITHUB_REPO is not configured on the server.',
        },
        200
      );
    }

    const [owner, repoName] = repo.split('/');
    const endpoint = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/issues`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'Project-Operations-Daily-v8',
    };

    let ghResp = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title, body: markdownBody, labels }),
    });

    // If custom labels fail validation (e.g. repo doesn't have severity:* yet), retry without labels
    if (ghResp.status === 422) {
      ghResp = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title, body: markdownBody }),
      });
    }

    if (!ghResp.ok) {
      console.error('[create-github-issue] GitHub API error:', ghResp.status);
      return jsonResponse(
        {
          ok: false,
          configured: true,
          status: ghResp.status,
          fallbackUrl,
          error: `GitHub API returned HTTP ${ghResp.status}.`,
        },
        200
      );
    }

    const data = await ghResp.json();
    return jsonResponse({
      ok: true,
      issueNumber: data.number,
      issueUrl: data.html_url,
    });
  } catch (err) {
    console.error('[create-github-issue] Unexpected error:', err?.message || err);
    return jsonResponse(
      { ok: false, error: 'FAILED TO CREATE GITHUB ISSUE.' },
      500
    );
  }
}
