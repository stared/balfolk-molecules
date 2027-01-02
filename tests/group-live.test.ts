import test from 'node:test';
import assert from 'node:assert/strict';
import { dances } from '../src/dances/catalog.ts';
import { CircleLive } from '../src/engine/circle-live.ts';
import { stage } from '../src/engine/regrouping.ts';
import { GroupLive } from '../src/engine/group-live.ts';
import type { Dancer, LiveFrame } from '../src/model.ts';

const grouped = dances.filter(d => d.group);
const sizes = (d: typeof grouped[number]) => {
  const { min, max, step = 1 } = d.group!;
  return Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step);
};
const nearest = ({ dancers }: LiveFrame) => {
  let gap = Infinity;
  dancers.forEach((a, i) => { for (const b of dancers.slice(i + 1)) gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y)); });
  return gap;
};

test('every dance can change size', () => {
  assert.deepEqual(dances.filter(d => !d.group && !d.roles).map(d => d.id), []);
});

test('each set dances the same dance on its own floor', () => {
  for (const dance of grouped.filter(d => d.group!.unit === 'set')) {
    const one = dance.frame(5.3, 1), six = dance.frame(5.3, 1, 6), size = one.dancers.length;
    for (const [set, centre] of six.centres!.entries()) one.dancers.forEach((d, i) => {
      const copy = six.dancers[set * size + i]!;
      assert.ok(Math.hypot(copy.x - centre.x - d.x, copy.y - centre.y - d.y) < 1e-9);
      assert.equal(copy.angle, d.angle);
    });
    assert.equal(six.hands.length, one.hands.length * 6);
  }
});

for (const dance of grouped) {
  test(`${dance.title}: right number, nobody touching, everyone in view, at every size`, () => {
    const people = dance.frame(0, 0).dancers.length / dance.group!.usual;
    const [left, top, width, height] = (dance.viewBox ?? '-210 -200 420 400').split(' ').map(Number) as [number, number, number, number];
    for (const count of sizes(dance)) for (let time = 0; time < dance.duration * 2; time += 0.13) {
      const state = dance.frame(time % dance.duration, Math.floor(time / dance.duration), count);
      const where = `${count} at ${time.toFixed(2)}`;
      assert.equal(state.dancers.length, count * people, where);
      assert.equal(new Set(state.dancers.map(d => d.id)).size, count * people, where);
      // Partners in a set come as close as the figure asks, but sets keep apart.
      const closest = dance.group!.unit === 'set' ? Math.min(30, nearest(dance.frame(time % dance.duration, Math.floor(time / dance.duration)))) : 30;
      if (state.dancers.length > 1) assert.ok(nearest(state) > closest - 1e-9, `${where}: ${nearest(state)}`);
      const view = state.view ?? 1, middle = state.middle ?? { x: 0, y: 0 };
      for (const d of state.dancers) assert.ok(d.x - middle.x - 14 >= left * view && d.x - middle.x + 14 <= (left + width) * view
        && d.y - middle.y - 14 >= top * view && d.y - middle.y + 14 <= (top + height) * view, `${where}: ${d.id} out of view`);
      for (const hand of state.hands) for (const i of hand.dancers) assert.ok(state.dancers[i], where);
    }
  });
}

const facing = (from: number, to: number) => Math.abs(((to - from) % 360 + 540) % 360 - 180);
const plans = {
  'many join': Array<'add' | 'remove'>(20).fill('add'),
  'many leave': Array<'add' | 'remove'>(20).fill('remove'),
  'people change their minds': ['add', 'add', 'add', 'remove', 'remove', 'add', 'remove', 'remove', 'remove', 'add', 'add'] as ('add' | 'remove')[],
};
for (const dance of dances) test(`${dance.title}: quick clicks take effect together, without a glitch`, () => {
  for (const [name, plan] of Object.entries(plans)) for (const start of [0.1, 0.45, 0.7]) {
    const live = dance.group ? new GroupLive(dance.group, dance.frame, undefined, dance) : new CircleLive(dance.pairs ?? 5, dance.frame, dance.progression, dance.cycleTurn, dance);
    if (name === 'many leave') { while (live.change('add', 0, 0)); live.advance(5000); }
    const tick = 1000 / 60, clicks = [...plan];
    let time = start * dance.duration, cycle = 2, before = live.frame(time, cycle), sinceClick = 0;
    const late = new Map<string, string>();
    for (let frame = 0; frame < 320; frame++) {
      if (frame % 7 === 0 && clicks.length && live.change(clicks.shift()!, cycle, time)) sinceClick = 0;
      live.advance(tick); sinceClick += tick; time += tick / dance.millisecondsPerPhrase;
      if (time >= dance.duration) { time -= dance.duration; cycle++; }
      const now = live.frame(time, cycle), old = new Map(before.dancers.map(d => [d.id, d])), where = `${name} from ${start}, frame ${frame}`;
      const inView = (d: Dancer, state: LiveFrame) => Math.abs(d.x - (state.middle?.x ?? 0)) < stage.x * (state.view ?? 1) + 14 && Math.abs(d.y - (state.middle?.y ?? 0)) < stage.y * (state.view ?? 1) + 14;
      for (const d of now.dancers) {
        const was = old.get(d.id);
        assert.ok(was || !inView(d, now), `${where}: ${d.id} pops up`);
        if (!was || !inView(d, now)) continue;
        assert.ok(Math.hypot(d.x - was.x, d.y - was.y) / (now.view ?? 1) < 14, `${where}: ${d.id} jumps`);
        assert.ok(facing(was.angle, d.angle) < 25, `${where}: ${d.id} snaps round`);
      }
      const present = new Set(now.dancers.map(d => d.id));
      for (const d of before.dancers) assert.ok(present.has(d.id) || !inView(d, before), `${where}: ${d.id} vanishes`);
      const holds = (state: LiveFrame) => new Map(state.hands.map(hand => {
        const pair = hand.dancers.map(i => state.dancers[i]!);
        return [pair.map(d => d.id).sort().join(), hand.reach];
      }));
      const held = holds(before), holding = holds(now);
      for (const key of new Set([...held.keys(), ...holding.keys()])) assert.ok(Math.abs((held.get(key) ?? 0) - (holding.get(key) ?? 0)) < 0.2, `${where}: arms of ${key} jump`);
      assert.ok(Math.abs((now.view ?? 1) - (before.view ?? 1)) < 0.04, `${where}: the view jumps`);
      // Two seconds after the last click, however many there were, only those who stay are in view.
      if (sinceClick > 2001) for (const d of now.dancers) if (inView(d, now)) late.set(d.id, where);
      before = now;
    }
    assert.ok(!live.moving, `${name} from ${start}: somebody never arrives`);
    const staying = new Set(before.dancers.map(d => d.id));
    // Pairs may all leave; otherwise somebody is there to be checked.
    assert.equal(late.size > 0, staying.size > 0, `${name} from ${start}: ${late.size} seen, ${staying.size} stay`);
    for (const [id, where] of late) assert.ok(staying.has(id), `${where}: ${id} is still leaving`);
  }
});

test('gavotte lines stay straight while lines come and go', () => {
  const gavotte = dances.find(d => d.id === 'gavotte-de-grenoble')!, live = new GroupLive(gavotte.group!, gavotte.frame);
  for (const action of ['add', 'add', 'add', 'remove', 'remove', 'remove', 'remove', 'remove', 'add'] as const) {
    live.change(action, 1, 1.4);
    for (let i = 0; i < 20; i++) {
      live.advance(25);
      const people = new Map(live.frame(1.4, 1).dancers.map(d => [d.id, d]));
      const [a, b, c, d] = ['A', 'B', 'C', 'D'].map(id => people.get(id)!) as [Dancer, Dancer, Dancer, Dancer];
      assert.ok(Math.abs(Math.hypot(a.x - d.x, a.y - d.y) - 108) < 0.5);
      for (const p of [b, c]) assert.ok(Math.abs((d.x - a.x) * (p.y - a.y) - (d.y - a.y) * (p.x - a.x)) / 108 < 0.5);
    }
  }
});

test('new sets walk in one by one from different sides, and their floor is drawn once they stand there', () => {
  for (const dance of grouped.filter(d => d.group!.unit === 'set')) {
    const live = new GroupLive(dance.group!, dance.frame, undefined, dance), size = dance.frame(0, 0).dancers.length;
    for (let i = 0; i < 3; i++) live.change('add', 0, 0);
    const start = live.frame(0, 0).dancers.slice(size);
    const sides = new Set(start.map(d => Math.round(Math.atan2(d.y, d.x) / (Math.PI / 4))));
    assert.ok(sides.size >= 3, `${dance.id}: everybody comes from the same side`);
    let last: Dancer[] = start;
    const arrivals = new Set<number>();
    for (let t = 0; t < 1980; t += 20) {
      live.advance(20);
      const state = live.frame(0, 0);
      assert.deepEqual(state.centres, [{ x: 0, y: 0 }], `${dance.id}: floor drawn too early`);
      state.dancers.slice(size).forEach((d, i) => { if (Math.hypot(d.x - last[i]!.x, d.y - last[i]!.y) > 0.05) arrivals.add(i * 1000 + Math.floor(t / 100)); });
      last = state.dancers.slice(size);
    }
    const lastMove = last.map((_, i) => Math.max(...[...arrivals].filter(n => Math.floor(n / 1000) === i).map(n => n % 1000)));
    assert.ok(new Set(lastMove).size >= 3, `${dance.id}: all arrive at the same moment`);
    live.advance(100);
    assert.equal(live.frame(0, 0).centres!.length, 4);
  }
});

test('those who already dance keep their places in sets, lines and Madison; only the view moves', () => {
  for (const dance of grouped.filter(d => !d.group!.round)) for (const action of ['add', 'remove'] as const) {
    const live = new GroupLive(dance.group!, dance.frame, undefined, dance), alone = new GroupLive(dance.group!, dance.frame);
    if (action === 'remove') for (const group of [live, alone]) { group.change('add', 0, 0); group.change('add', 0, 0); group.advance(5000); }
    const still = new Set(dance.frame(0, 0, live.count - (action === 'remove' ? 2 * (dance.group!.step ?? 1) : 0)).dancers.map(d => d.id));
    live.change(action, 0, 0.3); live.change(action, 0, 0.3);
    for (let i = 0; i < 110; i++) {
      live.advance(20);
      const time = 0.3 + i * 20 / dance.millisecondsPerPhrase, before = new Map(alone.frame(time, 0).dancers.map(d => [d.id, d]));
      for (const d of live.frame(time, 0).dancers) if (still.has(d.id)) assert.deepEqual({ ...d, slot: 0 }, { ...before.get(d.id)!, slot: 0 }, `${dance.id}, ${action}: ${d.id} is disturbed`);
    }
  }
});

test('newcomers walk in with their arms down, and lift them together once the whole set stands there', () => {
  const dance = dances.find(d => d.id === 'repasseado')!;
  for (const start of [0.1, 2.5, 6, 9, 13]) {
    const live = new GroupLive(dance.group!, dance.frame, undefined, dance), tick = 1000 / 60;
    let time = start, before: LiveFrame | undefined, lifted = -1;
    live.change('add', 1, time);
    for (let frame = 0; frame < 180; frame++) {
      live.advance(tick); time += tick / dance.millisecondsPerPhrase;
      const now = live.frame(time, 1), target = dance.frame(time, 1, 2), where = `from ${start}, frame ${frame}`;
      const late = now.dancers.slice(4), goals = target.dancers.slice(4);
      const low = late.every(d => Math.abs(d.arms!.right.x - 13) < 1e-6 && Math.abs(d.arms!.right.y) < 1e-6);
      const there = late.every((d, i) => Math.hypot(d.x - goals[i]!.x, d.y - goals[i]!.y) < 2);
      if (!there) assert.ok(low, `${where}: arms up before the set has gathered`);
      if (!low && lifted < 0) lifted = frame;
      if (before) for (const [i, d] of late.entries()) for (const side of ['left', 'right'] as const) {
        const was: { x: number; y: number } = before.dancers[i + 4]!.arms![side];
        assert.ok(Math.hypot(d.arms![side].x - was.x, d.arms![side].y - was.y) < 5, `${where}: an arm jumps`);
      }
      before = now;
    }
    assert.ok(lifted > 0 && lifted * tick < 2100, `from ${start}: lifted after ${lifted * tick} ms`);
    assert.deepEqual(before!.dancers.slice(4).map(d => d.arms), dance.frame(time, 1, 2).dancers.slice(4).map(d => d.arms));
  }
});
