import type { Dance } from '../model.ts';
import { $ } from './dom.ts';

/** Navigation owns its presentation; the player owns dance state. */
export function createDanceNavigation(dances: readonly Dance[], href: (id: string) => string, onSelect: (id: string) => void) {
  const sidebar = $('#sidebar');
  const nav = $('#dance-navigation');
  const toggle = $<HTMLButtonElement>('#sidebar-toggle');
  const narrow = window.matchMedia('(max-width: 900px), (max-height: 500px)');
  const links = new Map<string, HTMLAnchorElement>();
  const groups = [['chain', 'Chain & line'], ['circle', 'Circle'], ['set', 'Set'], ['couple', 'Couple'], ['solo', 'Solo']] as const;
  for (const [category, title] of groups) {
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.id = `group-${category}`;
    heading.textContent = title;
    section.setAttribute('aria-labelledby', heading.id);
    const list = document.createElement('ul');
    for (const dance of dances.filter(d => d.category === category)) {
      const item = document.createElement('li');
      // Real links, so a dance can be opened in a new tab or its address
      // copied; a plain click changes dance in place, keeping the transition.
      const link = document.createElement('a');
      link.href = href(dance.id);
      link.textContent = dance.title;
      link.dataset.dance = dance.id;
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onSelect(dance.id);
        if (narrow.matches) { setExpanded(false); toggle.focus(); }
      });
      item.append(link);
      list.append(item);
      links.set(dance.id, link);
    }
    section.append(heading, list);
    nav.append(section);
  }
  function setExpanded(expanded: boolean) {
    document.body.classList.toggle('sidebar-collapsed', !expanded);
    nav.hidden = !expanded;
    $('#navigation-backdrop').hidden = !expanded || !narrow.matches;
    $('#sidebar-label').hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Collapse dance list' : 'Expand dance list');
    toggle.title = expanded ? 'Collapse dance list' : 'Expand dance list';
  }
  $('#navigation-backdrop').addEventListener('click', () => { setExpanded(false); toggle.focus(); });
  toggle.addEventListener('click', () => setExpanded(toggle.getAttribute('aria-expanded') !== 'true'));
  sidebar.addEventListener('keydown', event => {
    if (event.key === 'Escape') { setExpanded(false); toggle.focus(); }
  });
  narrow.addEventListener('change', () => setExpanded(!narrow.matches));
  setExpanded(!narrow.matches);
  return {
    setActive(id: string) {
      for (const [danceId, link] of links) {
        if (danceId === id) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    },
  };
}
