import { inSets, setGroup } from '../engine/sets.ts';
import { bourreePhrase, cerclePhrase, chapelloisePhrase, danceStructures } from './structures.ts';
import { congoDance } from './congo.ts';
import { noirmoutierDance } from './noirmoutier.ts';
import { coupleDances } from './couples.ts';
import { tzadikFrame, drumulFrame, tzadikPhrases, drumulPhrases, circleGroup } from './folk-circles.ts';
import { frame, sections, duration } from './bourree.ts';
import { repasseadoDance } from './repasseado.ts';
import { madisonDance } from './madison.ts';
import { balLimousineDance } from './bal-limousine.ts';
import { gavotteDance } from './gavotte.ts';
import type { Dance } from '../model.ts';
import { onwardTurn, chapelloiseFrame, type PartnerChange } from './chapelloise.ts';
import { cercleFrame, chainTurn, type CercleWays } from './cercle.ts';
import { anDroFrame, hanterDroFrame, chainContacts, chainGroup } from './chains.ts';

const structureNote = 'Dance phrases in musical beats; not the structure of a particular recording.';
const bourree = (stay: boolean): Dance['frame'] => (time, cycle) => { const state = frame(time, cycle, stay); return { ...state, weight: state.rhythm.weight }; };

const catalog: Dance[] = [
  inSets({
    id: 'bourree', category: 'set', group: setGroup(410, 390), title: 'Bourrée for six', aliases: ['Bourrée à 6', 'Bourrée bancale', 'Rue Bancale'], origin: 'France', description: 'Six dancers, changing lines and crossing four sides.', duration,
    millisecondsPerPhrase: 5000, beatsPerPhrase: 8, sections,
    contacts: [0,0.25,0.5,1,1.25,1.5,2,2.25,2.5,3,3.25,3.5],
    phrases: ['Approach, change, retreat', 'Approach, change, retreat', 'Approach, change, retreat', 'Approach, change, retreat', 'Approach, meet, pass, turn', 'Approach, meet, pass, turn', 'Approach, meet, pass, turn', 'Approach, meet, pass, turn'],
    guides: '<path class="guide" d="M -120 -120 H 120 V 120 H -120 Z M 0 -120 V 120 M -120 0 H 120"/>',
    note: 'Each phrase has four bourrée steps.',
    sources: '<a href="https://www.folkabourk.fr/apprendre" target="_blank" rel="noreferrer">Choreography</a> · <a href="https://dansetrad.fr/fiches/fiches_pdf/Bourree_du_Berry.pdf" target="_blank" rel="noreferrer">Step reference</a>',
    frame: bourree(false),
    options: [{ key: 'places', label: 'Stay in your own line', ways: [{ value: 'keep', label: 'Stay' }] }],
    vary: () => ({ frame: bourree(true), structure: { phrase: bourreePhrase(true), note: structureNote } }),
  }),
  {
    // The Swedish attribution is contested: https://en.wikipedia.org/wiki/Chapelloise#History
    id: 'chapelloise', category: 'circle', title: 'Chapelloise', aliases: ['Aleman’s marsj', 'Gigue', 'Jig', 'Aapje', 'All American Promenade', 'Amerikansk promenad', 'Allemannsmarsj', 'Carolina Promenade', 'Humppa Mixer'], versions: ['Belgijka', '’t Smidje'],
    origin: 'France', description: 'Couples in a circle: walk, turn, exchange sides, then join the partner behind.', duration: 8,
    millisecondsPerPhrase: 2500, roles: true,
    phraseContacts: [[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,0.5,1,2,2.5,3],[0,1,2],[0,0.5,1,2,2.5,3],[0,1,2]],
    sections: [{ name: 'Walking', start: 0, duration: 4, detail: 'Four forward, turn, four backward; repeat back to the start.' }, { name: 'Exchanges', start: 4, duration: 4, detail: 'Together/apart, exchange sides; together/apart, change partner.' }],
    phrases: ['Forward + turn', 'Backward', 'Forward + turn', 'Backward', 'Together / apart', 'Exchange sides', 'Together / apart', 'Change partner'],
    guides: '<circle class="guide" r="108"/><circle class="guide" r="162"/>',
    note: '32 counts · Four counts per phrase · New partner each cycle.',
    sources: '<a href="https://www.dansetrad.fr/fiches/fiches_pdf/Chapelloise.pdf" target="_blank" rel="noreferrer">Steps: Olivier Pécheux</a> · Walking on counts; lateral polka on 1 &amp; 2, 3 &amp; 4; exchanges on three steps, then settle. Distance and the split of partner progression are schematic. Raised curve = underarm passage.',
    frame: chapelloiseFrame,
    options: [
      { key: 'partner', label: 'Follower goes', usual: 'Back', name: 'Belgijka', ways: [{ value: 'arm', label: 'On, under the arm' }, { value: 'run', label: 'On, arms low' }, { value: 'turn', label: 'On, turning' }] },
      { key: 'swap', label: 'Swap under a raised arm', ways: [{ value: 'arm', label: 'Raised arm' }] },
      { key: 'spring', label: 'Jump together and apart', ways: [{ value: 'jump', label: 'Jump' }] },
    ],
    vary: chosen => {
      const change = (chosen.get('partner') ?? 'back') as PartnerChange, ways = { change, arch: chosen.has('swap'), jump: chosen.has('spring') };
      const spring = [0, 2];
      return {
        frame: (time, cycle, pairs) => chapelloiseFrame(time, cycle, pairs, ways),
        structure: { phrase: chapelloisePhrase(ways), note: structureNote },
        ...ways.jump && { phraseContacts: [[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],spring,[0,1,2],spring,[0,1,2]] },
        ...change !== 'back' && { progression: -1, cycleTurn: onwardTurn, description: 'Couples in a circle: walk, turn, exchange sides, then the follower goes on to the partner in front.' },
      };
    },
  },
  {
    id: 'cercle', category: 'circle', title: 'Cercle circassien', aliases: ['Circassian Circle', 'Tovercirkel', 'Circolo circassiano', 'Circolo circasso'], versions: ['Cercle circassien en chaîne'], origin: 'Britain; collected in Northumberland, England', description: 'A circle advances and retreats, followers then leaders approach, new partners swing and promenade.', duration: 16,
    millisecondsPerPhrase: 2500, roles: true, progression: -1,
    sections: [
      {name:'Circle',start:0,duration:4,detail:'Four steps in, four out, twice.'},
      {name:'Invitations',start:4,duration:4,detail:'Followers in and out; leaders in, turn left, return to the partner on their left.'},
      {name:'Swing',start:8,duration:4,detail:'Sixteen counts rotating as couples, right foot supporting, left foot pushing.'},
      {name:'Promenade',start:12,duration:4,detail:'Sixteen walking counts anticlockwise; open into a circle on the last two.'},
    ],
    phrases: ['All in','All out','All in','All out','Followers in','Followers out','Leaders in + turn','Meet next partner','Swing','Swing','Swing','Swing','Promenade','Promenade','Promenade','Open the circle'],
    guides: '<circle class="guide" r="170"/>',
    note: '64 counts · Four counts per phrase · New partner each cycle.',
    sources: '<a href="https://dansetrad.fr/fiches/fiches_pdf/Cercle_circassien.pdf" target="_blank" rel="noreferrer">Steps: Olivier Pécheux</a> · Four-step walking variant. Swing with the neighbour on the left; promenade anticlockwise, follower outside. Travel distance and number of swing turns are schematic. <a href="https://www.accrofolk.net/danses-folks/cercle-circassien" target="_blank" rel="noreferrer">Swing hold: AccroFolk</a> · Right hand on the partner’s right shoulder, left hand at the waist, right sides together. Promenade hold from both sources: the leader’s right hand on the follower’s lower back, her left hand on his shoulder, outer arms free; the butterfly hold is omitted. The chain, the claps and the turn under the arm follow films; the order and hands of the chain were followed in six of them.',
    frame: cercleFrame,
    options: [
      { key: 'middle', label: 'Middle', usual: 'In and out', ways: [{ value: 'clap', label: 'In and out, claps' }, { value: 'chain', label: 'Chain' }] },
      { key: 'opening', label: 'Swing ends under the arm', ways: [{ value: 'arm', label: 'Under the arm' }] },
      { key: 'ending', label: 'Promenade ends under the arm', ways: [{ value: 'arm', label: 'Under the arm' }] },
    ],
    vary: chosen => {
      const middle = chosen.get('middle') as CercleWays['middle'], ways: CercleWays = { ...middle && { middle }, unwind: chosen.has('opening'), underarm: chosen.has('ending') };
      return {
        frame: (time, cycle, pairs) => cercleFrame(time, cycle, pairs, ways),
        structure: { phrase: cerclePhrase(ways), note: structureNote },
        ...middle === 'chain' && { progression: 1, cycleTurn: chainTurn,
          description: 'A circle advances and retreats, a chain leads to new partners, who swing and promenade.',
          sections: [
            {name:'Circle',start:0,duration:4,detail:'Four steps in, four out, twice.'},
            {name:'Chain',start:4,duration:4.5,detail:'Pass your partner, turn the next dancer, pass your partner, turn the dancer on the other side; touch right palms with your partner in passing and go on.'},
            {name:'Swing',start:8.5,duration:3.5,detail:'Fourteen counts rotating with the dancer you turned first, right foot supporting, left foot pushing.'},
            {name:'Promenade',start:12,duration:4,detail:'Sixteen walking counts anticlockwise; open into a circle on the last two.'},
          ],
          phrases: ['All in','All out','All in','All out','Pass · turn the next','Turn','Pass back · turn','Turn · palms','Go on · swing','Swing','Swing','Swing','Promenade','Promenade','Promenade','Open the circle'] },
      };
    },
  },
  noirmoutierDance,
  ...coupleDances,
  {
    id:'hanter-dro',category:'chain',group:chainGroup,formation:'chain',title:'Hanter-dro',origin:'Pays vannetais (Morbihan), Brittany, France',description:'An open chain moves to its left with a close, steady armhold and a three-beat repeating step.',duration:4,
    millisecondsPerPhrase:2000,countsPerPhrase:3,contacts:chainContacts('hanter-dro'),
    sections:[{name:'Basic step',start:0,duration:4,detail:'Repeat: left–right–left on 1 & 2; right closes slightly behind on 3.'}],
    phrases:Array.from({length:4},()=> '1 & 2: left–right–left travelling left · 3: right closes'),
    guides:'<circle class="guide" r="145"/>',
    note:'1 & 2 · 3 — L R L · R. Four repeats · Open chain.',
    sources:'<a href="https://dansetrad.fr/fiches/fiches_pdf/Hanter_dro.pdf" target="_blank" rel="noreferrer">Steps and hold: Olivier Pécheux</a> · Close spacing and steady links suggest the bent armhold. Body centres and support dots cannot show the right foot closing slightly behind, elbow overlap, or vertical suspension. The chain follows a circular track; a live leader may choose another path.',
    frame:hanterDroFrame,
  },
  {
    id:'an-dro',category:'chain',group:chainGroup,formation:'chain',title:'An dro',aliases:['En dro'],origin:'Pays vannetais (Morbihan), Brittany, France',description:'An open chain steps left, then on the spot, with hands rolling forward and back.',duration:4,
    millisecondsPerPhrase:2500,countsPerPhrase:4,contacts:chainContacts('an-dro'),
    sections:[{name:'Basic step',start:0,duration:4,detail:'Repeat: left–right–left on 1 & 2; right–left–right on 3 & 4.'}],
    phrases:Array.from({length:4},()=> '1 & 2: left–right–left travelling left · 3 & 4: right–left–right in place'),
    guides:'<circle class="guide" r="145"/>',
    note:'1 & 2 · 3 & 4 — L R L · R L R. Four repeats · Open chain.',
    sources:'<a href="https://www.accrofolk.net/danses-folks/an-dro" target="_blank" rel="noreferrer">Hold and movement: AccroFolk</a> · Lateral version: travel left, then step in place. Hand curves suggest forward/back motion; little-finger grip, arm height and the full rolling gesture cannot be shown from above. The four-beat motif is also taught using eight half-beat counts.',
    frame:anDroFrame,
  },
  gavotteDance,
  {
    id:'tzadik-katamar',category:'circle',group:circleGroup,title:'Tzadik Katamar',aliases:['Tsadik Katamar','Danse des Palmiers'],origin:'Israel',description:'A circle walks, sways, crosses and turns together, without partners.',duration:12,
    millisecondsPerPhrase:2000,
    sections:[{name:'Walk',start:0,duration:4,detail:'Four walking counts anticlockwise, four sways; twice.'},{name:'Rotation',start:4,duration:8,detail:'Forward/backward travel, travelling right turn, crossing rocks, four sways; twice.'}],
    phrases:tzadikPhrases,guides:'<circle class="guide" r="145"/>',
    note:'48 counts · Walk × 2 + Rotation × 2.',
    sources:'<a href="https://files.eric.ed.gov/fulltext/ED429050.pdf#page=483" target="_blank" rel="noreferrer">Forward/backward steps: Weikart, pp. 504–505</a> · <a href="https://www.evansvillefolkdancers.com/resources/Notes/T/Tzadik%20Katamar%20DN.pdf" target="_blank" rel="noreferrer">48-count step notes: Evansville Folk Dancers</a> · Yonatan Gabay choreography. Body travel and turning speed are schematic. Hands are joined low with both neighbours when walking, let go for the turn and the crossing rocks, and meet palm to palm at shoulder height in the sways; the height cannot be shown from above.',
    frame:tzadikFrame,
  },
  {
    id:'drumul-dracului',category:'circle',group:circleGroup,title:'Drumul Dracului',aliases:['Ördög útja'],origin:'Moldavia, Romania (Hungarian Csángó tradition)',description:'A closed circle travels right and left, stamps, then crosses and opens with a hip twist.',duration:16,
    millisecondsPerPhrase:1500,tempoNote:'Fixed practice tempo; recordings often accelerate.',
    sections:[{name:'Travel',start:0,duration:8,detail:'Five side/close steps, two stamps, hold; mirror left. Repeat.'},{name:'Crossing',start:8,duration:8,detail:'Leap across in front onto the right, recover; open right to the side/back, recover. Three times, then three stamps and hold. Repeat.'}],
    phrases:drumulPhrases,guides:'<circle class="guide" r="145"/>',
    note:'64 counts · Side sequence × 2 + crossing sequence × 2. Foot-dot pulses = stamps without weight transfer.',
    sources:'<a href="https://duramecho.com/Dance/BEECIIFolkDance/Drumul_Dracului.html" target="_blank" rel="noreferrer">Step sequence: Andrew Hardwick</a> · Crossing-step adaptation with the basic heel-stamp ending. Csángó dance from Romania. Crossing and opening twist the lower body, shown by the two foot dots; the facing tick turns less. Travel distances and twist angles are schematic. Heel stamps pulse the free foot dot; the leap shows as a slight change in size; heel contact is omitted.',
    materials:[{name:'Closed-circle formation',url:'https://socalfolkdance.org/dances/D/Drumul_Dracului.pdf'}],
    frame:drumulFrame,
    options:[{key:'cross',label:'Cross without a leap',ways:[{value:'step',label:'Step'}]}],
    vary:()=>({frame:(time,cycle,count)=>drumulFrame(time,cycle,count,false)}),
  },
  congoDance,
  repasseadoDance,
  madisonDance,
  balLimousineDance,
];

export const dances: Dance[] = catalog.map(dance => {
  if (dance.structure) return dance;
  const phrase = danceStructures[dance.id];
  if (!phrase) throw new Error(`Missing structure for ${dance.id}`);
  return {...dance, structure: {phrase, note: structureNote}};
});
