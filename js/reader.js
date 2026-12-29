'use strict';

(() => {
  const { current, chapters, local, bind } = window.AurumBook;
  const index = chapters.indexOf(current);
  const headings = local.filter(p => p.heading);
  const html = document.documentElement;
  const memory = {};
  let persistent = true;
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem('aurum.' + key)) ?? fallback; }
    catch { persistent = false; return memory[key] ?? fallback; }
  }
  function save(key, data) {
    memory[key] = data;
    try { localStorage.setItem('aurum.' + key, JSON.stringify(data)); }
    catch { persistent = false; }
  }
  const prefs = read('preferences', {});
  function apply() {
    html.dataset.paper = prefs.paper || 'dark';
    html.dataset.type = prefs.type || 'regular';
    html.dataset.leading = prefs.leading || 'regular';
    html.classList.toggle('reader-plain', !!prefs.plain);
    html.classList.toggle('reader-still', !!prefs.still);
  }
  apply();
  function make(tag, label, className) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  }
  function link(label, href) {
    const a = make('a', label);
    a.href = href;
    return a;
  }
  function button(label, action) {
    const b = make('button', label);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }

  const bar = make('nav', '', 'reader-bar');
  bar.setAttribute('aria-label','Reading tools');
  const position = make('span', current.title, 'reader-location');
  const track = make('span','','reader-progress');
  bar.append(position, track);
  document.querySelector('.nav').after(bar);
  html.classList.add('reader-on');

  const dialog = make('dialog', '', 'reader-drawer');
  dialog.setAttribute('aria-labelledby','reader-title');
  dialog.id = 'reader-drawer';
  const top = make('header');
  const title = make('h2');
  title.id = 'reader-title';
  const close = button('Close ×', () => dialog.close());
  top.append(title,close);
  const body = make('div','','reader-body');
  dialog.append(top,body);
  document.body.append(dialog);
  dialog.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (a && a.hash && a.hash === location.hash && a.pathname === location.pathname) {
      requestAnimationFrame(reveal);
    }
    if (a || (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)) dialog.close();
  });

  // Keep native fragments and history, including for passages indexed after parsing.
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !target.closest('section,article,main,header,.filter-bar')) return;
    if (target.matches('.wheel-info__panel')) {
      document.querySelector('[role="button"][data-element="' + target.dataset.element + '"]')
        ?.dispatchEvent(new MouseEvent('click'));
    }
    for (let el = target; el; el = el.parentElement) {
      if (el.matches('details')) el.open = true;
      if (el.matches('.animate-on-scroll')) el.classList.add('is-visible');
    }
    if (!target.hasAttribute('tabindex') && !target.matches('a,button,input,select')) target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:'instant',block:'start'});
  }
  addEventListener('hashchange', () => { if (!dialog.open) reveal(); });
  if (location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    addEventListener('DOMContentLoaded', reveal, { once:true });
  }

  function turn(chapter, direction) {
    const a = link(chapter.title, chapter.href);
    a.prepend(make('span', direction));
    return a;
  }
  function turns() {
    const nav = make('nav','','reader-turn');
    nav.setAttribute('aria-label','Chapter navigation');
    if (index) nav.append(turn(chapters[index-1], '← Previous chapter'));
    if (chapters[index+1]) nav.append(turn(chapters[index+1], 'Next chapter →'));
    return nav;
  }
  if (index) document.querySelector('footer')?.before(turns());

  let active, timer, savedView;
  function update() {
    const threshold = bar.getBoundingClientRect().bottom + 48;
    const limit = html.scrollHeight - innerHeight;
    track.style.width = Math.max(0, Math.min(100, scrollY / Math.max(1, limit) * 100)) + '%';
    active = headings.findLast(h => h.el.getBoundingClientRect().top <= threshold);
    position.textContent = active ? current.title + '  /  ' + active.text : current.title;
    if (!savedView && index && current.id !== 'cross-reference' && scrollY > 120) {
      const passage = point();
      if (passage) save('resume', passage);
    }
  }
  function point() {
    const top = bar.getBoundingClientRect().bottom + 20;
    const record = local.find(p => {
      const r = p.el.getBoundingClientRect();
      return r.height && r.bottom > top && r.top < innerHeight && !p.el.closest('.wheel-info__panel');
    }) || active || local[0];
    if (!record) return null;
    return { chapter:current.id, id:record.id, label:record.text.slice(0,90) + (record.text.length > 90 ? '…' : '') };
  }
  addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(update, 130);
  }, {passive:true});
  addEventListener('pagehide', update);
  update();

  function bookmark(item) {
    const chapter = chapters.find(c => c.id === item.chapter);
    return link(chapter.title + ' · ' + item.label, chapter.href + '#' + item.id);
  }
  if (!index) {
    const last = read('resume',null);
    const chapter = last && chapters.find(c => c.id === last.chapter);
    if (chapter) {
      const next = bookmark(last);
      next.textContent = 'Resume · ' + chapter.title;
      next.className = 'reader-resume';
      document.querySelector('.hero__content')?.append(next);
    }
  }
  function resume() {
    const last = read('resume',null);
    if (last && chapters.some(c => c.id === last.chapter)) {
      body.append(make('h3','Continue reading'), bookmark(last));
    }
  }
  function contents() {
    body.append(make('h3','In this chapter · ' + current.title));
    if (headings.length) {
      const n = active ? headings.indexOf(active) : -1;
      const jumps = make('div','','reader-jumps');
      if (n > 0) jumps.append(link('↑ Previous section','#' + headings[n-1].id));
      if (headings[n+1]) jumps.append(link('↓ Next section','#' + headings[n+1].id));
      body.append(jumps);
      for (const h of headings) {
        const a = link(h.text, '#' + h.id);
        if (!h.el.matches('h2,.footnotes__title')) a.className = 'reader-sub';
        if (h === active) a.setAttribute('aria-current','location');
        body.append(a);
      }
    } else if (current.id === 'cross-reference') {
      body.append(link('Filter entries','#search-input'),link('Results','#results-count'));
    }
    body.append(turns());
  }
  function book() {
    const tabs = make('div','','reader-tabs');
    function switchTo(localOnly) {
      tabs.children[0].setAttribute('aria-pressed', String(!localOnly));
      tabs.children[1].setAttribute('aria-pressed', String(localOnly));
      while (tabs.nextSibling) tabs.nextSibling.remove();
      if (localOnly) return contents();
      if (!index) resume();
      chapters.forEach((c,i) => {
        const group = {0:'Opening',1:'Foundations',5:'The four stages',9:'Synthesis',14:'Reference'}[i];
        if (group) body.append(make('h3',group));
        const a = link(c.title, c.href);
        if (c === current) a.setAttribute('aria-current','page');
        body.append(a);
      });
    }
    tabs.append(button('All chapters',() => switchTo(false)),button('This chapter',() => switchTo(true)));
    body.append(tabs);
    switchTo(index > 0);
  }
  function saved() {
    body.replaceChildren();
    const items = read('bookmarks',[]);
    const here = point();
    if (here && current.id !== 'cross-reference') {
      const exists = items.some(m => m.chapter === here.chapter && m.id === here.id);
      const add = button(exists ? 'Passage saved ✓' : '+ Bookmark this passage', () => {
        save('bookmarks', [here,...items]);
        saved();
        body.querySelector('button:not(:disabled)')?.focus();
      });
      add.disabled = exists;
      body.append(add,make('p',here.label));
    }
    resume();
    body.append(make('h3','Bookmarks'));
    if (!items.length) body.append(make('p','Save a passage while reading to find it here.'));
    for (const item of items) {
      if (!chapters.some(c => c.id === item.chapter)) continue;
      const row = make('div','','reader-item');
      const remove = button('Remove',() => {
        save('bookmarks',items.filter(x => x !== item));
        saved();
        body.querySelector('button:not(:disabled)')?.focus();
      });
      remove.setAttribute('aria-label','Remove bookmark for ' + item.label);
      row.append(bookmark(item),remove);
      body.append(row);
    }
    body.append(make('p', persistent ? 'Saved in this browser only.' : 'Browser storage is unavailable. Changes last only on this page.'));
  }
  // Reflow can move the current paragraph by several screens. Keep its position
  // relative to the toolbar and suspend resume writes until layout settles.
  function captureView() {
    const el = document.getElementById(point()?.id);
    savedView = { el, top:el?.getBoundingClientRect().top, y:scrollY };
  }
  dialog.addEventListener('close', () => {
    if (!savedView) return;
    const view = savedView;
    function restore() {
      if (savedView !== view) return;
      const y = view.el && view.y > 20 ?
        scrollY + view.el.getBoundingClientRect().top - view.top : view.y;
      window.scrollTo({ top:y, behavior:'instant' });
    }
    restore();
    requestAnimationFrame(() => {
      restore();
      document.fonts.ready.then(() => {
        if (savedView !== view) return;
        restore();
        savedView = null;
        update();
      });
    });
  });
  function preferences() {
    body.replaceChildren();
    for (const [key,name,choices] of [
      ['paper','Theme',{dark:'Dark',light:'Parchment',contrast:'High contrast'}],
      ['type','Text size',{regular:'Original',large:'Large',larger:'Larger'}],
      ['leading','Line spacing',{regular:'Original',relaxed:'Relaxed',wide:'Wide'}]
    ]) {
      const field = make('label',name);
      const select = make('select');
      for (const [value,label] of Object.entries(choices)) select.add(new Option(label,value,false,prefs[key] === value));
      select.onchange = () => { prefs[key] = select.value; apply(); save('preferences',prefs); };
      field.append(select);
      body.append(field);
    }
    for (const [key,name] of [['plain','Plain typeface'],['still','Reduce motion']]) {
      const field = make('label',name);
      const toggle = make('input');
      toggle.type = 'checkbox';
      toggle.checked = !!prefs[key];
      toggle.onchange = () => { prefs[key] = toggle.checked; apply(); save('preferences',prefs); };
      field.append(toggle);
      body.append(field);
    }
    body.append(make('p','The gold of the heart is love.','reader-sample'));
    body.append(button('Restore defaults',() => {
      Object.keys(prefs).forEach(k => delete prefs[k]);
      save('preferences',prefs);
      apply();
      preferences();
      body.querySelector('select').focus();
    }));
  }
  const search = make('input');
  search.type = 'search';
  search.placeholder = 'Try theosis or John 6';
  // A native search field consumes Escape when nonempty. Keep the drawer's
  // dismissal behaviour consistent and retain the query for the next visit.
  search.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.isComposing) {
      e.preventDefault();
      dialog.close();
    }
  });
  search.setAttribute('aria-label','Search chapters, passages and notes');
  const panel = make('div');
  const results = make('ul');
  panel.append(search,results);
  bind(search,results,() => open('Search the book',find));
  function open(label, render) {
    if (render === preferences) captureView();
    title.textContent = label;
    body.replaceChildren();
    render();
    dialog.showModal();
    body.scrollTop = 0;
    if (render === find) { search.focus(); search.select(); }
  }
  function find() { body.append(panel); }
  for (const [label, full, render] of [
    ['Contents','Contents',book],['Search','Search the book',find],
    ['Saved','Saved passages',saved],['Aa','Reading preferences',preferences]
  ]) {
    const btn = button(label, () => open(full,render));
    btn.setAttribute('aria-haspopup','dialog');
    btn.setAttribute('aria-controls',dialog.id);
    btn.setAttribute('aria-label',full);
    bar.append(btn);
  }
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') ||
        e.target.matches('input,textarea,select,[contenteditable]')) return;
    e.preventDefault();
    open('Search the book',find);
  });
})();
