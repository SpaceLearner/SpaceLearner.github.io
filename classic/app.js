'use strict';

(() => {
  const list = document.getElementById('paper-list');
  const filters = document.querySelector('.filters');
  const search = document.getElementById('paper-search');
  const results = document.getElementById('paper-results');
  const empty = document.querySelector('.paper-empty');
  const normalize = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // Search the original title and every author, including names in collapsed lists.
  const archive = [...list.querySelectorAll('.paper')].map(paper => {
    const fields = [...paper.querySelectorAll('.paper-title, .byline, .paper-summary, .paper-meta')];
    const text = normalize([paper.dataset.index, ...fields.map(el => el.textContent)].join(' '));
    const authors = paper.querySelector('details.paper-authors');
    const hiddenNames = authors ? normalize(authors.querySelector('.byline').textContent) : '';
    const preview = authors ? normalize(authors.querySelector('summary').textContent) : '';
    return {paper, text, compact: text.replaceAll(' ', ''), authors, hiddenNames, preview};
  });
  const searchOpened = new Set();
  let view = location.hash === '#publications' ? 'all' : 'selected';
  function updatePapers() {
    const query = normalize(search.value);
    const words = query.split(' ');
    const current = query ? 'all' : view;
    let count = 0;
    for (const {paper, text, compact, authors, hiddenNames, preview} of archive) {
      const matches = current === 'selected' ? paper.dataset.selected === 'true'
        : !query || words.every(word => text.includes(word) || (word.length > 3 && compact.includes(word)));
      paper.hidden = !matches;
      if (matches) count++;
      // If a match is in the collapsed part of a byline, show it in context.
      if (!authors) continue;
      const reveal = matches && query && words.some(word =>
        word.length > 1 && hiddenNames.includes(word) && !preview.includes(word));
      if (reveal && !authors.open) {
        authors.open = true;
        searchOpened.add(authors);
      } else if (!reveal && searchOpened.delete(authors)) {
        authors.open = false;
      }
    }
    for (const group of list.querySelectorAll('.paper-year')) {
      group.hidden = !group.querySelector('.paper:not([hidden])');
    }
    list.dataset.view = current;
    for (const button of filters.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === current));
    }
    const chinese = document.documentElement.lang === 'zh-CN';
    if (chinese) results.textContent = query ? '找到 ' + count + ' 篇论文' :
      (current === 'selected' ? '精选 ' : '共 ') + count + ' 篇论文';
    else results.textContent = query ? count + (count === 1 ? ' matching paper' : ' matching papers') :
      count + (current === 'selected' ? ' selected papers' : ' papers in the archive');
    empty.hidden = count !== 0;
  }
  for (const button of filters.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      view = button.dataset.filter;
      search.value = '';
      updatePapers();
    });
  }
  filters.hidden = false;
  search.closest('.paper-search').hidden = false;
  results.hidden = false;
  search.addEventListener('input', updatePapers);
  window.addEventListener('suite-language-change', updatePapers);
  window.addEventListener('pageshow', updatePapers);
  updatePapers();

  const links = [...document.querySelectorAll('nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const header = document.querySelector('.header');
  let frame;
  function updateNavigation() {
    frame = null;
    const threshold = header.offsetHeight + 58;
    let active = -1;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) active = index;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 3) active = links.length - 1;
    links.forEach((link, index) => {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(updateNavigation); };
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  schedule();
})();
