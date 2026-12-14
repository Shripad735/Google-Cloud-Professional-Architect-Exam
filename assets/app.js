/* ==========================================================================
   PCA Prep - app
   Notes index, hero search, PDF cards and the in-page Markdown reader.
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.PCA_DATA;
  if (!DATA || !Array.isArray(DATA.notes)) {
    if (window.console) console.error('PCA_DATA is missing - run tools/build_site_data.py');
    return;
  }

  var REPO_BLOB = 'https://github.com/Shripad735/Google-Cloud-Professional-Architect-Exam/blob/main/';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var EXT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var DOC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var state = {
    filter: 'all',
    query: '',
    activeNote: null,
    lastFocus: null,
    returnHash: '',
    tocIds: [],
    scrollTicking: false
  };

  /* ------------------------------------------------------------------ *
   *  Minimal Markdown renderer (headings, paragraphs, lists, tables,
   *  blockquotes, rules, bold, italics, inline code, links, autolinks)
   * ------------------------------------------------------------------ */

  var HEADING_RE = /^(#{1,6})\s+(.*)$/;
  var HR_RE = /^\s*(?:---+|\*\*\*+|___+)\s*$/;
  var QUOTE_RE = /^\s*>/;
  var LIST_RE = /^(\s*)[-*+]\s+(.*)$/;
  var TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/;

  function stripInline(text) {
    return String(text)
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\*\*([^*]+?)\*\*/g, '$1')
      .replace(/~~([^~]+?)~~/g, '$1');
  }

  function safeHref(url) {
    var u = String(url || '').trim();
    if (/^(https?:|mailto:)/i.test(u)) return u;
    if (/^(#|\/|\.{0,2}\/)/.test(u)) return u;
    return '';
  }

  function renderInline(raw) {
    var s = escapeHtml(raw);
    var code = [];
    var links = [];
    var CODE_OPEN = '\uE000C';
    var LINK_OPEN = '\uE000L';
    var MARK_CLOSE = '\uE001';

    function codeMark(i) { return CODE_OPEN + i + MARK_CLOSE; }
    function linkMark(i) { return LINK_OPEN + i + MARK_CLOSE; }
    function resolveCode(t) {
      return t.replace(/\uE000C(\d+)\uE001/g, function (_, n) { return code[+n]; });
    }
    function emphasis(t) {
      return t
        .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
        .replace(/~~([^~]+?)~~/g, '<del>$1</del>')
        .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
    }

    // Inline code first - protects its contents from all other rules.
    s = s.replace(/`([^`]+)`/g, function (_, body) {
      code.push('<code>' + body + '</code>');
      return codeMark(code.length - 1);
    });

    // [label](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
      var href = safeHref(url);
      var labelHtml = resolveCode(emphasis(label));
      if (!href) return labelHtml;
      links.push('<a href="' + href + '" target="_blank" rel="noopener">' + labelHtml + '</a>');
      return linkMark(links.length - 1);
    });

    // <https://…> autolinks (escaped form)
    s = s.replace(/&lt;(https?:\/\/[^\s]+?)&gt;/g, function (_, url) {
      links.push('<a href="' + url + '" target="_blank" rel="noopener">' + url + '</a>');
      return linkMark(links.length - 1);
    });

    s = emphasis(s);
    s = s.replace(/\uE000L(\d+)\uE001/g, function (_, n) { return links[+n]; });
    s = resolveCode(s);
    return s;
  }

  function renderList(items) {
    var html = '';
    var stack = [];
    items.forEach(function (item) {
      var depth = item.indent;
      if (!stack.length || depth > stack[stack.length - 1].indent) {
        html += '<ul>';
        stack.push({ indent: depth, liOpen: false });
      } else {
        while (stack.length > 1 && depth < stack[stack.length - 1].indent) {
          var popped = stack.pop();
          if (popped.liOpen) html += '</li>';
          html += '</ul>';
        }
        var top = stack[stack.length - 1];
        if (depth > top.indent) {
          html += '<ul>';
          stack.push({ indent: depth, liOpen: false });
        } else {
          if (top.liOpen) html += '</li>';
          top.liOpen = false;
        }
      }
      html += '<li>' + renderInline(item.text);
      stack[stack.length - 1].liOpen = true;
    });
    while (stack.length) {
      var frame = stack.pop();
      if (frame.liOpen) html += '</li>';
      html += '</ul>';
    }
    return html;
  }

  function isBlockStart(line) {
    return HEADING_RE.test(line) || HR_RE.test(line) || QUOTE_RE.test(line) || LIST_RE.test(line) || /^\s*\|/.test(line);
  }

  function renderMarkdown(md) {
    var lines = String(md).replace(/\r\n?/g, '\n').split('\n');
    var toc = [];
    var usedIds = {};
    var html = '';
    var i = 0;
    var skippedTitle = false;

    function uniqueId(raw) {
      var base = stripInline(raw)
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'section';
      var id = 'h-' + base;
      var n = 2;
      while (usedIds[id]) { id = 'h-' + base + '-' + n; n++; }
      usedIds[id] = true;
      return id;
    }

    function splitRow(row) {
      return row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
    }

    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }

      var hm = line.match(HEADING_RE);
      if (hm) {
        var level = hm[1].length;
        var raw = hm[2].trim();
        i++;
        if (level === 1 && !skippedTitle) { skippedTitle = true; continue; }
        var outLevel = level === 1 ? 2 : Math.min(level, 4);
        var id = uniqueId(raw);
        if (outLevel <= 3) toc.push({ level: outLevel, text: stripInline(raw), id: id });
        html += '<h' + outLevel + ' id="' + id + '">' + renderInline(raw) + '</h' + outLevel + '>';
        continue;
      }

      if (HR_RE.test(line)) { html += '<hr>'; i++; continue; }

      if (QUOTE_RE.test(line)) {
        var parts = [];
        while (i < lines.length && QUOTE_RE.test(lines[i])) {
          parts.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        html += '<blockquote><p>' + renderInline(parts.join(' ')) + '</p></blockquote>';
        continue;
      }

      if (/^\s*\|/.test(line) && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
        var header = splitRow(line);
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
        var headHtml = header.map(function (c) { return '<th>' + renderInline(c) + '</th>'; }).join('');
        var bodyHtml = rows.map(function (row) {
          return '<tr>' + header.map(function (_, idx) { return '<td>' + renderInline(row[idx] || '') + '</td>'; }).join('') + '</tr>';
        }).join('');
        html += '<div class="table-wrap"><table><thead><tr>' + headHtml + '</tr></thead><tbody>' + bodyHtml + '</tbody></table></div>';
        continue;
      }

      var lm = line.match(LIST_RE);
      if (lm) {
        var items = [];
        while (i < lines.length) {
          var m = lines[i].match(LIST_RE);
          if (m) {
            items.push({ indent: m[1].replace(/\t/g, '  ').length, text: m[2].trim() });
            i++;
            continue;
          }
          if (items.length && /^\s+\S/.test(lines[i]) && !isBlockStart(lines[i])) {
            items[items.length - 1].text += ' ' + lines[i].trim();
            i++;
            continue;
          }
          break;
        }
        html += renderList(items);
        continue;
      }

      // Paragraph
      var para = [line.trim()];
      i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
        para.push(lines[i].trim());
        i++;
      }
      html += '<p>' + renderInline(para.join(' ')) + '</p>';
    }

    return { html: html, toc: toc };
  }

  /* ------------------------------------------------------------------ *
   *  Theme
   * ------------------------------------------------------------------ */
  var themeButton = $('#theme-toggle');
  var metaTheme = $('#meta-theme');

  function syncThemeUi() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (themeButton) themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (metaTheme) metaTheme.setAttribute('content', dark ? '#0b1120' : '#f8fafc');
  }
  if (themeButton) {
    themeButton.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('pca-theme', next); } catch (e) {}
      syncThemeUi();
    });
  }
  syncThemeUi();

  /* ------------------------------------------------------------------ *
   *  Notes index + search
   * ------------------------------------------------------------------ */
  var notesGrid = $('#notes-grid');
  var resultCount = $('#result-count');
  var emptyState = $('#empty-state');
  var searchInput = $('#note-search');
  var heroStatus = $('#hero-search-status');
  var haystacks = {};

  function haystackFor(note) {
    if (!haystacks[note.id]) {
      haystacks[note.id] = [note.title, note.desc, note.kicker, (note.tags || []).join(' '), note.content].join(' ').toLowerCase();
    }
    return haystacks[note.id];
  }

  function noteCardHtml(note, index) {
    var tags = (note.tags || []).map(function (t) { return '<span>' + escapeHtml(t) + '</span>'; }).join(' · ');
    var num = String(index + 1).padStart(2, '0');
    return '<a class="note-card" href="#note/' + encodeURIComponent(note.id) + '" data-note="' + escapeHtml(note.id) + '">' +
      '<div class="note-head">' +
        '<span class="note-label">' +
          '<span class="note-num">' + num + '</span>' +
          '<span class="note-kicker">' + escapeHtml(note.kicker) + '</span>' +
        '</span>' +
        '<span class="note-arrow" aria-hidden="true">' + EXT_SVG + '</span>' +
      '</div>' +
      '<h3>' + escapeHtml(note.title) + '</h3>' +
      '<p class="note-desc">' + escapeHtml(note.desc) + '</p>' +
      '<div class="note-tags">' + tags + '</div>' +
      '<div class="note-meta"><span>' + note.minutes + ' min read</span> · <span>' + note.topics + ' topics</span></div>' +
    '</a>';
  }

  function updateHeroStatus(count, tokens) {
    if (!heroStatus) return;
    if (!tokens.length) { heroStatus.textContent = ''; return; }
    var q = state.query.trim();
    if (count === 0) {
      heroStatus.textContent = 'No notes match “' + q + '”. Try a different keyword or one of the suggestions below.';
    } else {
      heroStatus.textContent = count + (count === 1 ? ' note matches' : ' notes match') + ' “' + q + '” - press Enter to jump to the results.';
    }
  }

  function renderNotes() {
    var tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var visible = [];

    DATA.notes.forEach(function (note, index) {
      if (state.filter !== 'all' && note.group !== state.filter) return;
      if (tokens.length) {
        var hay = haystackFor(note);
        for (var t = 0; t < tokens.length; t++) {
          if (hay.indexOf(tokens[t]) === -1) return;
        }
      }
      visible.push({ note: note, index: index });
    });

    notesGrid.innerHTML = visible.map(function (entry) { return noteCardHtml(entry.note, entry.index); }).join('');
    notesGrid.hidden = visible.length === 0;
    emptyState.hidden = visible.length !== 0;

    var base = 'Showing ' + visible.length + ' of ' + DATA.notes.length + ' notes';
    if (tokens.length) base += ' matching “' + state.query.trim() + '”';
    resultCount.textContent = base;
    updateHeroStatus(visible.length, tokens);
  }

  function scrollToNotes() {
    var target = document.getElementById('notes');
    if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function focusFirstResult() {
    var first = notesGrid.querySelector('.note-card');
    if (!first) return;
    try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
  }

  function syncSearch() {
    if (!searchInput) return;
    state.query = searchInput.value;
    renderNotes();
  }

  $$('.chip[data-filter]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.filter = chip.getAttribute('data-filter') || 'all';
      $$('.chip[data-filter]').forEach(function (c) {
        var active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', String(active));
      });
      renderNotes();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', syncSearch);
    searchInput.addEventListener('search', syncSearch);
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && state.query.trim()) {
        e.preventDefault();
        scrollToNotes();
      } else if (e.key === 'Escape' && searchInput.value) {
        e.preventDefault();
        searchInput.value = '';
        state.query = '';
        renderNotes();
      }
    });
  }

  function clearFilters() {
    state.query = '';
    state.filter = 'all';
    if (searchInput) searchInput.value = '';
    $$('.chip[data-filter]').forEach(function (c) {
      var active = c.getAttribute('data-filter') === 'all';
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-pressed', String(active));
    });
    renderNotes();
  }

  var clearButton = $('#clear-search');
  if (clearButton) {
    clearButton.addEventListener('click', function () {
      clearFilters();
      focusFirstResult();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== '/') return;
    var target = e.target;
    var tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    var typing = tag === 'input' || tag === 'textarea' || (target && target.isContentEditable);
    if (typing || !reader.hidden) return;
    e.preventDefault();
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
  });

  /* ------------------------------------------------------------------ *
   *  Official PDF cards
   * ------------------------------------------------------------------ */
  function renderGuide() {
    var guide = DATA.guide;
    var card = $('#guide-card');
    if (!guide || !card) return;
    card.innerHTML =
      '<div class="guide-icon" aria-hidden="true">' + DOC_SVG + '<span>PDF</span></div>' +
      '<div class="guide-body">' +
        '<p class="guide-kicker">' + escapeHtml(guide.meta) + ' · ' + guide.pages + ' pages</p>' +
        '<h3>' + escapeHtml(guide.title) + '</h3>' +
        '<p class="guide-desc">' + escapeHtml(guide.desc) + '</p>' +
        '<div class="actions">' +
          '<a class="button button-primary button-sm" href="' + escapeHtml(guide.file) + '" target="_blank" rel="noopener">Open PDF ' + EXT_SVG + '<span class="sr-only"> (opens in a new tab)</span></a>' +
          '<a class="text-link" href="https://cloud.google.com/learn/certification/guides/professional-cloud-architect" target="_blank" rel="noopener">Official guide page ' + EXT_SVG + '<span class="sr-only"> (opens in a new tab)</span></a>' +
        '</div>' +
      '</div>';
  }

  function renderCases() {
    var grid = $('#cases-grid');
    if (!grid || !Array.isArray(DATA.cases)) return;
    grid.innerHTML = DATA.cases.map(function (c) {
      return '<article class="case-card">' +
        '<p class="case-kicker">' + escapeHtml(c.kicker) + '</p>' +
        '<h3>' + escapeHtml(c.title) + '</h3>' +
        '<p class="case-desc">' + escapeHtml(c.desc) + '</p>' +
        '<div class="case-foot">' +
          '<span class="case-pages">' + c.pages + ' pages</span>' +
          '<a class="text-link" href="' + escapeHtml(c.file) + '" target="_blank" rel="noopener">Open PDF ' + EXT_SVG + '<span class="sr-only"> (opens in a new tab)</span></a>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ------------------------------------------------------------------ *
   *  Reader
   * ------------------------------------------------------------------ */
  var reader = $('#reader');
  var readerPanel = $('#reader-panel');
  var readerScroll = $('#reader-scroll');
  var readerContent = $('#reader-content');
  var readerTitle = $('#reader-title');
  var readerKicker = $('#reader-kicker');
  var readerSub = $('#reader-sub');
  var readerRaw = $('#reader-raw');
  var readerGh = $('#reader-gh');
  var readerClose = $('#reader-close');
  var readerPrev = $('#reader-prev');
  var readerNext = $('#reader-next');
  var tocNav = $('#toc-nav');
  var tocMobile = $('#toc-mobile');
  var tocMobileNav = $('#toc-mobile-nav');
  var progressBar = $('#reader-progress-bar');
  var FOCUSABLE = 'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  var inertTargets = $$('.skip-link, .site-header, main, .site-footer');

  function setBackgroundInert(on) {
    inertTargets.forEach(function (el) {
      if ('inert' in el) el.inert = on;
      if (on) el.setAttribute('aria-hidden', 'true');
      else el.removeAttribute('aria-hidden');
    });
  }

  function tocHtml(toc) {
    return toc.map(function (t) {
      return '<button type="button" class="toc-link lvl-' + t.level + '" data-target="' + t.id + '">' + escapeHtml(t.text) + '</button>';
    }).join('');
  }

  function setActiveToc(id) {
    $$('.toc-link', readerPanel).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-target') === id);
    });
  }

  function updateProgress() {
    if (!progressBar || !readerScroll) return;
    var max = readerScroll.scrollHeight - readerScroll.clientHeight;
    var pct = max > 0 ? (readerScroll.scrollTop / max) * 100 : 0;
    progressBar.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function updateActiveToc() {
    if (!state.tocIds.length) return;
    var top = readerScroll.getBoundingClientRect().top;
    var active = state.tocIds[0];
    for (var i = 0; i < state.tocIds.length; i++) {
      var el = document.getElementById(state.tocIds[i]);
      if (!el) continue;
      if (el.getBoundingClientRect().top - top <= 120) active = state.tocIds[i];
      else break;
    }
    setActiveToc(active);
  }

  function setNavButton(btn, note, dir) {
    if (!btn) return;
    if (!note) {
      btn.hidden = true;
      btn.setAttribute('data-note', '');
      btn.innerHTML = '';
      return;
    }
    btn.hidden = false;
    btn.setAttribute('data-note', note.id);
    btn.innerHTML = '<span>' + (dir === 'prev' ? '← Previous' : 'Next →') + '</span><strong>' + escapeHtml(note.title) + '</strong>';
  }

  function openNote(id, options) {
    options = options || {};
    var note = DATA.notes.find(function (n) { return n.id === id; });
    if (!note || !reader || !readerPanel) return;

    var wasOpen = !reader.hidden;
    if (wasOpen && state.activeNote === id) return;

    if (!wasOpen) {
      state.lastFocus = document.activeElement;
      state.returnHash = location.hash && !/^#note\//.test(location.hash) ? location.hash : '';
    }
    state.activeNote = id;

    readerKicker.textContent = note.kicker;
    readerTitle.textContent = note.title;
    readerSub.textContent = note.minutes + ' min read · ' + note.topics + ' topics · ' + (note.tags || []).join(' · ');

    readerRaw.setAttribute('href', note.file);
    readerRaw.setAttribute('download', note.file);
    readerGh.setAttribute('href', REPO_BLOB + note.file.split('/').map(encodeURIComponent).join('/'));

    var rendered = renderMarkdown(note.content);
    readerContent.innerHTML = rendered.html;
    state.tocIds = rendered.toc.map(function (t) { return t.id; });
    tocNav.innerHTML = tocHtml(rendered.toc);
    tocMobileNav.innerHTML = tocHtml(rendered.toc);
    tocMobile.open = false;

    var index = DATA.notes.indexOf(note);
    setNavButton(readerPrev, DATA.notes[index - 1], 'prev');
    setNavButton(readerNext, DATA.notes[index + 1], 'next');

    reader.hidden = false;
    document.body.classList.add('reader-open');
    setBackgroundInert(true);
    readerScroll.scrollTop = 0;
    setActiveToc(state.tocIds[0] || '');
    updateProgress();

    window.requestAnimationFrame(function () {
      updateActiveToc();
      updateProgress();
      try { readerPanel.focus({ preventScroll: true }); } catch (e) { readerPanel.focus(); }
    });

    if (options.history === 'push') {
      try { history.pushState({ note: id }, '', '#note/' + encodeURIComponent(id)); } catch (e) {}
    } else if (options.history === 'replace') {
      try { history.replaceState({ note: id }, '', '#note/' + encodeURIComponent(id)); } catch (e) {}
    }
  }

  function closeReader(fromPop) {
    if (!reader || reader.hidden) return;
    reader.hidden = true;
    document.body.classList.remove('reader-open');
    setBackgroundInert(false);

    if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
      try { state.lastFocus.focus({ preventScroll: true }); } catch (e) { state.lastFocus.focus(); }
    }
    state.lastFocus = null;
    state.activeNote = null;
    if (progressBar) progressBar.style.width = '0%';

    if (!fromPop) {
      try { history.replaceState(null, '', location.pathname + location.search + (state.returnHash || '')); } catch (e) {}
      state.returnHash = '';
    }
  }

  function handleLocationChange() {
    var match = location.hash.match(/^#note\/(.+)$/);
    if (match) {
      var id = match[1];
      try { id = decodeURIComponent(id); } catch (e) {}
      if (DATA.notes.some(function (n) { return n.id === id; })) {
        openNote(id, { history: 'none' });
        return;
      }
    }
    if (!reader.hidden) closeReader(true);
  }

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var sug = target.closest('[data-suggest]');
    if (sug) {
      e.preventDefault();
      var value = sug.getAttribute('data-suggest') || sug.textContent.trim();
      if (!searchInput) return;
      searchInput.value = value;
      state.query = value;
      renderNotes();
      if (sug.closest('.search-suggest')) scrollToNotes();
      focusFirstResult();
      return;
    }

    var card = target.closest('a[data-note]');
    if (card) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openNote(card.getAttribute('data-note'), { history: 'push' });
      return;
    }

    if (target.closest('[data-close]')) closeReader(false);
  });

  if (readerClose) readerClose.addEventListener('click', function () { closeReader(false); });

  if (readerPrev) readerPrev.addEventListener('click', function () {
    var id = readerPrev.getAttribute('data-note');
    if (id) openNote(id, { history: 'push' });
  });
  if (readerNext) readerNext.addEventListener('click', function () {
    var id = readerNext.getAttribute('data-note');
    if (id) openNote(id, { history: 'push' });
  });

  readerPanel.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-target]') : null;
    if (!btn || !readerPanel.contains(btn)) return;
    var target = document.getElementById(btn.getAttribute('data-target'));
    if (!target) return;
    if (tocMobile.contains(btn)) tocMobile.open = false;
    var top = target.getBoundingClientRect().top - readerScroll.getBoundingClientRect().top + readerScroll.scrollTop - 12;
    readerScroll.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
    setActiveToc(btn.getAttribute('data-target'));
  });

  readerScroll.addEventListener('scroll', function () {
    if (state.scrollTicking) return;
    state.scrollTicking = true;
    window.requestAnimationFrame(function () {
      state.scrollTicking = false;
      updateProgress();
      updateActiveToc();
    });
  }, { passive: true });

  reader.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeReader(false);
      return;
    }
    if (e.key !== 'Tab') return;
    var focusable = $$(FOCUSABLE, readerPanel).filter(function (el) {
      return el.offsetParent !== null && !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true';
    });
    if (!focusable.length) {
      e.preventDefault();
      readerPanel.focus();
      return;
    }
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    var active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || active === readerPanel || !readerPanel.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last || active === readerPanel || !readerPanel.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('popstate', handleLocationChange);
  window.addEventListener('hashchange', handleLocationChange);

  /* ------------------------------------------------------------------ *
   *  Init
   * ------------------------------------------------------------------ */
  function init() {
    renderGuide();
    renderCases();
    renderNotes();

    // Deep link: /#note/section-1
    var match = location.hash.match(/^#note\/(.+)$/);
    if (match) {
      var id = match[1];
      try { id = decodeURIComponent(id); } catch (e) {}
      if (DATA.notes.some(function (n) { return n.id === id; })) openNote(id, { history: 'none' });
    }
  }

  try {
    init();
  } catch (err) {
    if (window.console) console.error(err);
  }
})();
