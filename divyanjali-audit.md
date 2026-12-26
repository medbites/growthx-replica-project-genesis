# divyanjali.in: site audit (25 Dec 2026)

## How this audit was done

- **Static scan:** all 62 pages, checking titles, descriptions, canonicals, share images, headings, alt text, links, placeholder text, the Kuchipudi rule and exposed keys.
- **Browser sweep:** every page at 375 px, 768 px and 1440 px, checking script errors, sideways scrolling, tap sizes and automated WCAG 2.2 AA checks (axe).
- **Lighthouse:** mobile and desktop on Home, Learn, Haribabu and Choreographies. This was a local lab run; YouTube is blocked here, so real-world mobile numbers can differ.
- **Live checks:** the production calendar feed, an event page, the report sign-in, security headers, the events sheet and real PostHog data from the last 30 days.

---

## 1. Summary: overall score 85 / 100

**The 3 biggest problems:**
1. **Wrong times in the calendar feed.** Hanumath Margam and Shabin Bright show **7:21 AM** instead of 6:00 PM in "Add to calendar" and `/calendar.ics`. The sheet stores those times as time values, not text; this is the same problem Gaanapathyam had, and that one is fixed.
2. **No security headers.** The site has HTTPS and HSTS, but no Content-Security-Policy, X-Content-Type-Options, Referrer-Policy or frame protection.
3. **Missing business and event structured data.** Google can't read the school as a DanceSchool or LocalBusiness (address, phone, hours), and events aren't marked up as Event. Without this, the site can't get rich results in Search or Maps.

---

## 2. Feature checklist

| Area | Feature | Status | Note |
|---|---|---|---|
| Pages | All 59 sitemap pages plus 404, thank-you and report | ✅ | All return 200, with no script errors at any width |
| Navigation | Desktop dropdowns, phone menu, footer | ✅ | Desktop menu links are a little short to tap (see Accessibility) |
| Home | Stage photo first, video loads later | ✅ | Desktop LCP 0.7 s |
| Home | Next on stage: blurred poster behind the date, countdown | ✅ | Live |
| Home | Arangetram slideshow | ✅ | Slide dots are 9 px, too small to tap |
| Home | Class cards with arch illustrations, flip and Book a trial | ✅ | Live |
| Events | Published events shown, Drafts hidden | ✅ | 3 published, 12 drafts hidden |
| Events | Correct date and time | ⚠️ | Gaanapathyam is correct (7:15 PM IST). Hanumath and Shabin show 7:21 AM. |
| Events | `/e/CODE` pages and share preview with poster | ✅ | Verified live |
| Events | `/calendar.ics` feed | ⚠️ | Works, but has the time bug above. Hanumath (Cleveland, USA) is also treated as India time. |
| Events | Test rows in the sheet | ⚠️ | 12 Draft rows, including "lia dia ar" and duplicate "Andal Vaibhavam". They're hidden but clutter the sheet. |
| Contact | WhatsApp on every page, call links, Book form | ✅ | WhatsApp taps and Book taps already arriving in PostHog |
| Social | Instagram, Facebook, YouTube | ✅ | |
| Media | YouTube gallery, reels, Haribabu's rhythm videos | ✅ | Code checked; playback can't be tested from here because YouTube is blocked |
| Analytics | PostHog on 61 pages (all except /report) | ✅ | Real pageviews, page leaves, autocapture, whatsapp_click, book_click and arangetram_slide received |
| Analytics | call, social, video, class finder, form submit events | ⚠️ | Wired in the code, but **not yet seen** in PostHog. Needs one test tap each. |
| Analytics | Vercel Web Analytics | ⚠️ | Script is on 61 pages; switching it on in the Vercel dashboard is still pending |
| Analytics | Google Analytics | ❌ | Not added (waiting for a G- ID, optional) |
| SEO | Search Console verified, sitemap, robots.txt | ✅ | robots.txt blocks /report, /api and /thank-you |
| SEO | Title, description, canonical and share image on every page | ✅ | Only /report lacks a description; it's private, so that's fine |
| Report | `/report` password, ranges, CSV, PDF | ✅ | Keys saved; returns 401 without the password, as it should |
| Rules | Only Bharatanatyam taught | ✅ | Kuchipudi appears only as Dr. Divyasena's own training, plus an explicit FAQ: "Does Divyanjali teach Kuchipudi? No" |
| Rules | No placeholder text | ✅ | The only hit was the form label "Student name", which is correct |
| Rules | No exposed secrets | ✅ | Only the public PostHog key appears |

---

## 3. Scores against standards

| Area | Score | Standard | Evidence |
|---|---|---|---|
| Performance | **9 / 10** | Lighthouse; Core Web Vitals | Desktop 99–100 on all pages. Mobile 90–96, with mobile LCP 2.5–3.5 s (target under 2.5 s). CLS under 0.04 and TBT 0 ms everywhere. |
| Accessibility | **8.5 / 10** | WCAG 2.2 AA | Lighthouse 95–100. axe found 3 issues: (a) low contrast on the large orange year numbers on /about, the small grey chip labels on /30-years and the gold eyebrow on /natya-iq; (b) slideshow dots 9 px, below the 24 px minimum; (c) the Book page's type buttons use `aria-pressed` together with `role=radio`, which aren't allowed together. |
| SEO | **8.5 / 10** | Google Search Essentials | Lighthouse SEO 100 and complete metadata. Missing: site-wide DanceSchool/LocalBusiness schema and Event schema. |
| Best practices and security | **7 / 10** | OWASP headers, Lighthouse | HTTPS, HSTS, no console errors, no exposed secrets; Lighthouse 96. Security headers are missing. The events page still loads Google Fonts from Google instead of the site's own copies. |
| Mobile and responsive | **9.5 / 10** | 375, 768 and 1440 px | No sideways scrolling on any of the 62 pages at any width |
| Design consistency | **8.5 / 10** | One type pair, one palette | Cormorant Garamond and Montserrat, saffron/maroon palette, used consistently. The new illustrations fit the style. |
| Content accuracy | **8 / 10** | Sourced facts | Rules held. Points off for the wrong times in the calendar feed and the test rows in the sheet. |
| Conversion | **9 / 10** | Enquiry in 1–2 taps | WhatsApp button, Book and call links on every page |
| Analytics coverage | **7.5 / 10** | Every key action tracked | 3 of 8 custom events confirmed; the other 5 aren't verified yet. A leftover `proxy_test` event is in the data. |
| Privacy | **9 / 10** | Disclosure plus masking | The privacy page names PostHog and Vercel. Form inputs and text are masked in session recordings. |

**Total: 85 / 100**

---

## 4. Problems, most serious first

### Must fix
1. **Calendar times.** *Where:* the events sheet, `start_time` for Hanumath and Shabin. *Why:* anyone adding these to their calendar gets 7:21 AM. *Fix:* re-enter the cells as text (`'6:00 PM`), as was done for Gaanapathyam. Also make the Apps Script read times as displayed text, so this can't happen again.
2. **Security headers.** *Where:* `vercel.json`. *Why:* basic protection against clickjacking and content sniffing; security scanners flag their absence. *Fix:* add X-Content-Type-Options, Referrer-Policy, X-Frame-Options/frame-ancestors, Permissions-Policy and a CSP that allows YouTube, PostHog and Vercel.

### Should fix
3. **Structured data.** Add DanceSchool JSON-LD (name, address in CIT Nagar, phone, founders, social profiles) site-wide, and Event JSON-LD on `/e/` pages.
4. **Accessibility.**
   - Darken the gold eyebrow and grey chip labels.
   - Make the orange year numbers on /about decorative or a darker shade.
   - Enlarge the slideshow dots' tap area to at least 24 px.
   - Fix the Book page's button roles.
5. **Confirm the remaining analytics.** Tap call, a social icon, a video and the class finder, and submit one test enquiry. Check each arrives in PostHog.
6. **Clean the events sheet.** Delete the 12 Draft test rows. Decide how to handle overseas events: Hanumath (Cleveland) is currently treated as India time.

### Nice to have
7. Self-host fonts on the events page too, as on the home page, for a faster load and no Google request.
8. Switch on Vercel Web Analytics in the dashboard. Optionally add Google Analytics.
9. Bring mobile LCP under 2.5 s on Home, Learn and Haribabu, with smaller hero images on phones.
10. WhatsApp links open in the same tab. That's fine on phones; on desktop, opening a new tab would keep visitors on the site.

---

## 5. Test checklist (tick as you go)

| # | Page | Do this | Should happen | ✓ |
|---|---|---|---|---|
| 1 | Every page | Click every menu and footer link | No 404s | ☐ |
| 2 | Home | Load on 4G on a phone | Stage photo shows straight away; video starts after a moment | ☐ |
| 3 | Home | Look at Next on stage | Gaanapathyam poster blurred behind "14 Jan", countdown ticking | ☐ |
| 4 | Home | Swipe the Arangetram slideshow and tap the dots | Slides change; dots are easy to tap | ☐ |
| 5 | Home | Flip each class card, then press Back | Shows "What you learn", then Book a trial; Back returns | ☐ |
| 6 | Events | Open /events | Only the 3 published events; correct dates and times | ☐ |
| 7 | Events | Tap "Add to calendar" on each event | Opens at the correct time (watch Hanumath and Shabin) | ☐ |
| 8 | Events | Share an /e/ link on WhatsApp | Preview shows that event's poster and title | ☐ |
| 9 | Events | Open a poster | Zooms; closes with X or Esc | ☐ |
| 10 | Book | Submit empty | Clear error next to each field | ☐ |
| 11 | Book | Enter a wrong phone number | Error message; nothing typed is lost | ☐ |
| 12 | Book | Submit correctly | Thank-you page; enquiry arrives | ☐ |
| 13 | Any page | Tap WhatsApp | Opens chat with +91 93810 12006 | ☐ |
| 14 | Any page | Tap Call | Phone dialler opens | ☐ |
| 15 | Gallery and Haribabu | Play a video | Plays with sound; pause works | ☐ |
| 16 | Phone | iPhone Safari and Android Chrome, portrait and landscape | Nothing cut off; no sideways scrolling | ☐ |
| 17 | Keyboard | Tab through Home and Book | Visible focus ring; everything reachable | ☐ |
| 18 | Speed | pagespeed.web.dev on Home, /events and /learn | Mobile 90 or above, LCP under 2.5 s | ☐ |
| 19 | /report | Wrong password | Refused | ☐ |
| 20 | /report | Each date range | Numbers and chart update | ☐ |
| 21 | /report | Download CSV and PDF | CSV opens in Excel; PDF prints cleanly | ☐ |
| 22 | PostHog | Do 13–15, then open Activity in PostHog | whatsapp_click, call_click and video_play appear within a minute | ☐ |
| 23 | Search Console | Pages report | Pages indexed; no errors | ☐ |
| 24 | Share preview | Facebook Sharing Debugger on Home and /events | Correct image and title | ☐ |
