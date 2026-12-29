import { $ } from './dom.ts';
import { handPaths, freeArmPaths } from './hand-paths.ts';
import { itemAt } from '../utils/indexed.ts';
import type { Dancer, Position } from '../model.ts';
import type { LiveFrame } from '../model.ts';
import type { TrailDisc } from '../engine/trails.ts';

const arms: SVGPathElement[] = [];
interface DancerElement {
  group: SVGGElement;
  shadow?: SVGEllipseElement;
  body: SVGGElement;
  feet: SVGGElement;
  lean: SVGGElement;
  eyes: SVGGElement;
  pupils: SVGCircleElement[];
  left: SVGCircleElement;
  right: SVGCircleElement;
}
const dancers = new Map<string, DancerElement>();
function syncDancers(poses: Dancer[]): void {
  const ids = new Set(poses.map(d=>d.id));
  for(const [id,element] of dancers)if(!ids.has(id)){element.group.remove();dancers.delete(id);}
  for(const d of poses)if(!dancers.has(d.id)){
    const group=document.createElementNS('http://www.w3.org/2000/svg','g');
    group.setAttribute('class','dancer');group.dataset.identity=d.id;
    group.innerHTML=`<g class="body"><g class="support"><circle class="left" cx="-5" cy="13.5" r="2.2"/><circle class="right" cx="5" cy="13.5" r="2.2"/></g><g class="lean"><circle class="silhouette" r="14"/><g class="eyes"><circle cx="-4" cy="-9" r="2.5"/><circle cx="4" cy="-9" r="2.5"/><circle class="pupil" cx="-4" cy="-9.8" r="1.2"/><circle class="pupil" cx="4" cy="-9.8" r="1.2"/></g></g></g><text text-anchor="middle" dy="4">${d.id}</text>`;
    $('#dancers').append(group);
    const body=group.querySelector<SVGGElement>('.body'),feet=group.querySelector<SVGGElement>('.support'),lean=group.querySelector<SVGGElement>('.lean'),left=group.querySelector<SVGCircleElement>('.left'),right=group.querySelector<SVGCircleElement>('.right');
    if(!body||!feet||!lean||!left||!right)throw new Error('Incomplete dancer');
    const eyes=group.querySelector<SVGGElement>('.eyes')!;
    dancers.set(d.id,{group,body,feet,lean,eyes,pupils:[...group.querySelectorAll<SVGCircleElement>('.pupil')],left,right});
  }
}
const trail: SVGCircleElement[] = [];
function renderTrails(discs: readonly TrailDisc[]): void {
  while (trail.length > discs.length) trail.pop()!.remove();
  while (trail.length < discs.length) {
    const disc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    $('#trails').append(disc); trail.push(disc);
  }
  discs.forEach((disc, i) => {
    const element = trail[i]!;
    element.setAttribute('class', disc.follower ? 'follower' : '');
    element.setAttribute('cx', disc.x.toFixed(1)); element.setAttribute('cy', disc.y.toFixed(1));
    element.setAttribute('r', disc.radius.toFixed(1)); element.setAttribute('fill-opacity', disc.opacity.toFixed(3));
  });
}
/** `look` gives how each dancer's eyes leave the choreography for the pointer
 * while the dance is paused: degrees of head turn, and the pupils' shift. */
export function renderFloor(state: LiveFrame, danceId: string, showContacts = true, trails: readonly TrailDisc[] = [], look: (id: string) => { turn: number; pupil: Position } = () => ({ turn: 0, pupil: { x: 0, y: 0 } })): void {
  renderTrails(trails);
  syncDancers(state.dancers);
  // Hiding step marks should leave deliberate gestures such as the Congo lean intact.
  const rock = showContacts && !$('#dancers').classList.contains('hide-support');
  state.dancers.forEach(d => {
    const element = dancers.get(d.id);
    if(!element)throw new Error('Missing dancer');
    element.group.classList.toggle('follower', d.role === 'follower' || d.front === 1);
    element.group.setAttribute('transform', `translate(${d.x} ${d.y})`);
    // Keep the floor coordinates and hand anchors fixed through a lift.
    // The projected shadow moves with the light, independent of body rotation.
    const height = d.elevation ?? 0;
    if (height && !element.shadow) {
      element.shadow = document.createElementNS('http://www.w3.org/2000/svg','ellipse');
      element.shadow.setAttribute('fill','#26312c');
      element.shadow.setAttribute('rx','14');
      element.shadow.setAttribute('ry','13');
      element.group.prepend(element.shadow);
    }
    if (element.shadow) {
      element.shadow.setAttribute('opacity', String(0.22*height));
      element.shadow.setAttribute('transform', `translate(${3*height} ${8*height})`);
    }
    const scale = 1-0.075*(d.sink??0)+0.11*height;
    element.body.setAttribute('transform', `rotate(${d.angle}) scale(${scale})`);
    const { turn, pupil: shift } = look(d.id);
    element.eyes.setAttribute('transform', `rotate(${(d.gazeAngle??0) + turn})`);
    for (const pupil of element.pupils) pupil.setAttribute('transform', `translate(${shift.x.toFixed(3)} ${shift.y.toFixed(3)})`);
    const weight = Math.max(-1, Math.min(1, d.weight ?? state.weight));
    // Rock around the lower body: a circle alone cannot show rotation about
    // its centre. Eyes follow the lean; facing, hands and travel stay intact.
    // Bal limousine has three quick steps a bar: more would jerk its glide.
    const amplitude = danceId === 'bal-limousine' ? 1 : danceId === 'drumul-dracului' ? 5 : danceId === 'schottische' ? 2 : 3;
    const lean = d.bodyLean ?? {x:0,y:0};
    const compression = Math.min(0.06, Math.hypot(lean.x,lean.y)*0.01);
    element.lean.setAttribute('transform', `translate(${lean.x} ${lean.y}) rotate(${rock ? weight * amplitude + (d.hipAngle??0)*0.18 : 0} 0 12) scale(1 ${1-compression})`);
    // Sample the choreography itself: stamps stay on the same foot without
    // transferring weight, and pause/seek/frame skips cannot invent a contact.
    element.feet.setAttribute('transform', `rotate(${d.hipAngle ?? 0})`);
    element.left.style.opacity = String(showContacts ? 0.5 * Math.max(0, Math.min(1, d.stampLeft ?? 0)) : 0);
    element.right.style.opacity = String(showContacts ? 0.5 * Math.max(0, Math.min(1, d.stampRight ?? 0)) : 0);
  });
  const free = state.dancers.flatMap(dancer => freeArmPaths(dancer).map(d => ({ dancer, d })));
  const armCount = state.hands.length * 2 + free.length;
  while (arms.length > armCount) arms.pop()!.remove();
  while (arms.length < armCount) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    $('#hands').append(path); arms.push(path);
  }
  state.hands.forEach((hand, i) => {
    const from = itemAt(state.dancers, hand.dancers[0]);
    const to = itemAt(state.dancers, hand.dancers[1]);
    const paths = handPaths(from, to, hand);
    for (const [side, dancer] of [from, to].entries()) {
      const path = arms[i * 2 + side]!;
      path.setAttribute('class', `arm ${dancer.role === 'follower' || dancer.front === 1 ? 'follower' : ''}`);
      path.setAttribute('d', paths[side]!);
    }
  });
  free.forEach(({ dancer, d }, i) => {
    const path = arms[state.hands.length * 2 + i]!;
    path.setAttribute('class', `arm ${dancer.role === 'follower' || dancer.front === 1 ? 'follower' : ''}`);
    path.setAttribute('d', d);
  });
}
