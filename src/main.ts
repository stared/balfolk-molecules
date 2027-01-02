import { createYouTubePlayer } from './ui/youtube-player.ts';
import { bourreeRecordings, recordingsByDance } from './music/recordings.ts';
import { MusicClock } from './engine/music-clock.ts';
import { musicPosition, timeAtMusicPosition, tempoAtTime } from './engine/music-time.ts';
import { musicalBeatsPerPhrase, timelineTicks } from './engine/timeline.ts';
import { createPhraseStructure } from './ui/phrase-structure.ts';
import { bpmAtPosition, positionAtBpm, defaultBpm } from './engine/tempo.ts';
import { otherNames, pageTitle } from './dances/about.ts';
import { $ } from './ui/dom.ts';
import { createDanceNavigation } from './ui/dance-navigation.ts';
import { danceIdAt, dancePath } from './engine/routes.ts';
import { danceOpened, initAnalytics } from './analytics.ts';
import { renderFloor } from './ui/dance-floor.ts';
import { PointerGaze } from './ui/gaze.ts';
import { itemAt } from './utils/indexed.ts';
import { stepGuides, teachingVideos, wikipediaArticles } from './dances/videos.ts';
import { dances } from './dances/catalog.ts';
import { defaultPairCount, maxPairCount } from './dances/chapelloise.ts';
import { BourreeChaos } from './dances/bourree-chaos.ts';
import { CircleLive } from './engine/circle-live.ts';
import { GroupLive } from './engine/group-live.ts';
import { addOptions, optionsIn, withOptions } from './engine/options.ts';
import { stage } from './engine/regrouping.ts';
import { besideEachOther } from './engine/sets.ts';
import type { Dance, LiveFrame } from './model.ts';
import { FormationChange } from './engine/formation-change.ts';
import { DancerAssignment } from './engine/dancer-assignment.ts';
import { Trails, trailLength } from './engine/trails.ts';
const scrub = $<HTMLInputElement>('#scrub');
const tempoSlider = $<HTMLInputElement>('#tempo');
const tempos = new Map<string, number>();
let selectedRecordingId = '';
const musicToggle = $<HTMLButtonElement>('#music-toggle');
const musicPanel = $('#music-panel');
const musicToggleLabel = musicToggle.querySelector<HTMLElement>('.music-label')!;
let recording = itemAt(bourreeRecordings, 0);
let musicError = '';
let musicEnded = false;
let awaitingMusicRestart = false;
const musicClock = new MusicClock();
let loadingRecording = false;
const youtube = createYouTubePlayer($('#youtube-player'), musicChanged, message => {
  if (!withMusic()) return;
  musicError = message;
  // A blocked start needs a tap inside the iframe, which is normally hidden.
  if (!musicPanel.hidden || (!youtube.ready && $('#play').getAttribute('aria-busy') !== 'true')) return;
  closeSettings();
  musicPanel.hidden = false;
  musicToggle.setAttribute('aria-expanded', 'true');
  updateMusicStatus();
  positionMusicPanel();
});
let musicEnabled = true;
let musicDance = '';
function setMusicLabel(element: HTMLElement, title: string, artist = '') {
  const label = artist ? `${title} (${artist})` : title;
  if (element.textContent !== label) element.textContent = label;
}
function setupMusic() {
  if (musicDance === dance.id) return;
  musicDance = dance.id;
  const tracks = recordingsByDance[dance.id] ?? [];
  selectedRecordingId = musicEnabled ? tracks[0]?.videoId ?? '' : '';
  const choices = [{ id: '', label: 'No music', artist: '', description: 'No music' }, ...tracks.map(track => ({ id: track.videoId, label: track.title, artist: track.artist, description: `${track.title} (${track.artist})` }))];
  $('#music-recordings').replaceChildren(...choices.map(choice => {
    const button = document.createElement('button');
    button.type = 'button';
    const label = document.createElement('span'); label.className = 'music-label'; setMusicLabel(label, choice.label, choice.artist);
    button.append(label); button.title = choice.description;
    button.dataset.recording = choice.id;
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-label', choice.description);
    button.addEventListener('click', () => {
      closeMusic(); musicToggle.focus();
      void changeRecording(choice.id);
    });
    return button;
  }));
  recording = tracks.find(track => track.videoId === selectedRecordingId) ?? recording;
  musicError = ''; musicEnded = false; awaitingMusicRestart = false; musicClock.set(undefined);
  closeMusic();
}
function withMusic() { return !!recordingsByDance[dance.id]?.some(track => track.videoId === selectedRecordingId); }
function updateMusicStatus() {
  const status = $('#music-status');
  const message = !withMusic() ? '' : musicError || (!youtube.ready ? 'Loading…' : youtube.state === 3 ? 'Buffering…' : '');
  if (status.textContent !== message) status.textContent = message;
  status.hidden = !message;
  status.title = message;
  $('#music-preview').hidden = !withMusic();
  for (const button of document.querySelectorAll<HTMLButtonElement>('#music-recordings button')) {
    button.setAttribute('aria-checked', String(button.dataset.recording === selectedRecordingId));
  }
  musicToggle.classList.toggle('has-recording', withMusic());
  const musicLabel = `Music: ${withMusic() ? `${recording.title} (${recording.artist})` : 'No music'}`;
  musicToggle.setAttribute('aria-label', musicLabel);
  musicToggle.title = musicLabel;
  updateMusicToggleLabel();
  tempoSlider.disabled = withMusic();
  updatePlayButton();
}
function updatePlayButton() {
  const button = $<HTMLButtonElement>('#play');
  const music = withMusic() && !rearrangement;
  const waiting = music && !musicError && youtube.playing && youtube.state !== 1;
  const pauseAction = withMusic() ? youtube.playing || (!!rearrangement && playing) : playing;
  const label = waiting ? (youtube.ready ? 'Buffering music, press to cancel' : 'Loading music, press to cancel') : pauseAction ? 'Pause' : 'Play';
  const text = waiting ? '' : pauseAction ? 'Pause' : 'Play';
  if (button.textContent !== text) button.textContent = text;
  button.classList.toggle('is-loading', waiting);
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-busy', String(waiting));
  button.title = music && musicError ? musicError : label;
  button.disabled = music && !!musicError && !youtube.ready;
  button.dataset.action = pauseAction ? 'pause' : 'play';
}
function musicChanged() {
  // A video must not keep playing after its dance has been hidden.
  if (!withMusic()) { if (youtube.state === 1 || youtube.state === 3) youtube.pause(); return; }
  if (withMusic() && !rearrangement && !loadingRecording) {
    playing = youtube.playing && youtube.state === 1;
    if (playing && musicEnded && youtube.time >= recording.beats.at(-1)!) restartMusicClock();
    if (playing) { musicEnded = false; musicError = ''; }
    followMusic(); render();
  } else if (rearrangement) {
    render();
  }
  updateMusicStatus();
}
function restartMusicClock() {
  // seekTo is asynchronous: the old end timestamp may remain visible even
  // after PLAYING arrives. Do not immediately stop that new Play request.
  awaitingMusicRestart = youtube.time >= recording.beats.at(-1)!;
  progress = 0; cycle = 0;
  youtube.seek(recording.beats[0]!);
  musicClock.set(recording.beats[0]!);
}
/** `elapsed` is the seconds played since the last drawn frame. */
function followMusic(elapsed = 0) {
  if (awaitingMusicRestart) {
    if (youtube.time >= recording.beats.at(-1)!) return;
    awaitingMusicRestart = false;
  }
  // The dance waits on its first beat through any introduction.
  const seconds = musicClock.follow(Math.max(youtube.time, recording.beats[0]!), elapsed);
  const position = musicPosition(seconds, recording.beats, dance.duration * musicalBeatsPerPhrase(dance), musicalBeatsPerPhrase(dance), recording.danceOffset);
  progress = position.progress; cycle = position.cycle;
}
function seekDance(time: number) {
  awaitingMusicRestart = false;
  if (withMusic()) {
    youtube.pause();
    const seconds = timeAtMusicPosition(cycle,time,recording.beats,dance.duration*musicalBeatsPerPhrase(dance),musicalBeatsPerPhrase(dance),recording.danceOffset);
    youtube.seek(seconds);
    musicClock.set(seconds);
  }
  playing = false; progress = time; if (withMusic()) followMusic(); render();
}

const letters = $<HTMLInputElement>('#letters');
const base = import.meta.env.BASE_URL;
const danceIds = dances.map(d => d.id);
const danceAtLocation = () => danceIdAt(base, location.pathname, location.search, danceIds);
const navigation = createDanceNavigation(dances, id => dancePath(base, id), id => selectDance(id));
const structure = createPhraseStructure(time => seekDance(time));
/** Every set improvises its own encounters. */
const chaos = Array.from({ length: dances.find(d => d.id === 'bourree')!.group!.max }, () => new BourreeChaos());
const chaosControl = $<HTMLInputElement>('#chaos');
const usualView = '-210 -200 420 400';
const frontPageDance = 'chapelloise';
const landing = danceAtLocation() ?? frontPageDance;
/** The parts of each dance that go another way, from the address and the settings. */
const chosen = new Map(dances.map(d => [d.id, d.id === landing ? optionsIn(d, location.search) : new Map<string, string>()]));
const versionOf = (d: Dance) => withOptions(d, chosen.get(d.id)!);
let dance = versionOf(dances.find(d => d.id === landing)!);
/** What joins or leaves together. */
const unitOf = (dance: Dance) => dance.group?.unit ?? (dance.roles ? 'pair' : undefined);
const usualCount = (dance: Dance) => dance.group?.usual ?? dance.pairs ?? defaultPairCount;
/** The number asked for in the address, such as `?pairs=8` or `?lines=6`. */
function askedCount(unit: string): number | undefined {
  const text = new URLSearchParams(location.search).get(unit + 's'), count = Number(text);
  return text !== null && Number.isInteger(count) && count > 0 ? count : undefined;
}
const groups = new Map(dances.map(versionOf).flatMap((d): [string, CircleLive | GroupLive][] => {
  const unit = unitOf(d);
  if (!unit) return [];
  const asked = askedCount(unit);
  // Another dance would not have the same number of dancers in its circle or lines.
  if (d.group) return [[d.id, new GroupLive(d.group, choreographyOf(d), d.id === dance.id ? asked : undefined, d)]];
  return [[d.id, new CircleLive(asked !== undefined && asked <= maxPairCount ? asked : usualCount(d), d.frame, d.progression, d.cycleTurn, d)]];
}));
/** Each Bourrée set has its own chaos; every other dance goes as written. */
function choreographyOf(d: Dance): (time: number, cycle: number, count: number) => LiveFrame {
  const stay = chosen.get(d.id)!.has('places');
  if (d.id === 'bourree') return (time, cycle, count) => besideEachOther(chaos.slice(0, count).map(set => {
    set.stay = stay;
    const state = set.frame(time, cycle);
    return { ...state, weight: state.rhythm.weight };
  }), d);
  return d.frame;
}
let live = groups.get(dance.id);
function sectionAt(time:number) {
  return dance.sections.find(section=>time<section.start+section.duration) ?? itemAt(dance.sections,dance.sections.length-1);
}
const videosPanel = $('#videos-panel');
function positionVideos() {
  if (!videosPanel.matches(':popover-open')) return;
  const header = $('.player-header').getBoundingClientRect();
  videosPanel.style.top = header.bottom + 'px';
  videosPanel.style.left = header.left + 'px';
  videosPanel.style.maxWidth = header.width + 'px';
  videosPanel.style.maxHeight = Math.max(0, window.innerHeight - header.bottom - 16) + 'px';
}
videosPanel.addEventListener('toggle', positionVideos);
new ResizeObserver(positionVideos).observe($('.player-header'));
window.addEventListener('resize', positionVideos);
videosPanel.addEventListener('click', event => {
  if (!(event.target instanceof Element && event.target.closest('a'))) return;
  pausePlayback();
  render();
  videosPanel.hidePopover();
});
function setupVideos() {
  if (videosPanel.matches(':popover-open')) videosPanel.hidePopover();
  const videos = teachingVideos[dance.id] ?? [];
  const guide = stepGuides[dance.id];
  const rows = videos.map(({ title, url, channel }) => learningLink(title, url, channel, 'youtube'));
  if (guide) rows.push(learningLink(guide.title, guide.url, guide.author, 'document'));
  const article = wikipediaArticles[dance.id];
  if (article) rows.push(learningLink(article, `https://en.wikipedia.org/wiki/${article.replaceAll(' ', '_')}`, 'Wikipedia', 'wikipedia'));
  $('#learning-links').replaceChildren(...rows);
}
function learningLink(title: string, url: string, credit: string, type: 'youtube' | 'document' | 'wikipedia') {
  const row = document.createElement('li');
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const format = type === 'youtube' ? 'YouTube' : type === 'wikipedia' ? 'Wikipedia' : new URL(url).pathname.endsWith('.pdf') ? 'PDF' : 'Web page';
  link.setAttribute('aria-label', title + ', ' + format);
  const icon = $<HTMLTemplateElement>('#' + type + '-icon');
  const lastWord = title.lastIndexOf(' ') + 1;
  const prefix = document.createElement('span');
  prefix.textContent = title.slice(0, lastWord);
  const ending = document.createElement('span');
  ending.className = 'link-ending';
  const word = document.createElement('span');
  word.textContent = title.slice(lastWord);
  ending.append(word, icon.content.cloneNode(true));
  link.append(prefix, ending);
  const source = document.createElement('span');
  source.textContent = credit;
  row.append(link, ' ', source);
  return row;
}
function showSections() {
  $('#sections').innerHTML = dance.sections.map((section, i) => `<button type="button" style="flex:${section.duration}" data-section="${i}" title="${section.detail}">${section.name}</button>`).join('');
}
function showTicks() {
  const totalBeats = dance.duration * musicalBeatsPerPhrase(dance);
  $('#ticks').innerHTML = timelineTicks(dance).map(tick =>
    `<i class="${tick.kind === 'beat' ? 'step' : tick.kind}" style="left:${tick.beat / totalBeats * 100}%"></i>`
  ).join('');
}
/** One switch in the settings for each part that can go another way. */
function showOptions() {
  $('#dance-options').replaceChildren(...(dance.options ?? []).map(({ key, label, usual, name, ways }) => {
    const row = document.createElement('label'), now = chosen.get(dance.id)!.get(key);
    if (!usual) {
      const box = document.createElement('input');
      box.type = 'checkbox'; box.autocomplete = 'off'; box.name = key; box.value = itemAt(ways, 0).value;
      box.checked = now !== undefined;
      row.append(box, label);
      return row;
    }
    const list = document.createElement('select');
    list.name = key; list.autocomplete = 'off';
    const others = ways.map(way => new Option(way.label, way.value));
    if (name) {
      const version = document.createElement('optgroup');
      version.label = name; version.append(...others);
      list.append(new Option(usual, ''), version);
    } else list.append(new Option(usual, ''), ...others);
    list.value = now ?? '';
    row.append(label, list);
    return row;
  }));
}
function setup() {
  setupVideos();
  setupMusic();
  navigation.setActive(dance.id);
  structure.setup(dance);
  $('#dance-title').textContent = dance.title;
  $('#dance-names').textContent = otherNames(dance);
  const unit = unitOf(dance);
  $('#pairs-control').hidden = !unit;
  if (unit) {
    const together = dance.group?.step === 2 ? `two ${unit}s` : unit;
    $('#add-pair').setAttribute('aria-label', `Add ${together}`);
    $('#remove-pair').setAttribute('aria-label', `Remove ${together}`);
  }
  showOptions();
  $('#chaos-control').hidden = dance.id !== 'bourree';
  document.title = pageTitle(dance);
  $('#dance-floor').setAttribute('aria-label', dance.description);
  tempoSlider.value = String(positionAtBpm(tempos.get(dance.id) ?? defaultBpm(dance)));
  showTempo();
  $('#roles').hidden = !dance.roles;
  scrub.max = String(dance.duration);
  showSections();
  showTicks();
  scrub.setAttribute('aria-label',`Dance timeline: ${dance.sections.length} sections, ${dance.phrases.length} phrases`);
  if (withMusic()) void youtube.load(recording.videoId, recording.beats[0]!);
  showLetters();
  updateMusicStatus();
}
let progress = 0;
let cycle = 0;
let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let previousTime: number | undefined;
let rearrangement: FormationChange | undefined;
let displayed: LiveFrame | undefined;
const identities=new DancerAssignment();
// Off unless asked for: the paths behind the dancers, as in the link previews.
const trails = new Trails();
const trailSlider = $<HTMLInputElement>('#trail-length');
function rawDanceFrame(): LiveFrame {
  return live ? live.frame(progress, cycle) : dance.frame(progress, cycle);
}
function danceFrame(): LiveFrame {return identities.apply(rawDanceFrame());}
/** Tell where the floor ends on this screen, for those who walk in and out. */
function measureStage(): void {
  const { width, height } = $('#dance-floor').getBoundingClientRect(), box = (dance.viewBox ?? usualView).split(' ').map(Number);
  const scale = Math.min(width / box[2]!, height / box[3]!);
  if (scale > 0) { stage.x = width / scale / 2; stage.y = height / scale / 2; }
}
new ResizeObserver(measureStage).observe($('#dance-floor'));
/** Fit the floor marks and the view to the number of people. */
function showSize(state: LiveFrame): void {
  const wanted = new Map((state.centres ?? [{ x: 0, y: 0 }]).map(({ x, y }) => [`${dance.id} ${x.toFixed(1)} ${y.toFixed(1)} ${state.ring?.toFixed(1)}`, { x, y }]));
  for (const mark of $('#guides').querySelectorAll<SVGGElement>('g:not(.gone)')) if (!wanted.delete(mark.dataset.mark!)) {
    mark.classList.add('gone');
    setTimeout(() => mark.remove(), 300);
  }
  for (const [key, { x, y }] of wanted) {
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    mark.dataset.mark = key;
    mark.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    mark.innerHTML = `${dance.guides}<path class="center" d="M -5 0 H 5 M 0 -5 V 5"/>`;
    if (state.ring !== undefined) mark.querySelector('circle')?.setAttribute('r', state.ring.toFixed(1));
    $('#guides').append(mark);
  }
  const [left, top, width, height] = (dance.viewBox ?? usualView).split(' ').map(side => Number(side) * (state.view ?? 1)) as [number, number, number, number];
  const { x, y } = state.middle ?? { x: 0, y: 0 };
  $('#dance-floor').setAttribute('viewBox', [left + x, top + y, width, height].map(side => Number(side.toFixed(1))).join(' '));
}
function render() {
  const state = rearrangement?.frame() ?? danceFrame();
  displayed=state;
  $('#dance-status').hidden = !rearrangement;
  scrub.disabled=!!rearrangement;
  for(const button of document.querySelectorAll<HTMLButtonElement>('#sections button'))button.disabled=!!rearrangement;
  if (!rearrangement) trails.record(cycle * dance.duration + progress, state.dancers.map(d => ({ id: d.id, x: d.x, y: d.y, follower: d.role === 'follower' || d.front === 1 })));
  else trails.clear();
  renderFloor(state, dance.id, !rearrangement, trails.discs(), id => gaze.look(id));
  structure.render(progress, !!rearrangement);
  $('#timeline').style.setProperty('--progress', `${progress / dance.duration * 100}%`);
  scrub.value = String(progress);
  const position=Math.min(progress,dance.duration-1e-9),section=sectionAt(position);
  scrub.setAttribute('aria-valuetext', `${section.name}, phrase ${Math.floor(position-section.start)+1}, beat ${Math.floor(position*musicalBeatsPerPhrase(dance))+1}`);
  updatePlayButton();
  showSize(state);
  if (live) {
    $('#pair-count').textContent = String(live.count);
    $('#pair-unit').textContent = unitOf(dance) + (live.count === 1 ? '' : 's');
    $<HTMLButtonElement>('#add-pair').disabled = !live.canAdd;
    $<HTMLButtonElement>('#remove-pair').disabled = !live.canRemove;
  }
}
$('#sections').addEventListener('click', event => {
  const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-section]') : null;
  if (button) seekDance(itemAt(dance.sections, Number(button.dataset.section)).start);
});
function pausePlayback() {
  youtube.pause();
  playing = false;
  if (withMusic() && !rearrangement) followMusic();
}
$('#play').addEventListener('click', () => {
  // Honour the action displayed on the button. Pause stops both channels,
  // including video started with its own controls during a formation change.
  if ($('#play').dataset.action === 'pause') {
    pausePlayback();
  } else if (withMusic() && !rearrangement) {
    if (youtube.ready && (musicEnded || youtube.time < recording.beats[0]! || youtube.time >= recording.beats.at(-1)!)) { restartMusicClock(); musicEnded = false; }
    musicError = '';
    youtube.play();
  } else playing = true;
  render();
});
$('#reset').addEventListener('click', () => { if (withMusic()) { youtube.pause(); youtube.seek(recording.beats[0]!); musicClock.set(recording.beats[0]!); playing = false; musicEnded = false; } progress = 0; cycle = 0; for (const set of chaos) set.reset(); live?.restart(); if(withMusic()) followMusic(); if(rearrangement && displayed)rearrangement=new FormationChange(displayed,danceFrame()); render(); });
$('#dance-options').addEventListener('change', ({ target }) => {
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
  const value = target instanceof HTMLInputElement && !target.checked ? '' : target.value;
  if (value) chosen.get(dance.id)!.set(target.name, value); else chosen.get(dance.id)!.delete(target.name);
  dance = versionOf(dances.find(d => d.id === dance.id)!);
  if (live instanceof CircleLive) live.become(dance, cycle, progress);
  else live?.become(choreographyOf(dance), cycle, progress);
  trails.clear();
  history.replaceState(null, '', danceAddress());
  structure.setup(dance);
  showSections();
  showTicks();
  $('#dance-floor').setAttribute('aria-label', dance.description);
  render();
});
chaosControl.addEventListener('input', () => {
  for (const set of chaos) set.setProbability(Number(chaosControl.value)/100);
  $('#chaos-value').textContent = `${chaosControl.value}%`;
});
function showLetters() { $('#dancers').classList.toggle('hide-letters', !letters.checked); }
letters.addEventListener('change', showLetters);
function updateMusicToggleLabel() {
  setMusicLabel(musicToggleLabel, withMusic() ? recording.title : 'No music', withMusic() ? recording.artist : '');
}
function closeMusic() {
  musicPanel.hidden = true; musicToggle.setAttribute('aria-expanded', 'false');
  // During initial setup, the dance has already been assigned.
  updateMusicToggleLabel();
}
function positionMusicPanel() {
  if (musicPanel.hidden) return;
  const rect = musicToggle.getBoundingClientRect();
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const below = Math.max(0, viewportHeight - rect.bottom - 12);
  const above = Math.max(0, rect.top - 12);
  musicPanel.style.maxHeight = 'none';
  const desired = musicPanel.scrollHeight + 2;
  const upwards = desired > below && above > below;
  musicPanel.classList.toggle('opens-up', upwards);
  musicToggle.classList.toggle('opens-up', upwards);
  musicPanel.style.maxHeight = `${Math.max(38, Math.floor(upwards ? above : below))}px`;
  musicPanel.scrollTop = 0;
}
musicToggle.addEventListener('keydown', event => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  closeSettings(); musicPanel.hidden = false; musicToggle.setAttribute('aria-expanded', 'true');
  updateMusicToggleLabel(); positionMusicPanel();
  musicPanel.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
});
$('#music-recordings').addEventListener('keydown', event => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const choices = Array.from(musicPanel.querySelectorAll<HTMLButtonElement>('[data-recording]'));
  const current = choices.indexOf(document.activeElement as HTMLButtonElement);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
  choices[next]?.focus();
});
window.addEventListener('resize', positionMusicPanel);
window.addEventListener('scroll', positionMusicPanel, { passive: true });

musicToggle.addEventListener('click', () => {
  closeSettings();
  musicPanel.hidden = !musicPanel.hidden;
  musicToggle.setAttribute('aria-expanded', String(!musicPanel.hidden));
  updateMusicToggleLabel(); positionMusicPanel();
});
document.addEventListener('click', event => {
  if (event.target instanceof Element && !event.target.closest('.music-picker')) closeMusic();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !musicPanel.hidden) { closeMusic(); musicToggle.focus(); }
});
const settings = $('#settings-panel');
const settingsToggle = $('#settings-toggle');
function closeSettings() { settings.hidden = true; settingsToggle.setAttribute('aria-expanded', 'false'); }
settingsToggle.addEventListener('click', () => {
  closeMusic();
  settings.hidden = !settings.hidden;
  settingsToggle.setAttribute('aria-expanded', String(!settings.hidden));
});
document.addEventListener('click', event => {
  if (event.target instanceof Element && !event.target.closest('.view-settings')) closeSettings();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !settings.hidden) { closeSettings(); settingsToggle.focus(); }
});
$('#show-steps').addEventListener('change', event => {
  $('#dancers').classList.toggle('hide-support', !(event.target as HTMLInputElement).checked);
  render();
});
trailSlider.addEventListener('input', () => {
  trails.length = trailLength(Number(trailSlider.value) / Number(trailSlider.max));
  const phrases = trails.length < 1 ? trails.length.toFixed(2) : trails.length.toFixed(1);
  $('#trail-value').textContent = trails.length ? `${phrases} ${trails.length === 1 ? 'phrase' : 'phrases'}` : 'Off';
  trailSlider.setAttribute('aria-valuetext', $('#trail-value').textContent);
  render();
});
$('#show-structure').addEventListener('change', event => {
  document.body.classList.toggle('hide-structure', !(event.target as HTMLInputElement).checked);
});

scrub.addEventListener('input', () => seekDance(Number(scrub.value)));

async function changeRecording(id: string) {
  if (id === selectedRecordingId) return;
  selectedRecordingId = id;
  loadingRecording = true; youtube.pause(); playing = false;
  previousTime = undefined; rearrangement = undefined;
  musicEnabled = id !== '';
  const selected = recordingsByDance[dance.id]?.find(track => track.videoId === selectedRecordingId);
  if (selected) recording = selected;
  musicError = ''; musicEnded = false; awaitingMusicRestart = false; musicClock.set(recording.beats[0]!); progress = 0; cycle = 0; for (const set of chaos) set.reset();
  updateMusicStatus(); showTempo(); render();
  if (selected) await youtube.load(recording.videoId, recording.beats[0]!);
  loadingRecording = false; updateMusicStatus(); showTempo(); render();
}
function showTempo(): void {
  const bpm = withMusic() ? Math.round((recording.variableTempo ? tempoAtTime(youtube.time, recording.beats) : recording.bpm) * youtube.rate) : tempos.get(dance.id) ?? defaultBpm(dance);
  $('#tempo-value').textContent = String(bpm);
  $('#settings-tempo-value').textContent = String(bpm);
  $('#tempo-value').title = withMusic() ? (recording.variableTempo ? 'Measured from the recording.' : 'Tempo of the recording.') : dance.tempoNote ?? 'Practice tempo.';
  tempoSlider.setAttribute('aria-valuetext', `${bpm} BPM`);
}
tempoSlider.addEventListener('input', () => {
  tempos.set(dance.id, bpmAtPosition(Number(tempoSlider.value)));
  showTempo();
});
// Paused dancers glance toward the mouse while it is over the page. A touch
// has no resting position to look at, and reduced motion means none of this.
const gaze = new PointerGaze();
const stillness = window.matchMedia('(prefers-reduced-motion: reduce)');
let pointer: { x: number; y: number } | undefined;
let gazeTime: number | undefined;
window.addEventListener('pointermove', event => { pointer = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : undefined; });
document.documentElement.addEventListener('pointerleave', () => { pointer = undefined; });
window.addEventListener('blur', () => { pointer = undefined; });
/** Returns whether heads are still turning, so a paused floor is redrawn. */
function followPointer(time: number): boolean {
  const elapsed = gazeTime === undefined ? 0 : time - gazeTime;
  gazeTime = time;
  const matrix = pointer && !playing && !rearrangement && !stillness.matches ? $<SVGSVGElement>('#dance-floor').getScreenCTM()?.inverse() : undefined;
  const target = matrix && pointer ? new DOMPoint(pointer.x, pointer.y).matrixTransform(matrix) : undefined;
  return gaze.advance(displayed?.dancers ?? [], target, elapsed);
}
function animate(time: number) {
  const glancing = followPointer(time);
  // People walk in and out in their own time: with music, without it, or paused.
  const entering = !rearrangement && !!live?.moving;
  if (entering && previousTime !== undefined) live!.advance(Math.min(time - previousTime, 100));
  if (withMusic() && !rearrangement) {
    playing = youtube.playing && youtube.state === 1;
    if (youtube.ready) {
      const elapsed = previousTime === undefined ? 0 : (time-previousTime)/1000;
      if (!playing && !youtube.held && youtube.state === 2) musicClock.settle(Math.max(youtube.time, recording.beats[0]!), elapsed);
      followMusic(playing ? elapsed*youtube.rate : 0);
      if (playing && !awaitingMusicRestart && youtube.time >= recording.beats.at(-1)!) {
        youtube.pause(); playing = false; musicEnded = true;
      }
    }
    render(); showTempo(); updateMusicStatus();
    previousTime = time;
    requestAnimationFrame(animate);
    return;
  }
  if (!playing) {
    if (entering) render();
    else if (glancing && displayed) renderFloor(displayed, dance.id, !rearrangement, trails.discs(), id => gaze.look(id));
    previousTime = time;
    requestAnimationFrame(animate);
    return;
  }
  const elapsed=previousTime===undefined?0:Math.min(time-previousTime,100)*(tempos.get(dance.id) ?? defaultBpm(dance))/defaultBpm(dance);
  if(rearrangement) {
    rearrangement.advance(elapsed);
    if(rearrangement.done)rearrangement=undefined;
    render();
    previousTime=time;
    requestAnimationFrame(animate);
    return;
  }
  if (previousTime !== undefined && playing) {
    progress += elapsed / dance.millisecondsPerPhrase;
    if (progress >= dance.duration) { progress %= dance.duration; cycle += 1; }
    render();
  }
  else if(entering)render();
  previousTime = time;
  requestAnimationFrame(animate);
}
/** `record` adds a history entry; Back and Forward restore one instead. */
function selectDance(id: string, record = true): void {
  if (id === dance.id) return;
  youtube.pause();
  const from=displayed ?? danceFrame();
  const chainOrder=dance.formation==='chain'?danceFrame().dancers.map(d=>d.id):undefined;
  dance = versionOf(dances.find(d => d.id === id) ?? itemAt(dances, 0));
  progress = 0; cycle = 0;
  const people = live?.count;
  live = groups.get(dance.id);
  // A chain that goes on to another chain dance keeps its people.
  if (live instanceof GroupLive) live.restart(chainOrder && dance.formation === 'chain' ? people : undefined);
  else live?.restart();
  for (const set of chaos) set.reset();
  const target=chainOrder && dance.formation==='chain'
    ? identities.rearrangeChain(from,rawDanceFrame(),chainOrder)
    : identities.rearrange(from,rawDanceFrame());
  rearrangement=new FormationChange(from,target);
  playing=true;
  if (record) history.pushState(null, '', danceAddress());
  setup(); render();
  danceOpened(dance.id, record ? 'list' : 'history');
}
function changePairs(action:'add'|'remove'): void {
  if(!live)return;
  // While people still walk over from another dance, the change follows on arrival.
  measureStage();
  if(!live.change(action,cycle,progress))return;
  history.replaceState(null, '', danceAddress());
  render();
}
/** The address of what is on screen: the dance's own page, plus
 * the number of people only when it differs from the default. */
function danceAddress(): string {
  const url = new URL(dancePath(base, dance.id), location.origin);
  if (live && live.count !== usualCount(dance)) url.searchParams.set(`${unitOf(dance)}s`, String(live.count));
  addOptions(url, dance, chosen.get(dance.id)!);
  return url.href;
}
window.addEventListener('popstate', () => selectDance(danceAtLocation() ?? frontPageDance, false));
// Links from before dances had their own pages: show the current address.
if (new URLSearchParams(location.search).has('dance')) history.replaceState(null, '', danceAddress());
$('#add-pair').addEventListener('click',()=>changePairs('add'));
$('#remove-pair').addEventListener('click',()=>changePairs('remove'));
setup();
render();
initAnalytics(() => ({ dance: dance.id, category: dance.category, with_music: withMusic(), recording: withMusic() ? `${recording.title} (${recording.artist})` : undefined }));
danceOpened(dance.id, 'landing');
requestAnimationFrame(animate);
