import test from 'node:test';
import assert from 'node:assert/strict';
import { dances } from '../src/dances/catalog.ts';
import { CircleLive } from '../src/engine/circle-live.ts';
import { GroupLive } from '../src/engine/group-live.ts';
import { withOptions } from '../src/engine/options.ts';
import { phraseBeats } from '../src/engine/phrase-structure.ts';
import type { Dance, LiveFrame } from '../src/model.ts';

/** Each way a dance can go that differs from the usual one in one part. */
const single = (dance: Dance) => (dance.options ?? []).flatMap(({ key, ways }) => ways.map(({ value }): [string, Dance] => [`${key}=${value}`, withOptions(dance, new Map([[key, value]]))]));
const near = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

for (const dance of dances.filter(({ options }) => options)) {
  test(`${dance.id}: every part keeps the length of the dance and names what it shows`, () => {
    assert.equal(new Set(dance.options!.map(({ key }) => key)).size, dance.options!.length);
    for (const option of dance.options!) {
      assert.ok(option.ways.length === 1 || option.usual, `${option.key} needs the name of the usual way`);
      for (const { value } of option.ways) assert.match(value, /^[a-z]+$/);
    }
    for (const [name, other] of single(dance)) {
      assert.equal(other.duration, dance.duration, name);
      assert.equal(other.phrases?.length, dance.phrases?.length, name);
      assert.equal(phraseBeats(other.structure!.phrase), phraseBeats(dance.structure!.phrase), name);
      assert.ok(other.sections.every((s, i) => s.start === (i ? other.sections[i - 1]!.start + other.sections[i - 1]!.duration : 0)), name);
    }
  });

  // The Bourrée keeps its own course of encounters; see its own tests.
  if (dance.id !== 'bourree') test(`${dance.id}: a part changes at any moment, and nobody jumps`, () => {
    for (const [name, other] of single(dance)) for (const [from, to] of [[dance, other], [other, dance]] as const)
      for (let moment = 0.1; moment < dance.duration; moment += dance.duration / 7) {
        const live = dance.group ? new GroupLive(dance.group, from.frame, undefined, from) : new CircleLive(dance.pairs ?? 5, from.frame, from.progression, from.cycleTurn, from);
        const at = (ms: number): LiveFrame => {
          const time = 2 * dance.duration + moment + ms / dance.millisecondsPerPhrase;
          return live.frame(time % dance.duration, Math.floor(time / dance.duration));
        };
        const still = new Map(at(0).dancers.map(d => [d.id, d]));
        if (live instanceof GroupLive) live.become(to.frame, 2, moment); else live.become(to, 2, moment);
        let before = still;
        for (let ms = 0; ms <= 2600; ms += 20) {
          const now = new Map(at(ms).dancers.map(d => [d.id, d]));
          assert.equal(now.size, before.size);
          for (const [id, d] of now) {
            const was = before.get(id)!;
            const moved = Math.hypot(d.x - was.x, d.y - was.y), turned = near(d.angle, was.angle);
            assert.ok(moved < (ms ? 11 : 0.01), `${name} at ${moment.toFixed(2)}, ${ms} ms: ${id} moved ${moved.toFixed(1)}`);
            assert.ok(turned < (ms ? 32 : 0.5), `${name} at ${moment.toFixed(2)}, ${ms} ms: ${id} turned ${turned.toFixed(1)}`);
          }
          before = now; live.advance(20);
        }
        // Once settled, it is the other version.
        const settled = at(2600), plain = to.frame((2 * dance.duration + moment + 2600 / dance.millisecondsPerPhrase) % dance.duration, 0);
        assert.equal(settled.section, plain.section, name);
      }
  });
}
