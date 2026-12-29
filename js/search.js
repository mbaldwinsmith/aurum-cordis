'use strict';

// The site has no build step. Use the same passage IDs in live and inert documents,
// so that a search result always addresses the passage that produced it.
window.AurumBook = (() => {
  const root = new URL('../', document.currentScript.src);
  const chapters = [
    ['index', 'Introduction'], ['prima-materia', 'Prima Materia'],
    ['four-elements', 'The Four Elements'], ['sulphur-mercury-salt', 'Tria Prima'],
    ['seven-metals', 'The Seven Metals'], ['nigredo', 'Nigredo'], ['albedo', 'Albedo'],
    ['citrinitas', 'Citrinitas'], ['rubedo', 'Rubedo'],
    ['philosophers-stone', 'The Philosopher’s Stone'], ['opus-magnum', 'The Opus Magnum'],
    ['jung', 'Jung & Alchemy'], ['sophia', 'Sophia · Wisdom at the Table'],
    ['epilogue', 'Epilogue · The Multiplication of Gold'],
    ['bibliography', 'Bibliography'], ['cross-reference', 'Cross-reference index']
  ].map(([id, title], i) => ({ id, title, href: new URL((i ? 'pages/' : '') + id + '.html', root).href }));
  const current = chapters.find(c => location.pathname.endsWith('/' + c.id + '.html')) || chapters[0];
  const normalise = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'");
  const sections = 'h2,h3,.footnotes__title,.bib-category__title,.planet-rung__metal,.process-card__latin';
  const exclude = 'script,style,svg,nav,footer,button,dialog,.reader-bar,.reader-turn,.home-search,.fn-back,.footnote-ref,.xref-grid,.filter-bar,.results-meta,.empty-state,.visually-hidden,.downloads,.module-card,thead,[aria-hidden="true"]';
  function passages(doc) {
    const ids = new Set(Array.from(doc.querySelectorAll('[id]'), el => el.id));
    const records = [];
    const walker = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT);
    const groups = new Map();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!parent || !node.data.trim() || parent.closest(exclude)) continue;
      const el = parent.closest('.bib-entry,.footnote,.wheel-info__panel') ||
        parent.closest(sections + ',h1,h4,h5,h6,p,li,td,th,blockquote,figcaption,dt,dd,div,section,article');
      if (!el) continue;
      if (!groups.has(el)) groups.set(el, []);
      groups.get(el).push(node.data);
    }
    let section = '';
    for (const [el, pieces] of groups) {
      const text = pieces.join(' ').replace(/\s+/g, ' ').replace(/ +([.,:;?!])/g,'$1').trim();
      if (!/[\p{L}\p{N}]/u.test(text)) continue;
      const heading = el.matches(sections);
      if (heading) section = text;
      if (!el.id) {
        const slug = normalise(text).match(/[a-z0-9]+/g)?.slice(0, 8).join('-') || 'text';
        const base = (heading ? 'section-' : 'passage-') + slug;
        let id = base, n = 1;
        while (ids.has(id)) id = base + '-' + (++n);
        el.id = id;
        ids.add(id);
      }
      records.push({ el, id: el.id, text, section, heading, title:el.matches('h1') });
    }
    return records;
  }
  const local = passages(document.body);
  let pending;
  async function load(chapter) {
    let rows;
    if (chapter.id === 'cross-reference') {
      const res = await fetch(new URL('data/cross-reference.json', root));
      if (!res.ok) throw Error(res.status);
      rows = (await res.json()).entries.map(e => ({
        id: 'entry-' + e.id, section: e.alchemical_term,
        text: [e.alchemical_term,e.latin,e.category,...e.theological_correlates,...e.scripture,...e.jungian].join(' · ')
      }));
    } else if (chapter === current) rows = local;
    else {
      const res = await fetch(chapter.href);
      if (!res.ok) throw Error(res.status);
      const template = document.createElement('template');
      template.innerHTML = await res.text();
      rows = passages(template.content);
    }
    return rows.map(({ id, text, section, heading, title }) => ({
      chapter, id, text, section, heading, title, key: normalise(text)
    }));
  }

  function bind(input, results, showPanel) {
    const status = document.createElement('p');
    status.className = 'reader-status';
    status.setAttribute('role', 'status');
    results.removeAttribute('aria-live');
    results.before(status);
    let timer, revision = 0;
    async function search(restore) {
      const ticket = ++revision;
      const q = normalise(input.value.trim().replace(/\s+/g,' '));
      results.replaceChildren();
      status.textContent = '';
      if (!q) return;
      status.textContent = 'Searching…';
      pending ||= Promise.allSettled(chapters.map(load));
      const data = await pending;
      if (ticket !== revision) return;
      const missing = data.filter(r => r.status === 'rejected').length;
      if (missing) pending = null;
      const hits = data.flatMap(r => r.value || []).filter(r => r.key.includes(q))
        .sort((a,b) => Number(!!b.title) - Number(!!a.title) || Number(!!b.heading) - Number(!!a.heading));
      status.textContent = (hits.length ? hits.length + (hits.length === 1 ? ' match' : ' matches') :
        'No matches. Try a shorter phrase or a different spelling.') +
        (missing ? ' Some chapters could not be loaded. Check your connection and try again.' : '');
      let offset = 0;
      function more() {
        const first = results.childElementCount;
        for (const hit of hits.slice(offset, offset + 12)) {
          const li = document.createElement('li');
          const link = document.createElement('a');
          link.href = hit.chapter.href + '#' + hit.id;
          const title = document.createElement('strong');
          title.textContent = hit.chapter.title + (hit.section && hit.section !== hit.text ? ' · ' + hit.section : '');
          const pos = hit.key.indexOf(q), end = pos + q.length;
          const mark = document.createElement('mark');
          mark.textContent = hit.text.slice(pos,end);
          link.append(title, (pos > 65 ? '…' : '') + hit.text.slice(Math.max(0,pos-65),pos), mark,
            hit.text.slice(end,end+100) + (hit.text.length > end + 100 ? '…' : ''));
          li.append(link);
          results.append(li);
        }
        offset += 12;
        if (first && !restore) results.children[first].querySelector('a').focus();
        if (offset < hits.length) {
          const li = document.createElement('li');
          const btn = document.createElement('button');
          btn.textContent = 'More results';
          btn.onclick = () => { restore = null; li.remove(); more(); };
          li.append(btn);
          results.append(li);
        }
      }
      more();
      if (restore && hits.length) {
        while (offset < hits.length && offset <= restore.index) {
          results.lastElementChild.remove();
          more();
        }
        const selected = results.children[restore.index]?.querySelector('a');
        requestAnimationFrame(() => {
          selected?.focus({preventScroll:true});
          selected?.scrollIntoView({block:'center',behavior:'instant'});
        });
      }
    }
    // Save only on departure. A query belongs to this history entry, never
    // the address bar or a shared preference across visits.
    results.addEventListener('click', event => {
      const a = event.target.closest('a');
      if (!a || event.ctrlKey || event.metaKey || event.shiftKey || a.href === location.href) return;
      const index = Array.from(results.children).indexOf(a.parentElement);
      history.replaceState({...history.state, aurumQuery:{
        text: input.value, index, drawer: !!showPanel
      }}, '');
    });
    function restoreQuery() {
      const query = history.state?.aurumQuery;
      if (!query || query.drawer !== !!showPanel) return;
      const state = {...history.state};
      delete state.aurumQuery;
      history.replaceState(state, '');
      if (showPanel) showPanel();
      input.value = query.text;
      clearTimeout(timer);
      search(query);
    }
    window.addEventListener('pageshow', restoreQuery);
    window.addEventListener('popstate', restoreQuery);
    results.classList.add('reader-results');
    input.addEventListener('input', () => {
      ++revision;
      clearTimeout(timer);
      timer = setTimeout(search, 140);
    });
    if (input.value) search();
  }
  const home = document.getElementById('home-search-input');
  if (home) bind(home, document.getElementById('home-search-results'));
  return { chapters, current, local, bind };
})();
