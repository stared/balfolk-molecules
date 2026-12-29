import type { Dance } from '../model.ts';
import { phraseBeats, phraseRepeats, phraseSpans } from '../engine/phrase-structure.ts';
import { musicalBeatsPerPhrase } from '../engine/timeline.ts';
import { $ } from './dom.ts';

// A shared phone caption spans adjacent movements. Each original button
// still owns its exact beats, tooltip, keyboard focus and seek target.
const phoneCaptions: Record<string, readonly [start: number, beats: number, caption: string][]> = {
  cercle: [[48,16,'Walk then open']],
  chapelloise: [
    [0,4,'Walk, turn'],[8,4,'Walk, turn'],[16,4,'Spring'],[20,4,'Cross'],
    [24,4,'Spring'],[28,4,'Pass'],
  ],
  'congo-de-captieux': [
    [0,8,'In, out'],[8,8,'Arch'],[16,8,'Palms'],[24,8,'Pass'],
    [32,8,'Cross'],[40,8,'Chase'],[48,8,'Cross'],[56,8,'Reunite'],
  ],
};
const phoneLabels: Record<string, Record<string,string>> = {
  madison: {'Three steps':'Steps'},
  cercle: {Everyone:'All',Followers:'Follows',Leaders:'Leads'},
  chapelloise: {Backward:'Back'},
  'drumul-dracului': {Stamps:'St'},
  repasseado: {Greetings:'Greet',Claps:'Clap',Partner:'Pair','In place':'Step'},
  'congo-de-captieux': {},
  'bal-limousine': {Step:'S',Partner:'New',Pass:'P',In:'I'},
};

/** Static phrase boundaries share the scrubber's exact horizontal scale. */
export function createPhraseStructure(seek: (time: number) => void) {
  const panel = $('#phrase-structure');
  const score = $('#phrase-score');
  let buttons: HTMLButtonElement[] = [];
  let wasDisabled = false;
  const measure = document.createElement('canvas').getContext('2d')!;
  // Short forms retain the same wording at every occurrence in a tier.
  // A single-letter action is read in the context of its movement above it.
  const shortLabels: Record<string, readonly string[]> = {
    Forward: ['Fwd', 'F'], Backward: ['Back', 'B'], Back: ['B'],
    Grapevine: ['Vine', 'V'],
    Right: ['R'], Left: ['L'], Step: ['S'], Stamps: ['St', 'S'], Stamp: ['St', 'S'],
    Side: ['Sd', 'S'], Close: ['Cl', 'C'], Cross: ['Cr', 'C'], Recover: ['Rec', 'R'],
    Hold: ['H'], Open: ['O'], Walk: ['W'], Sway: ['Sw', 'S'], Turn: ['T'], Hip: ['H'],
    'Rock R': ['Rk R', 'R'], 'Rock L': ['Rk L', 'L'],
    Together: ['Tog', 'T'], Apart: ['A'], 'Swap sides': ['Swap', 'Sw'],
    'New partner': ['Partner', 'P'], Settle: ['Set', 'S'], Pass: ['P'], Spring: ['Spr', 'S'],
    Outward: ['Out', 'O'], Return: ['Ret', 'R'], Exchange: ['Exch', 'E'],
    Progression: ['Prog', 'P'], Crossing: ['Cross', 'C'], Travel: ['Trav', 'T'],
    'Left lead': ['L lead', 'L'], 'Right lead': ['R lead', 'R'],
    'Travel left': ['Go left', 'Left'], 'Travel right': ['Go right', 'Right'],
    'Weight shift': ['Shift'], 'Small steps': ['Steps'],
    'Basic step': ['Basic', 'B'], 'In place': ['Place', 'P'],
    Followers: ['Foll', 'F'], Leaders: ['Lead', 'L'], Partners: ['Part', 'P'],
    Promenade: ['Prom', 'P'], Approach: ['Appr', 'A'], Straight: ['Str', 'S'],
    Turning: ['Turn', 'T'], Sideways: ['Side', 'S'], Transfer: ['Trans', 'T'],
    Lower: ['Low', 'L'], Circle: ['Circ', 'C'], Swing: ['Sw', 'S'],
    Lines: ['Ln', 'L'], Meet: ['M'], In: ['I'], Out: ['O'],
    Counterpartners: ['Counterpart', 'Counter', 'C'], Pastourelle: ['Past', 'P'],
    Tiroir: ['Tir', 'T'], Chase: ['Ch', 'C'], Home: ['H'], Play: ['P'], Reunite: ['Reun', 'R'],
  };
  const tooltip = document.createElement('div');
  tooltip.className = 'phrase-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  document.body.append(tooltip);
  let touchInspection = false;
  const hideTooltip = () => { tooltip.hidden = true; };
  const showTooltip = (button: HTMLButtonElement) => {
    if (button.disabled) return;
    tooltip.textContent = button.dataset.description!;
    tooltip.hidden = false;
    const cell = button.getBoundingClientRect();
    const bounds = score.getBoundingClientRect();
    const width = tooltip.getBoundingClientRect().width;
    tooltip.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, cell.left + cell.width / 2 - width / 2))}px`;
    tooltip.style.top = `${Math.max(8, bounds.top - tooltip.getBoundingClientRect().height - 6)}px`;
  };
  const targetButton = (target: EventTarget | null) => target instanceof Element
    ? target.closest<HTMLButtonElement>('#phrase-score button') : null;
  score.addEventListener('pointerover', event => {
    const button = targetButton(event.target);
    if (button && event.pointerType !== 'touch') { touchInspection = false; showTooltip(button); }
  });
  score.addEventListener('pointerout', event => {
    if (!touchInspection && targetButton(event.target) !== targetButton(event.relatedTarget)) hideTooltip();
  });
  score.addEventListener('focusin', event => {
    const button = targetButton(event.target);
    if (button) showTooltip(button);
  });
  score.addEventListener('focusout', hideTooltip);
  document.addEventListener('pointerdown', event => {
    const button = targetButton(event.target);
    touchInspection = event.pointerType === 'touch';
    if (button) showTooltip(button); else hideTooltip();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTooltip(); });
  const describe = (button: HTMLButtonElement, name: string, ancestors: string[], start: number, beats: number, detail?: string) => {
    button.dataset.label = name;
    button.dataset.beat = String(start);
    const position = beats === 0.5
      ? `Beat ${Math.floor(start) + 1}, ${Number.isInteger(start) ? 'first' : 'second'} half`
      : beats === 1 ? `Beat ${start + 1}` : `Beats ${start + 1}–${start + beats}`;
    button.dataset.description = `${position}\n${[...ancestors, name].join(' › ')}`;
    if (detail) button.dataset.description += '\n' + detail;
    button.setAttribute('aria-label', button.dataset.description!);
    const text = document.createElement('span');
    text.className = 'phrase-label';
    text.textContent = name;
    button.replaceChildren(text);
    return text;
  };
  const fitLabels = () => {
    hideTooltip();
    if (!score.clientWidth) return;
    const footwork = document.body.classList.contains('has-footwork');
    const compact = phoneLabels[score.dataset.dance ?? ''];
    const phone = score.clientWidth < 700;
    score.classList.toggle('phone-score', phone);
    const margin = footwork ? 2 : compact ? (phone ? 3 : 6) : 4;
    for (const selector of ['.phrase-group', '.phrase-section', '.phrase-action:not(.paired-step)', '.paired-step']) {
      const row = buttons.filter(button => button.matches(selector));
      if (!row.length) continue;
      const style = getComputedStyle(row[0]!);
      measure.font = `${style.fontSize} ${style.fontFamily}`;
      const available = (button: HTMLButtonElement) => {
        const width = score.clientWidth * parseFloat(button.style.width) / 100
          * (button.classList.contains('paired-step') ? 2 : 1);
        return Math.max(1, width - (width < 12 ? 0.5 : margin));
      };
      const labels = new Map<string, string>();
      for (const name of new Set(row.map(button => button.dataset.label!))) {
        if (compact) {
          labels.set(name, phone ? compact[name] ?? name : name);
          continue;
        }
        const space = Math.min(...row.filter(button => button.dataset.label === name).map(available));
        const choices = [name, ...(shortLabels[name] ?? [name[0]!])];
        // Preserve the short closing cue at phone widths. Travel has a natural short form.
        const minScale = footwork && name === 'Close' ? 0.84 : 1;
        labels.set(name, choices.find(label => measure.measureText(label).width * minScale <= space) ?? choices.at(-1)!);
      }
      // Directional counterparts use the same notation, even if one word is shorter.
      for (const [left, right] of [['Left', 'Right'], ['Left lead', 'Right lead'], ['Travel left', 'Travel right'], ['Rock L', 'Rock R']] as const) {
        if (labels.has(left) && labels.has(right) && (labels.get(left) !== left || labels.get(right) !== right)) {
          const level = Math.max(
            [left, ...shortLabels[left]!].indexOf(labels.get(left)!),
            [right, ...shortLabels[right]!].indexOf(labels.get(right)!),
          );
          labels.set(left, [left, ...shortLabels[left]!][level]!);
          labels.set(right, [right, ...shortLabels[right]!][level]!);
        }
      }
      for (const button of row) {
        const text = button.querySelector<HTMLElement>('.phrase-label')!;
        text.textContent = labels.get(button.dataset.label!)!;
        // At phone widths a 64-count cycle has ~5 px per action. Condense only
        // the final abbreviation, keeping its height and every beat position.
        const scale = Math.min(1, available(button) / measure.measureText(text.textContent).width);
        text.style.transform = scale < 1 ? `scaleX(${scale})` : '';
      }
    }
    if (phone) for (const caption of score.querySelectorAll<HTMLElement>('.phone-caption')) {
      const style = getComputedStyle(caption);
      measure.font = `${style.fontSize} ${style.fontFamily}`;
      const scale = Math.min(1, (caption.clientWidth - 3) / measure.measureText(caption.textContent!).width);
      caption.style.transform = `scaleX(${scale})`;
    }
  };
  new ResizeObserver(fitLabels).observe($('#timeline-scroll'));
  return {
    setup(dance: Dance) {
      buttons = []; wasDisabled = false;
      hideTooltip();
      score.replaceChildren();
      panel.hidden = !dance.structure;
      document.body.classList.toggle('has-structure', !!dance.structure);
      if (!dance.structure) return;
      score.dataset.dance = dance.id;
      const compact = !!phoneLabels[dance.id];
      const captions = phoneCaptions[dance.id] ?? [];
      score.classList.toggle('compact-score', compact);
      const spans = phraseSpans(dance.structure.phrase);
      const supports = spans.filter(span => span.foot);
      const footwork = supports.length > 0;
      document.body.classList.toggle('has-footwork', footwork);
      // Nested scores expose figure, movement and action; Bourrée groups repeats.
      const detailsOnDemand = ['drumul-dracului', 'congo-de-captieux', 'tzadik-katamar'].includes(dance.id);
      const nested = supports.some(span => span.depth === 3) || detailsOnDemand || dance.id === 'repasseado' || dance.id === 'bal-limousine';
      const bourree = dance.id === 'bourree';
      document.body.classList.toggle('phrase-bourree', bourree);
      const grouped = bourree || nested;
      const offset = grouped ? 24 : 0;
      score.classList.toggle('phrase-grouped', grouped);
      document.body.classList.toggle('phrase-grouped', grouped);
      score.classList.toggle('phrase-details-on-demand', detailsOnDemand);
      document.body.classList.toggle('phrase-details-on-demand', detailsOnDemand);
      const total = phraseBeats(dance.structure.phrase);
      const beatsPerPhrase = musicalBeatsPerPhrase(dance);
      const groups = nested ? spans.filter(span => span.depth === 1) : dance.sections.map(section => ({
        name: section.name, start: section.start * beatsPerPhrase, beats: section.duration * beatsPerPhrase,
      }));
      const motifDepth = nested ? 2 : 1;
      const motifs = spans.filter(span => span.depth === motifDepth);
      const actions = spans.filter(span => span.depth === motifDepth + 1);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('phrase-edges');
      const baseline = footwork ? 58 : detailsOnDemand ? 36 : bourree ? 56 : 60;
      svg.setAttribute('viewBox', `0 0 1000 ${baseline + offset}`);
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      const drawn = new Set<string>();
      const edge = (x1: number, y1: number, x2: number, y2: number, color: string) => {
        const key = [x1,y1,x2,y2].join(',');
        if (drawn.has(key)) return;
        drawn.add(key);
        const line = document.createElementNS(svg.namespaceURI, 'line');
        for (const [key, value] of Object.entries({x1,y1:y1+offset,x2,y2:y2+offset})) line.setAttribute(key, String(value));
        // Adjacent steps share one bracket only while their phone caption is visible.
        if (x1 === x2 && y1 + offset === 32 && captions.some(([start, beats]) =>
          x1 > start / total * 1000 && x1 < (start + beats) / total * 1000)) {
          line.classList.add('caption-divider');
        }
        line.setAttribute('stroke', color);
        line.setAttribute('vector-effect', 'non-scaling-stroke');
        svg.append(line);
      };
      // Draw each shared edge once. Labels never change the beat geometry.
      edge(0, baseline, 1000, baseline, '#b6b8c1');
      const palette = ['#747aac', '#a17496', '#73899a', '#8b819e'];
      // Colour the two travelling triples alike, while the turn starts a new section.
      const footColors = ['#545b98', '#8d4676'];
      const names = [...new Set(groups.map(group => group.name))];
      const groupColors = groups.map((group, index) => footwork
        ? footColors[groups.findIndex(g => g.name === group.name) % footColors.length]!
        : palette[(compact ? names.indexOf(group.name) : index) % palette.length]!);
      const motifColors = new Map<string, string>();
      const sectionColors = new Map<number, string>();
      const bracket = (start: number, end: number, top: number, color: string) => {
        const stroke = footwork ? (color === footColors[0] ? '#929ac0' : '#b994ad') : color;
        const tip = top + (footwork ? 7 : 6);
        edge(start, top, end, top, stroke);
        edge(start, top, start, tip, stroke);
        edge(end, top, end, tip, stroke);
        if (footwork && top + offset === 8 && start > 0) edge(start, tip, start, top + 24, '#d0d2db');
      };
      if (grouped) for (const [index, group] of groups.entries()) {
        const start = group.start / total;
        const width = group.beats / total;
        const color = groupColors[index]!;
        bracket(start * 1000, (start + width) * 1000, 8 - offset, color);
        const label = document.createElement('button');
        label.type = 'button'; label.className = 'phrase-group';
        label.style.left = `${start * 100}%`; label.style.width = `${width * 100}%`;
        label.style.color = color;
        describe(label, group.name, [], group.start, group.beats);
        label.addEventListener('click', () => seek(group.start / beatsPerPhrase));
        score.append(label); buttons.push(label);
      }
      for (const section of motifs) {
        if (!motifColors.has(section.name)) motifColors.set(section.name, palette[motifColors.size % palette.length]!);
        const groupIndex = groups.findIndex(g => section.start >= g.start && section.start < g.start + g.beats);
        const color = grouped || footwork ? groupColors[groupIndex]! : motifColors.get(section.name)!;
        sectionColors.set(section.start, color);
        const start = section.start / total, end = (section.start + section.beats) / total;
        bracket(start * 1000, end * 1000, 8, color);
        const label = document.createElement('button');
        label.type = 'button'; label.className = 'phrase-section';
        label.style.left = `${start * 100}%`; label.style.width = `${(end-start) * 100}%`;
        label.style.color = color;
        const group = grouped ? groups[groupIndex] : undefined;
        let detail = footwork || compact ? section.detail : undefined;
        if (footwork && dance.roles) detail = `Leader’s steps\n${section.detail}`;
        if (detailsOnDemand) {
          detail = dance.id === 'drumul-dracului'
            ? actions.filter(action => action.start >= section.start && action.start < section.start + section.beats)
              .map(action => action.name).join(' · ')
            : section.detail;
        }
        describe(label, section.name, group ? [group.name] : [], section.start, section.beats, detail);
        label.addEventListener('click', () => seek(section.start / beatsPerPhrase));
        score.append(label); buttons.push(label);
      }
      // Share a label across two identical bourrée steps, keeping both seek and hover targets.
      const pairs = bourree ? phraseRepeats(dance.structure.phrase).filter(r => r.times === 2) : [];
      const bottomRow = footwork ? supports : detailsOnDemand ? [] : actions;
      for (const span of bottomRow) {
        const x = span.start / total;
        const parent = motifs.find(motif => span.start >= motif.start && span.start < motif.start + motif.beats)!;
        const pair = pairs.find(r => r.name === span.name && span.start >= r.start && span.start < r.start + r.beats);
        if (!footwork && (!pair || span.start === pair.start)) {
          bracket(x * 1000, (span.start + (pair?.beats ?? span.beats)) / total * 1000, 32, sectionColors.get(parent.start)!);
        }
        edge(x * 1000, baseline - 5, x * 1000, baseline, '#b6b8c1');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = footwork ? 'phrase-foot' : 'phrase-action';
        if (!footwork) button.style.color = sectionColors.get(parent.start)!;
        button.style.left = `${x * 100}%`; button.style.width = `${span.beats / total * 100}%`;
        const group = grouped ? groups.find(group => span.start >= group.start && span.start < group.start + group.beats) : undefined;
        const path = [...(group ? [group.name] : []), parent.name];
        if (span.foot) {
          const foot = dance.roles ? `Leader’s ${span.foot.toLowerCase()} foot` : `${span.foot} foot`;
          const label = describe(button, foot, path, span.start, span.beats, span.detail);
          label.textContent = (span.name === 'Lower' ? 'Sink ' : '') + span.foot[0];
        } else {
          describe(button, span.name, path, span.start, span.beats, bourree || compact ? span.detail : undefined);
        }
        if (pair) button.classList.add('paired-step', span.start === pair.start ? 'pair-start' : 'pair-end');
        button.dataset.action = span.name.toLowerCase();
        button.addEventListener('click', () => seek(span.start / beatsPerPhrase));
        score.append(button); buttons.push(button);
      }
      for (const [start, beats, name] of captions) {
        const caption = document.createElement('span');
        caption.className = 'phone-caption';
        caption.setAttribute('aria-hidden', 'true');
        caption.textContent = name;
        caption.style.left = `${start / total * 100}%`;
        caption.style.width = `${beats / total * 100}%`;
        for (const button of buttons) {
          if (!button.matches(detailsOnDemand ? '.phrase-section' : '.phrase-action')) continue;
          const beat = Number(button.dataset.beat);
          if (beat >= start && beat < start + beats) {
            button.classList.add('shares-caption');
            caption.style.color = button.style.color;
          }
        }
        score.append(caption);
      }
      score.append(svg);
      // Fit complete labelled tiers to the same beat axis, without scrolling.
      fitLabels();

    },
    render(_time: number, disabled: boolean) {
      if (disabled === wasDisabled) return;
      if (disabled) hideTooltip();
      for (const button of buttons) button.disabled = disabled;
      wasDisabled = disabled;
    },
  };
}
