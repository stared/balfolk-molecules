// Product analytics (PostHog): which dances people open, how they play, seek
// and listen, and where they stop. It is off unless the build is given
// VITE_POSTHOG_KEY. Nothing is stored in the browser (no cookies), no person
// profiles are created, Do Not Track is honoured and sessions are not recorded.
import type { PostHog } from 'posthog-js';

type Properties = Record<string, string | number | boolean | undefined>;
/** What is on screen now; added to every event so each can be split by dance. */
export interface AnalyticsContext { dance: string; category: string; with_music: boolean; recording?: string | undefined }

const key: string | undefined = import.meta.env.VITE_POSTHOG_KEY || undefined;
const host: string = import.meta.env.VITE_POSTHOG_HOST || 'https://eu.i.posthog.com';
let client: PostHog | undefined;
let context: () => AnalyticsContext = () => ({ dance: '', category: '', with_music: false });
const waiting: [string, Properties, boolean][] = [];

const send = (posthog: PostHog, event: string, properties: Properties, leaving: boolean) =>
  posthog.capture(event, properties, leaving ? { transport: 'sendBeacon' } : undefined);
/** `leaving` sends the event in a way that survives the page being closed. */
export function track(event: string, properties: Properties = {}, leaving = false): void {
  const all = { ...context(), ...properties };
  if (import.meta.env.DEV) console.debug('[analytics]', event, all);
  if (!key) return;
  if (client) send(client, event, all, leaving);
  else waiting.push([event, all, leaving]);
}

// Time a dance was actually on screen: hidden tabs do not count.
let opened = { dance: '', visibleSince: 0, visible: 0 };
const now = () => performance.now();
function closeOpened(leaving: boolean): void {
  if (!opened.dance) return;
  const seconds = Math.round((opened.visible + (document.hidden ? 0 : now() - opened.visibleSince)) / 1000);
  track('dance_left', { dance: opened.dance, seconds_on_dance: seconds }, leaving);
  opened = { dance: '', visibleSince: 0, visible: 0 };
}
/** `via` is how the visitor got to this dance: the page they landed on, the
 * dance list, or the browser's Back and Forward. */
export function danceOpened(dance: string, via: 'landing' | 'list' | 'history'): void {
  closeOpened(false);
  opened = { dance, visibleSince: now(), visible: 0 };
  track('dance_opened', { via });
}

export function initAnalytics(current: () => AnalyticsContext): void {
  context = current;
  if (key) void import('posthog-js').then(({ default: posthog }) => {
    posthog.init(key, {
      api_host: host,
      persistence: 'memory',
      person_profiles: 'identified_only',
      respect_dnt: true,
      disable_session_recording: true,
      // Each dance has its own address; count moving between them as pageviews.
      capture_pageview: 'history_change',
      capture_pageleave: true,
      autocapture: true,
    });
    client = posthog;
    for (const [event, properties, leaving] of waiting.splice(0)) send(posthog, event, properties, leaving);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) opened.visible += now() - opened.visibleSince;
    else opened.visibleSince = now();
  });
  window.addEventListener('pagehide', () => closeOpened(true));

  // The controls are observed here, from the page, so the player's own code
  // stays free of tracking calls. Capturing listeners read each control's
  // state before the player reacts to the same event.
  const closest = (event: Event, selector: string) => event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
  document.addEventListener('click', event => {
    const play = closest(event, '#play');
    if (play) return track('playback', { action: play.dataset.action === 'pause' ? 'pause' : 'play' });
    if (closest(event, '#reset')) return track('playback', { action: 'restart' });
    const section = closest(event, '#sections [data-section]');
    if (section) return track('timeline_seek', { via: 'section', target: section.textContent ?? '' });
    const phrase = closest(event, '#phrase-score button');
    if (phrase) return track('timeline_seek', { via: 'structure', level: phrase.className.replace('phrase-', ''), target: phrase.textContent ?? '' });
    if (closest(event, '#music-toggle')) return track('music_menu_toggled');
    const recording = closest(event, '#music-recordings [data-recording]');
    if (recording) return track('recording_selected', { selected: recording.dataset.recording ? recording.getAttribute('aria-label') ?? '' : 'No music' });
    if (closest(event, '#settings-toggle')) return track('settings_toggled');
    if (closest(event, '#sidebar-toggle')) return track('dance_list_toggled', { expanding: document.body.classList.contains('sidebar-collapsed') });
    const pairs = closest(event, '#add-pair, #remove-pair');
    if (pairs) return track('pairs_changed', { action: pairs.id === 'add-pair' ? 'add' : 'remove' });
    const link = closest(event, 'a[href^="http"]');
    if (link) return track('external_link', { href: link.getAttribute('href') ?? '' });
  }, true);
  // Sliders report once, when released, not on every step of a drag.
  document.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.id === 'scrub') track('timeline_seek', { via: 'scrub', position: Math.round(Number(input.value) / Number(input.max) * 100) / 100 });
    else if (input.id === 'tempo') track('tempo_changed', { bpm: Number(document.querySelector('#tempo-value')?.textContent) });
    else if (input.id === 'trail-length') track('trails_changed', { position: Number(input.value) / Number(input.max) });
    else if (input.id === 'chaos') track('chaos_changed', { percent: Number(input.value) });
    else if (input.type === 'checkbox') track('setting_changed', { setting: input.id, on: input.checked });
  });
}
