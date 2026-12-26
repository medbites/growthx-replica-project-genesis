import { getEvents, findEvent, posterKey, esc, niceDate, SITE_NAME } from './_shared.js';
export const config = { runtime: 'edge' };
// The home page and event links (/e/CODE): the normal page, with preview card tags
// for WhatsApp, Instagram, Facebook and LinkedIn.
export default async function handler(req) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const origin = 'https://' + (req.headers.get('x-forwarded-host') || url.host);
  const [page, events] = await Promise.all([fetch(new URL(code ? '/app.html' : '/home.html', url.origin)).then((r) => r.text()), code ? getEvents() : []]);
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=120, max-age=60' };
  const e = code && findEvent(events, code);
  const card = e
    ? {
        title: e.title + ' · ' + SITE_NAME,
        desc: niceDate(e) + ' · ' + (e.mode === 'Online' ? 'Online' : (e.venue_name || '')) + (e.why_attend ? '. ' + e.why_attend : ''),
        link: origin + '/e/' + e.event_code,
        // Small copy of the poster: WhatsApp skips preview images over about 300 KB.
        image: e.poster_link ? origin + '/img/' + e.event_code + '?s=og&p=' + encodeURIComponent(posterKey(e.poster_link)) : '',
      }
    : { title: 'Divyanjali · Bharatanatyam school in Chennai since 1994', desc: 'Classes, productions, events and arangetrams by Dr. S. Divyasena and Sri B.P. Haribabu, CIT Nagar, Chennai.', link: origin + '/', image: '' };
  const img = card.image || origin + (e ? '/assets/og-events.jpg' : '/assets/og-default.jpg');
  const extra =
    '<meta property="og:type" content="website"><meta property="og:url" content="' + esc(card.link) + '"><meta property="og:site_name" content="' + SITE_NAME + '">' +
    '<meta property="og:image" content="' + esc(img) + '"><meta property="og:image:secure_url" content="' + esc(img) + '"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="' + esc(card.title) + '">' +
    (card.image ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">') +
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="' + esc(img) + '">';
  const title = esc(card.title), desc = esc(card.desc);
  // Event details Google can read (rich results in Search), only on a real event link.
  let ld = '';
  if (e) {
    const start = e.date + 'T' + (e.start_time || '00:00') + ':00+05:30';
    const online = e.mode === 'Online', hybrid = e.mode === 'Hybrid';
    const place = { '@type': 'Place', name: e.venue_name || 'Chennai', address: { '@type': 'PostalAddress', streetAddress: e.venue_address || '', addressCountry: 'IN' } };
    const virt = { '@type': 'VirtualLocation', url: card.link };
    const data = {
      '@context': 'https://schema.org', '@type': 'Event', name: e.title, startDate: start,
      description: e.why_attend || e.about || card.desc, url: card.link,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/' + (online ? 'OnlineEventAttendanceMode' : hybrid ? 'MixedEventAttendanceMode' : 'OfflineEventAttendanceMode'),
      location: online ? virt : hybrid ? [place, virt] : place,
      image: [img],
      organizer: { '@type': 'DanceSchool', name: 'Divyanjali', url: origin + '/' },
    };
    if (e.lead_artist) data.performer = { '@type': 'Person', name: e.lead_artist };
    if (/free/i.test(e.entry || '')) data.isAccessibleForFree = true;
    ld = '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';
  }
  // Drop the page's own fixed image/url tags first: WhatsApp uses the first og:image it finds.
  const html = page
    .replace(/<meta property="og:(?:image|url)(?::[a-z_]+)?" content="[^"]*">\n?/g, '')
    .replace(/<meta name="twitter:(?:card|image)" content="[^"]*">\n?/g, '')
    .replace(/<title>[^<]*<\/title>/, '<title>' + title + '</title>')
    .replace(/(<meta name="description" content=")[^"]*/, '$1' + desc)
    .replace(/(<meta property="og:title" content=")[^"]*/, '$1' + title)
    .replace(/(<meta property="og:description" content=")[^"]*/, '$1' + desc)
    .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + esc(card.link) + '">')
    .replace('</head>', extra + ld + '</head>');
  return new Response(html, { headers });
}
