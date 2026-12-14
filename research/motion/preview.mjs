import { madisonBigTurnFrame as madisonFrame } from '../../src/dances/madison.ts'
import { stepTravel } from '../../src/engine/step-travel.ts'
import { congoFrame } from '../../src/dances/congo.ts'
import { handPaths } from '../../src/ui/hand-paths.ts'
import { beatAtTime, timeAtBeat } from '../../src/engine/music-time.ts'
import { recordingsByDance } from '../../src/music/recordings.ts'

const ball = recordingsByDance.madison[0].beats
const eurre = recordingsByDance['congo-de-captieux'][2].beats
export const clips = {
  full: [ball,0,32], side: [ball,2,7], turn: [ball,13,19],
  congo: [eurre,138,170]
}

// Keep the app's support, swing, tap and back steps on each wall.
function current(total) {
  return madisonFrame((total%16)/4,Math.floor(total/16))
}
export function candidate(total) {
  const count = total%16
  const frame = current(total)
  if (count < 3 || count >= 7) return frame
  const home = madisonFrame(0).dancers
  const travel = 30*(1-stepTravel(count-3,4,1,0.45,0))
  const radians = frame.dancers[0].angle*Math.PI/180
  for (const d of frame.dancers) {
    d.x = home[d.slot].x + travel*Math.cos(radians)
    d.y = home[d.slot].y + travel*Math.sin(radians)
  }
  return frame
}

const label = (x,y,s,size=18,color='#20354a',weight=500) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}">${s}</text>`
const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const ink='#193552', teal='#00796c', orange='#b54626'
function floor(frame, x, color, congo) {
  const { dancers, hands } = frame
  const arms = hands.map(h=>handPaths(...h.dancers.map(i=>dancers[i]),h)
    .map(p=>`<path d="${p}" stroke="${color}" stroke-width="3" fill="none"/>`).join('')).join('')
  return `<g transform="translate(${x} 335) scale(${congo?1.57:1.59})">${arms}${dancers.map(d=>{
    const a = d.hipAngle??0, lean = d.bodyLean??{x:0,y:0}
    return `<g transform="translate(${d.x} ${d.y})">
      <g transform="rotate(${d.angle}) scale(${1-.075*(d.sink??0)})">
      <g transform="rotate(${a})" opacity="${.5*(d.stampRight??0)}">${dot(5,13.5,2.2,ink)}</g>
      <g transform="translate(${lean.x} ${lean.y}) rotate(${3*d.weight+.18*a} 0 12) scale(1 ${1-.01*Math.hypot(lean.x,lean.y)})">
      ${dot(0,0,14,d.role==='follower'?ink:color)}
      <g transform="rotate(${d.gazeAngle??0})">${[-4,4].map(i=>dot(i,-9,2.5,'white')+dot(i,-9.8,1.2,ink)).join('')}</g></g></g>
      <text y="5" text-anchor="middle" fill="white" font-size="10">${d.id}</text></g>`
  }).join('')}</g>`
}
export function picture(mode,count) {
  const congo = mode==='congo', local = count%64
  const [beats,start,end]=clips[mode]
  const before=congo?congoFrame(local/4):current(count)
  const after=congo?congoFrame(((local+48)%64)/4):candidate(count)
  const phase=count%16
  const note=congo?'Eurre  /  '+timeAtBeat(count,beats).toFixed(2)+' s':
    phase<3?'Right side':phase<7?'Return to the left':phase<12?'Step back':phase<14?'Forward and tap':'Change of wall'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="620" viewBox="0 0 1120 620" font-family="Arial">
    <rect width="1120" height="620" fill="#edf2f6"/>
    ${label(32,48,congo?'Congo de Captieux':'Madison',32,ink,700)}
    ${label(425,45,note,22)}${label(877,45,'Count  '+local.toFixed(2),22,ink,700)}
    ${[0,1].map(i=>`<rect x="${24+548*i}" y="77" width="524" height="449" fill="white" rx="18"/>
      ${label(48+548*i,119,i?'AFTER':'BEFORE',19,i?teal:orange,700)}
      ${label(158+548*i,119,congo?(i?'16 counts later':'Current alignment'):(i?'Flowing return · 270° left':'Pause · 270° left'),18)}
      ${congo?'':[-96,-32,32,96].map(v=>`<path d="M${286+548*i+v*1.59} 145v358" stroke="#d7e2ea" stroke-dasharray="4 5"/>`).join('')}`).join('')}
    ${floor(before,286,orange,congo)}${floor(after,834,teal,congo)}
    <rect x="38" y="557" width="1044" height="6" rx="3" fill="#cedbe6"/>
    <rect x="38" y="557" width="${1044*(count-start)/(end-start)}" height="6" rx="3" fill="${teal}"/>
    ${Array.from({length:end-start+1},(_,i)=>{
      const x=38+1044*i/(end-start)
      return dot(x,560,5,ink)+(congo&&i%2?'':label(x-6,593,(i+start)%64,15))
    }).join('')}</svg>`
}
export function position(mode,elapsed) {
  const [beats,start,end]=clips[mode]
  return beatAtTime(beats[start]+elapsed%(beats[end]-beats[start]),beats)
}
