// Passes RSVPs from the page to the Google Sheet's Apps Script web app.
// Set APPS_SCRIPT_URL in the Vercel project's environment variables.
export async function POST(request) {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) return Response.json({ ok: false, error: 'not_connected' }, { status: 503 });
  const body = await request.text();
  if (body.length > 10000) return Response.json({ ok: false, error: 'too_big' }, { status: 413 });
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, signal: AbortSignal.timeout(25000) });
    const out = JSON.parse(await r.text());
    return Response.json(out, { status: out.ok ? 200 : 400 });
  } catch {
    return Response.json({ ok: false, error: 'sheet_unreachable' }, { status: 502 });
  }
}
