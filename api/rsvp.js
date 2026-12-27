// Connects the page to the Google Sheet's Apps Script web app.
// Set APPS_SCRIPT_URL in the Vercel project's environment variables.
const fail = (error, status) => Response.json({ ok: false, error }, { status });

async function ask(init) {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) return fail('not_connected', 503);
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(25000) });
    const out = JSON.parse(await r.text());
    return Response.json(out, { status: out.ok ? 200 : 400 });
  } catch {
    return fail('sheet_unreachable', 502);
  }
}

// The guest list (names and answers only) and the party's location.
export async function GET() {
  const res = await ask({});
  if (res.ok) res.headers.set('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
  return res;
}

export async function POST(request) {
  const body = await request.text();
  if (body.length > 10000) return fail('too_big', 413);
  return ask({ method: 'POST', headers: { 'Content-Type': 'text/plain' }, body });
}
