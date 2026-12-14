/*
 * Centralized GA4 event tracking for marcociccone.github.io.
 *
 * Events emitted:
 *   - cv_click                  (mark as Key Event in GA4)
 *   - research_statement_click  (mark as Key Event in GA4)
 *   - profile_click             (Scholar, GitHub, X, LinkedIn)
 *   - paper_click               (papers, tutorials, BibTeX, talks, slides, posters, awards, press)
 *   - document_click            (invited talk slides, teaching slides, theses, other PDFs)
 *   - content_link_click        (bio and news links)
 *   - email_copy                (visitor copied the contact email)
 *
 * Local testing: append ?ga_debug=1 to any URL (logs events to DevTools console on localhost
 * without sending data to GA4, and enables GA4 DebugView on production).
 */
(function () {
  'use strict';

  function trim(str, max) {
    if (!str) return '';
    var clean = String(str).replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max) : clean;
  }

  function send(eventName, params) {
    var payload = Object.assign({ transport_type: 'beacon' }, params);
    if (window.__gaDebug) {
      payload.debug_mode = true;
      var prefix = window.__gaEnabled ? '[analytics]' : '[analytics local dry-run]';
      console.log(prefix, eventName, payload);
    }
    if (window.__gaEnabled && typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    }
  }

  function getLocation(el) {
    if (el.dataset && el.dataset.location) return el.dataset.location;
    var container = el.closest('[data-location]');
    if (container && container.dataset.location) return container.dataset.location;
    if (el.closest('nav')) return 'top_nav';
    if (el.closest('footer')) return 'footer';
    return 'page';
  }

  function getLabel(link) {
    return trim(
      (link.dataset && link.dataset.label) ||
        link.getAttribute('aria-label') ||
        link.getAttribute('title') ||
        link.textContent,
      100
    );
  }

  function getFileName(pathname) {
    var parts = pathname.split('/');
    var last = parts[parts.length - 1] || '';
    try {
      return decodeURIComponent(last);
    } catch (_) {
      return last;
    }
  }

  function classifyDocType(pathname, fileName) {
    var lower = fileName.toLowerCase();
    if (lower === 'cv-ciccone.pdf') return 'cv';
    if (lower === 'rs-ciccone.pdf') return 'research_statement';
    if (pathname.indexOf('/assets/talks/') !== -1) return 'talk_slides';
    if (pathname.indexOf('/assets/teaching/') !== -1) return 'teaching_slides';
    if (pathname.indexOf('/assets/posters/') !== -1) return 'poster';
    if (lower.indexOf('thesis') !== -1 || lower.indexOf('defense') !== -1) return 'thesis';
    return 'pdf';
  }

  function getProfileNetwork(hostname) {
    var host = hostname.toLowerCase();
    if (host.indexOf('scholar.google.') !== -1) return 'google_scholar';
    if (host === 'github.com' || host.endsWith('.github.com')) return 'github';
    if (host === 'x.com' || host === 'twitter.com' || host.endsWith('.twitter.com')) return 'x';
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) return 'linkedin';
    return '';
  }

  function handleLinkClick(event) {
    // Track primary left-click (button 0) and middle-click open-in-new-tab (button 1).
    if (event.type === 'click' && event.button !== 0) return;
    if (event.type === 'auxclick' && event.button !== 1) return;

    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link) return;

    var rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.charAt(0) === '#') return;

    var url;
    try {
      url = new URL(rawHref, location.href);
    } catch (_) {
      return;
    }

    var linkLocation = getLocation(link);
    var label = getLabel(link);
    var pathname = url.pathname || '';
    var fileName = getFileName(pathname);
    var isPdf = /\.pdf$/i.test(pathname);
    var explicitTrack = link.dataset ? link.dataset.track : '';

    // 1. CV clicks (banner, hero icon, top nav)
    if (explicitTrack === 'cv_click' || fileName.toLowerCase() === 'cv-ciccone.pdf') {
      send('cv_click', {
        link_location: linkLocation,
        doc_type: 'cv',
        file_name: fileName,
        link_label: label
      });
      return;
    }

    // 2. Research statement clicks (job-market banner)
    if (explicitTrack === 'research_statement_click' || fileName.toLowerCase() === 'rs-ciccone.pdf') {
      send('research_statement_click', {
        link_location: linkLocation,
        doc_type: 'research_statement',
        file_name: fileName,
        link_label: label
      });
      return;
    }

    // 3. Social / academic profile links (hero icon bar and footer)
    if (linkLocation === 'hero_icon' || linkLocation === 'footer') {
      var network = getProfileNetwork(url.hostname);
      if (network) {
        send('profile_click', {
          profile_network: network,
          link_location: linkLocation,
          link_label: label
        });
        return;
      }
    }

    // 4. Papers, key works, tutorials, and associated artifacts (BibTeX, slides, talks, posters, etc.)
    var paperEl = link.closest('.paper');
    var paperAction = link.dataset && link.dataset.paperAction;
    if (paperAction || paperEl) {
      var paperTitle = trim(
        (link.dataset && link.dataset.paperTitle) ||
          (paperEl && paperEl.dataset && paperEl.dataset.paperTitle) ||
          label,
        100
      );
      var paperParams = {
        paper_action: paperAction || 'paper',
        paper_title: paperTitle,
        link_location: linkLocation,
        link_label: label,
        link_url: trim(url.href, 100)
      };
      if (isPdf) {
        paperParams.file_name = fileName;
        paperParams.doc_type = classifyDocType(pathname, fileName);
      }
      send('paper_click', paperParams);
      return;
    }

    // 5. Other PDF documents (invited talks, teaching slides, theses)
    if (isPdf) {
      send('document_click', {
        doc_type: classifyDocType(pathname, fileName),
        file_name: fileName,
        link_location: linkLocation,
        link_label: label
      });
      return;
    }

    // 6. Bio and news contextual links
    if (linkLocation === 'news' || linkLocation === 'bio') {
      send('content_link_click', {
        link_location: linkLocation,
        link_label: label,
        link_url: trim(url.href, 100)
      });
    }
  }

  function handleCopy() {
    var sel = window.getSelection ? window.getSelection() : null;
    if (!sel) return;
    var text = sel.toString();
    if (!/vectorinstitute\.ai|name\.surname/i.test(text)) return;

    var anchor = sel.anchorNode;
    var el = anchor && anchor.nodeType === 1 ? anchor : anchor && anchor.parentElement;
    var linkLocation = 'page';
    if (el && el.closest) {
      if (el.closest('.hero')) linkLocation = 'hero';
      else if (el.closest('footer')) linkLocation = 'footer';
    }
    send('email_copy', { link_location: linkLocation });
  }

  document.addEventListener('click', handleLinkClick);
  document.addEventListener('auxclick', handleLinkClick);
  document.addEventListener('copy', handleCopy);
})();
