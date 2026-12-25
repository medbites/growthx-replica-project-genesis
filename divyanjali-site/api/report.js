export const config = { runtime: 'edge' };
// Private visitor report for /report. Reads PostHog (EU) with a read-only personal API key.
// Needs two Vercel environment variables: POSTHOG_API_KEY (scope: query read) and REPORT_PASSWORD.
const PROJECT = '417249';
const HOST = 'https://eu.posthog.com';
const TZ = 'Asia/Kolkata';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function hogql(key, sql) {
  const r = await fetch(`${HOST}/api/projects/${PROJECT}/query/`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query: sql }, name: 'divyanjali-report' }),
  });
  if (!r.ok) throw new Error('PostHog ' + r.status + ': ' + (await r.text()).slice(0, 200));
  const d = await r.json();
  return d.results || [];
}

const day = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s : null;
const iso = (d) => d.toISOString().slice(0, 10);

export default async function handler(req) {
  const url = new URL(req.url);
  const pass = process.env.REPORT_PASSWORD || '';
  const key = process.env.POSTHOG_API_KEY || '';
  if (!pass || !key) return json({ error: 'setup', missing: [!key && 'POSTHOG_API_KEY', !pass && 'REPORT_PASSWORD'].filter(Boolean) }, 503);
  if ((req.headers.get('x-report-key') || '') !== pass) return json({ error: 'auth' }, 401);

  // Date range: ?from=YYYY-MM-DD&to=YYYY-MM-DD (inclusive), default last 30 days.
  const today = new Date(Date.now() + 5.5 * 3600e3);
  let to = day(url.searchParams.get('to')) || iso(today);
  let from = day(url.searchParams.get('from')) || iso(new Date(today - 29 * 864e5));
  if (from > to) [from, to] = [to, from];
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
  if (span > 3700) return json({ error: 'range' }, 400);
  const pTo = iso(new Date(Date.parse(from) - 864e5));
  const pFrom = iso(new Date(Date.parse(from) - span * 864e5));
  const local = `toDate(toTimeZone(timestamp, '${TZ}'))`;
  const W = (a, b) => `${local} >= toDate('${a}') AND ${local} <= toDate('${b}')`;
  const bucket = span > 120 ? `toStartOfMonth(${local})` : span > 45 ? `toStartOfWeek(${local}, 1)` : local;

  const kpiSql = (a, b) => `SELECT count(DISTINCT distinct_id), countIf(event = '$pageview'), count(DISTINCT properties.$session_id),
    countIf(event = 'whatsapp_click'), countIf(event = 'call_click'), countIf(event = 'book_click'), countIf(event = 'form_submit'),
    countIf(event = 'video_play'), countIf(event = 'class_finder_use'), countIf(event = 'social_click')
    FROM events WHERE ${W(a, b)}`;
  const top = (expr, extra = '', n = 15) => `SELECT ${expr} AS k, count(DISTINCT distinct_id) AS v, count() AS c FROM events
    WHERE event = '$pageview' AND ${W(from, to)} ${extra} GROUP BY k ORDER BY v DESC, c DESC LIMIT ${n}`;

  try {
    const [k, pk, series, pages, sources, devices, cities, countries, browsers, enq] = await Promise.all([
      hogql(key, kpiSql(from, to)),
      hogql(key, kpiSql(pFrom, pTo)),
      hogql(key, `SELECT ${bucket} AS d, count(DISTINCT distinct_id), countIf(event = '$pageview'),
        countIf(event IN ('whatsapp_click', 'call_click', 'book_click', 'form_submit'))
        FROM events WHERE ${W(from, to)} GROUP BY d ORDER BY d LIMIT 5000`),
      hogql(key, top(`properties.$pathname`)),
      hogql(key, top(`coalesce(nullIf(replaceRegexpOne(properties.$referring_domain, '^www\\\\.', ''), ''), '$direct')`)),
      hogql(key, top(`coalesce(properties.$device_type, 'Unknown')`, '', 5)),
      hogql(key, top(`concat(coalesce(properties.$geoip_city_name, 'Unknown'), ', ', coalesce(properties.$geoip_country_code, '?'))`)),
      hogql(key, top(`coalesce(properties.$geoip_country_name, 'Unknown')`, '', 10)),
      hogql(key, top(`coalesce(properties.$browser, 'Unknown')`, '', 8)),
      hogql(key, `SELECT event, coalesce(properties.page, properties.$pathname, '') AS p, count() AS c FROM events
        WHERE event IN ('whatsapp_click', 'call_click', 'book_click', 'form_submit') AND ${W(from, to)}
        GROUP BY event, p ORDER BY c DESC LIMIT 30`),
    ]);
    const names = ['visitors', 'pageviews', 'sessions', 'whatsapp', 'calls', 'book', 'forms', 'videos', 'finder', 'social'];
    const obj = (row) => Object.fromEntries(names.map((n, i) => [n, Number((row || [])[i] || 0)]));
    const rows = (r) => r.map(([k, v, c]) => ({ k: String(k), v: Number(v), c: Number(c) }));
    return json({
      from, to, prevFrom: pFrom, prevTo: pTo, bucket: span > 120 ? 'month' : span > 45 ? 'week' : 'day',
      kpi: obj(k[0]), prev: obj(pk[0]),
      series: series.map(([d, v, p, e]) => ({ d: String(d).slice(0, 10), v: Number(v), p: Number(p), e: Number(e) })),
      pages: rows(pages), sources: rows(sources), devices: rows(devices), cities: rows(cities), countries: rows(countries), browsers: rows(browsers),
      enquiries: enq.map(([e, p, c]) => ({ e, p: String(p), c: Number(c) })),
      generated: new Date().toISOString(),
    });
  } catch (e) {
    return json({ error: 'posthog', detail: String(e.message || e) }, 502);
  }
}
