/* The owner's sample-week links (?semana=...) stay out of search engines (robots.txt also disallows them). A file of
   its own, not an inline script, so the Content-Security-Policy allows only the site's own scripts
   (docs/security-headers.md). Loaded in the head, before the page is read. */
'use strict';
if (/[?&]semana=/.test(location.search)) {
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex';
  document.head.appendChild(robots);
}
