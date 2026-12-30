import test from 'node:test';
import assert from 'node:assert/strict';
import { phraseBeats, phraseSpans, phraseRepeats } from '../src/engine/phrase-structure.ts';
import type { Phrase } from '../src/engine/phrase-structure.ts';
import { dances } from '../src/dances/catalog.ts';
import { timelineTicks, musicalBeatsPerPhrase } from '../src/engine/timeline.ts';

const expected = {
  'congo-de-captieux': {beats:64, starts:[0,16,32,48]},
  bourree: {beats:64, starts:[0,8,16,24,32,40,48,56]},
  chapelloise: {beats:32, starts:[0,8,16,24]},
  cercle: {beats:64, starts:[0,8,16,24,32]},
  'branle-de-noirmoutier': {beats:32, starts:[0,8,16,24]},
  waltz: {beats:6, starts:[0,3]},
  schottische: {beats:8, starts:[0,2,4]},
  mazurka: {beats:12, starts:[0,6]},
  'hanter-dro': {beats:12, starts:[0,3,6,9]},
  'an-dro': {beats:16, starts:[0,4,8,12]},
  'gavotte-de-grenoble': {beats:32, starts:[0,8,16,24]},
  'tzadik-katamar': {beats:48, starts:[0,8,16,32]},
  'drumul-dracului': {beats:64, starts:[0,16,32,48]},
  repasseado: {beats:64, starts:[0,32]},
  madison: {beats:16, starts:[0,4,8,12]},
  'bal-limousine': {beats:64, starts:[0,32]},
};
for (const dance of dances) test(`${dance.title}: audited duration and phrase boundaries`,()=>{
  assert.ok(dance.structure, 'Every catalog entry must have a structure');
  assert.ok(dance.origin);
  const score = dance.structure.phrase;
  const reference = expected[dance.id as keyof typeof expected];
  assert.ok(reference);
  assert.equal(phraseBeats(score), reference.beats);
  assert.equal(phraseBeats(score), dance.duration * musicalBeatsPerPhrase(dance));
  const spans = phraseSpans(score);
  assert.deepEqual(spans.filter(span=>span.depth===1).map(span=>span.start),reference.starts);
  for (const depth of [1,2]) {
    let end=0;
    for (const span of spans.filter(span=>span.depth===depth)) {
      assert.equal(span.start,end, 'No gaps or overlaps in either displayed row');
      assert.ok(span.beats>0);
      assert.ok(!/[+×]/.test(span.name),'Titles name phrases, not expressions');
      end+=span.beats;
    }
    assert.equal(end,reference.beats);
  }
  for (const repeat of phraseRepeats(score)) {
    assert.ok(Number.isInteger(repeat.times) && repeat.times>1);
    assert.ok(repeat.start>=0 && repeat.start+repeat.beats<=reference.beats);
  }
});

test('nested repetition retains inner groups without overlapping the outer display tier',()=>{
  const dance=dances.find(d=>d.id==='drumul-dracului')!;
  const repeats=phraseRepeats(dance.structure!.phrase);
  assert.deepEqual(repeats.filter(r=>r.depth===1).map(r=>[r.start,r.beats,r.times]),[[0,32,2],[32,32,2]]);
  const rocks=phraseSpans(dance.structure!.phrase).filter(s=>s.depth===3&&s.name==='Cross');
  assert.deepEqual(rocks.map(s=>s.start),[32,36,40,48,52,56]);
});

test('mirrored starting feet are not marked as identical repeated phrases',()=>{
  for (const id of ['waltz','mazurka']) {
    const dance=dances.find(d=>d.id===id)!;
    assert.deepEqual(phraseRepeats(dance.structure!.phrase),[]);
    assert.deepEqual(phraseSpans(dance.structure!.phrase).filter(s=>s.depth===1).map(s=>s.name),['Left lead','Right lead']);
  }
});

test('Bourrée ruler distinguishes musical beats, steps, and half-beat contacts',()=>{
  const dance=dances.find(d=>d.id==='bourree')!;
  const ticks=timelineTicks(dance);
  assert.equal(ticks.filter(t=>Number.isInteger(t.beat)).length,63);
  assert.equal(ticks.find(t=>t.beat===1)!.time,0.125);
  assert.equal(ticks.find(t=>t.beat===0.5)!.time,0.0625);
  assert.equal(ticks.find(t=>t.beat===32)!.kind,'section');
});

test('every contact tick maps to its original animation time',()=>{
  for (const dance of dances) {
    const beats=musicalBeatsPerPhrase(dance);
    for (const tick of timelineTicks(dance)) {
      assert.equal(tick.time*beats,tick.beat);
      assert.ok(tick.time>0 && tick.time<dance.duration);
    }
  }
});

function leaves(phrase: Phrase): {name:string;beats:number}[] {
  if (phrase.kind==='action') return [phrase];
  if (phrase.kind==='repeat') return Array.from({length:phrase.times},()=>leaves(phrase.phrase)).flat();
  return phrase.parts.flatMap(leaves);
}
test('Mazurka preserves two-beat lowering, third-beat transfer, and three walking supports',()=>{
  const dance=dances.find(d=>d.id==='mazurka')!;
  assert.deepEqual(leaves(dance.structure!.phrase).map(a=>[a.name,a.beats]),[
    ['Lower',2],['Transfer',1],['Left',1],['Right',1],['Left',1],
    ['Lower',2],['Transfer',1],['Right',1],['Left',1],['Right',1],
  ]);
});

const movements = (id: string) => phraseSpans(dances.find(d=>d.id===id)!.structure!.phrase)
  .filter(span=>span.depth===2);

test('footwork preserves complete movement blocks and mirrored Mazurka bars', () => {
  const shape = (id: string, depth: number) => phraseSpans(dances.find(d => d.id === id)!.structure!.phrase)
    .filter(s => s.depth === depth).map(s => [s.name, s.beats]);
  assert.deepEqual(shape('schottische', 1), [['Travel left', 2], ['Travel right', 2], ['Turn', 4]]);
  assert.deepEqual(shape('mazurka', 1), [['Left lead', 6], ['Right lead', 6]]);
  const bars = [['Weight shift', 3], ['Small steps', 3]];
  assert.deepEqual(shape('mazurka', 2), [...bars, ...bars]);
  for (const id of ['hanter-dro', 'an-dro']) {
    const end = id === 'hanter-dro' ? ['Close', 1] : ['In place', 2];
    assert.deepEqual(shape(id, 1), Array(4).fill(['Basic step', id === 'hanter-dro' ? 3 : 4]));
    assert.deepEqual(shape(id, 2), Array(4).fill([['Travel left', 2], end]).flat());
  }
});

for (const id of ['schottische', 'mazurka', 'hanter-dro', 'an-dro', 'gavotte-de-grenoble']) {
  test(`${id}: foot labels match every contact and the animated supporting foot`, () => {
    const dance = dances.find(d => d.id === id)!;
    const beats = musicalBeatsPerPhrase(dance);
    const supports = phraseSpans(dance.structure!.phrase).filter(s => s.foot);
    const contacts = Array.from({length: dance.duration}, (_, i) =>
      (dance.phraseContacts?.[i] ?? dance.contacts!).map(beat => i * beats + beat)).flat();
    assert.deepEqual(supports.map(s => s.start), contacts);
    for (const [i, span] of supports.entries()) {
      assert.equal(span.start + span.beats, contacts[i + 1] ?? beats * dance.duration);
      const frame = dance.frame((span.start + span.beats / 2) / beats, 0);
      assert.equal(Math.sign(frame.weight), span.foot === 'Left' ? -1 : 1);
    }
  });
}

test('Tzadik uses the same figure names in both timeline views', () => {
  const dance = dances.find(d => d.id === 'tzadik-katamar')!;
  const spans = phraseSpans(dance.structure!.phrase);
  assert.deepEqual(dance.sections.map(s => s.name), ['Walk', 'Rotation']);
  assert.deepEqual(spans.filter(s => s.depth === 1).map(s => s.name), ['Walk', 'Walk', 'Rotation', 'Rotation']);
  assert.deepEqual(movements(dance.id).map(s => s.name), [
    'Forward', 'Sway', 'Forward', 'Sway',
    'Grapevine', 'Turn', 'Rock R', 'Rock L', 'Sway',
    'Grapevine', 'Turn', 'Rock R', 'Rock L', 'Sway',
  ]);
});

test('Tzadik labels only the two turning beats as a turn',()=>{
  assert.deepEqual(movements('tzadik-katamar').filter(span=>span.name==='Turn').map(span=>[span.start,span.beats]),[[20,2],[36,2]]);
});

test('Tzadik groups forward and back under each four-count grapevine',()=>{
  const phrase=dances.find(d=>d.id==='tzadik-katamar')!.structure!.phrase;
  const spans=phraseSpans(phrase);
  assert.deepEqual(spans.filter(s=>s.depth===2&&s.name==='Grapevine').map(s=>[s.start,s.beats]),[[16,4],[32,4]]);
  assert.deepEqual(spans.filter(s=>s.depth===3 && (s.name==='Forward'||s.name==='Back')).map(s=>[s.name,s.depth,s.start,s.beats]),[
    ['Forward',3,16,2],['Back',3,18,2],['Forward',3,32,2],['Back',3,34,2],
  ]);
  for(const start of [16,32]) assert.deepEqual(
    spans.filter(s=>s.depth===4&&s.start>=start&&s.start<start+4).map(s=>[s.name,s.start,s.beats]),
    ['Right','Left','Right','Left'].map((name,i)=>[name,start+i,1]),
  );
});

test('Tzadik has complete hierarchy rows, including both steps under each turn',()=>{
  const spans=phraseSpans(dances.find(d=>d.id==='tzadik-katamar')!.structure!.phrase);
  for(const depth of [1,2,3]) {
    let end=0;
    for(const span of spans.filter(s=>s.depth===depth)) {
      assert.equal(span.start,end,`Gap or overlap at depth ${depth}`);
      end+=span.beats;
    }
    assert.equal(end,48);
  }
  for(const start of [20,36]) assert.deepEqual(
    spans.filter(s=>s.depth===3&&s.start>=start&&s.start<start+2).map(s=>[s.name,s.start,s.beats]),
    [['Right',start,1],['Left',start+1,1]],
  );
});

test('Chapelloise exposes walking turns and the quiet count after each exchange',()=>{
  assert.deepEqual(phraseSpans(dances.find(d=>d.id==='chapelloise')!.structure!.phrase).filter(span=>span.name==='Turn'||span.name==='Settle').map(span=>[span.name,span.start,span.beats]),[
    ['Turn',3,1],['Turn',11,1],['Settle',23,1],['Settle',31,1],
  ]);
});

test('Drumul stamps and holds retain their actual counts',()=>{
  const spans=phraseSpans(dances.find(d=>d.id==='drumul-dracului')!.structure!.phrase).filter(s=>s.depth===3);
  assert.deepEqual(spans.filter(s=>s.name==='Stamp').map(s=>s.start),[5,6,13,14,21,22,29,30,44,45,46,60,61,62]);
  assert.deepEqual(spans.filter(s=>s.name==='Hold').map(s=>s.start),[7,15,23,31,47,63]);
});


test('Chapelloise keeps the two routes and two changes distinct',()=>{
  const score=dances.find(d=>d.id==='chapelloise')!.structure!.phrase;
  assert.deepEqual(phraseSpans(score).filter(s=>s.depth===1).map(s=>s.name),['Outward','Return','Swap sides','Change partners']);
  assert.deepEqual(phraseRepeats(score),[]);
  const walk = [['Forward',3],['Turn',1],['Backward',4]];
  const spring = [['Together',2],['Apart',2]];
  assert.deepEqual(movements('chapelloise').map(s=>[s.name,s.beats]),[
    ...walk,...walk,...spring,['Cross',3],['Settle',1],...spring,['Pass',3],['Settle',1],
  ]);
});

test('Madison distinguishes free-leg actions from steps',()=>{
  assert.deepEqual(movements('madison').map(s=>[s.name,s.start]),[
    ['Three steps',0],['Swing',3],['Three steps',4],['Swing',7],['Three steps',8],['Lift',11],
    ['Step',12],['Tap',13],['Step',14],['Turn',15],
  ]);
});

test('Cercle repeats the entire in-out movement and opens on the final two beats',()=>{
  const score=dances.find(d=>d.id==='cercle')!.structure!.phrase;
  assert.deepEqual(phraseSpans(score).filter(s=>s.depth===1).map(s=>s.name),['Everyone','Everyone','Followers','Leaders','Partners']);
  assert.deepEqual(movements('cercle').slice(-4).map(s=>[s.name,s.start]),[
    ['Meet',28],['Swing',32],['Promenade',48],['Open',62],
  ]);
});

test('Repasseado alternates greetings and preserves the steps in place after every swap',()=>{
  const spans=phraseSpans(dances.find(d=>d.id==='repasseado')!.structure!.phrase);
  assert.deepEqual(movements('repasseado').map(s=>s.name),[
    'Opening','Greetings','Greetings','Greetings','Across','Back','Across','Back',
  ]);
  const actions=spans.filter(s=>s.depth===3);
  assert.deepEqual(actions.map(s=>s.start),Array.from({length:16},(_,i)=>4*i));
  assert.deepEqual(actions.map(s=>s.name),[
    'Claps','Partner','Other','Partner','Other','Partner','Other','Partner',
    'Swap','In place','Swap','In place','Swap','In place','Swap','In place',
  ]);
  assert.match(actions[8]!.detail,/Leaders/);
  assert.match(actions[10]!.detail,/Followers/);
});

test('Drumul groups the fifth step with travel while retaining every underlying action',()=>{
  const dance=dances.find(d=>d.id==='drumul-dracului')!;
  assert.equal(dance.category,'circle');
  assert.equal(dance.formation,undefined);
  const spans=phraseSpans(dance.structure!.phrase);
  assert.deepEqual(spans.filter(s=>s.depth===2).map(s=>[s.name,s.start,s.beats]),[
    ['Right',0,5],['Stamps',5,3],
    ['Left',8,5],['Stamps',13,3],
    ['Right',16,5],['Stamps',21,3],
    ['Left',24,5],['Stamps',29,3],
    ['Hip',32,4],['Hip',36,4],['Hip',40,4],['Heels',44,4],
    ['Hip',48,4],['Hip',52,4],['Hip',56,4],['Heels',60,4],
  ]);
  for(const depth of [1,2,3]) {
    let end=0;
    for(const span of spans.filter(s=>s.depth===depth)) {
      assert.ok(span.name.trim());assert.equal(span.start,end);end+=span.beats;
    }
    assert.equal(end,64);
  }
});

test('Tzadik keeps mirrored three-count rocks and their footwork in both crossings', () => {
  const rocks = movements('tzadik-katamar').filter(span => span.name.startsWith('Rock'));
  assert.deepEqual(rocks.map(({name, start, beats}) => [name, start, beats]), [
    ['Rock R', 22, 3], ['Rock L', 25, 3], ['Rock R', 38, 3], ['Rock L', 41, 3],
  ]);
  assert.match(rocks[0]!.detail, /left foot in front.*Recover onto your right foot/);
  assert.match(rocks[1]!.detail, /right foot in front.*Recover onto your left foot/);
});
