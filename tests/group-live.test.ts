import test from 'node:test';
import assert from 'node:assert/strict';
import { dances } from '../src/dances/catalog.ts';
import { GroupLive } from '../src/engine/group-live.ts';
import type { LiveFrame } from '../src/model.ts';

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
      const view = state.view ?? 1;
      for (const d of state.dancers) assert.ok(d.x - 14 >= left * view && d.x + 14 <= (left + width) * view
        && d.y - 14 >= top * view && d.y + 14 <= (top + height) * view, `${where}: ${d.id} out of view`);
      for (const hand of state.hands) for (const i of hand.dancers) assert.ok(state.dancers[i], where);
    }
  });

  test(`${dance.title}: people join and leave without a jump, one after another`, () => {
    const live = new GroupLive(dance.group!, dance.frame), cycle = 7;
    const phrase = dance.millisecondsPerPhrase;
    let time = 0.4, before = live.frame(time, cycle);
    const actions = ['add', 'add', 'remove', 'remove', 'remove', 'add'] as const;
    let widest = 0;
    for (let tick = 0; tick < 900; tick++) {
      if (tick % 50 === 0 && actions[tick / 50]) {
        const action = actions[tick / 50]!, allowed = action === 'add' ? live.canAdd : live.canRemove;
        assert.equal(live.change(action, cycle, time), allowed);
        const after = new Map(live.frame(time, cycle).dancers.map(d => [d.id, d]));
        for (const d of before.dancers) assert.ok(Math.hypot(after.get(d.id)!.x - d.x, after.get(d.id)!.y - d.y) < 1e-6);
      }
      live.advance(20); time += 20 / phrase;
      const now = live.frame(time, cycle), old = new Map(before.dancers.map(d => [d.id, d]));
      for (const d of now.dancers) {
        const was = old.get(d.id);
        if (was) widest = Math.max(widest, Math.hypot(d.x - was.x, d.y - was.y) / 0.02 / 60);
      }
      before = now;
    }
    // Six changes within a second of each other, on top of the dance itself.
    assert.ok(widest < 5, `Someone moves at ${widest} m/s`);
    assert.equal(live.moving, false);
    assert.equal(before.dancers.length, dance.frame(0, 0, live.count).dancers.length);
  });
}
