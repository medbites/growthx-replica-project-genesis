/* PostHog for divyanjali.in. Runs only when a project key is set in window.DV_PH (written by the build). */
(function () {
  var cfg = window.DV_PH; if (!cfg || !cfg.key) return;
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group getActiveMatchingSurveys getSurveys onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
  posthog.init(cfg.key, {
    api_host: cfg.host || 'https://eu.i.posthog.com',
    ui_host: 'https://eu.posthog.com',
    person_profiles: 'identified_only',
    capture_pageview: true,
    session_recording: { maskAllInputs: true, maskTextSelector: 'form, [data-private]' }
  });
  var ev = function (name, props) { try { posthog.capture(name, Object.assign({ page: location.pathname }, props || {})); } catch (e) {} };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a, button'); if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.hasAttribute('data-wa') || a.hasAttribute('data-wa-url') || /wa\.me|whatsapp/i.test(href)) ev('whatsapp_click', { label: (a.textContent || '').trim().slice(0, 60) });
    else if (/^tel:/.test(href)) ev('call_click');
    else if (/^\/book/.test(href)) ev('book_click', { label: (a.textContent || '').trim().slice(0, 60) });
    else if (/instagram\.com|facebook\.com|youtube\.com\/@|youtube\.com\/channel/.test(href)) ev('social_click', { to: href.split('/')[2] });
    if (a.closest('.yt, .vc, .hl-i')) ev('video_play');
    if (a.closest('#finder, .fd, .class-finder')) ev('class_finder_use', { label: (a.textContent || '').trim().slice(0, 40) });
    if (a.closest('.ar')) ev('arangetram_slide');
  }, true);
  document.addEventListener('submit', function (e) { ev('form_submit', { form: e.target.id || e.target.className || 'form' }); }, true);
})();
