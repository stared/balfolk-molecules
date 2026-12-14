// Run with Node 24+. Video annotations are independent of the sampled poses.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { congoFrame } from '../../src/dances/congo.ts'
import { madisonBigTurnFrame as madisonFrame } from '../../src/dances/madison.ts'
import { repasseadoFrame } from '../../src/dances/repasseado.ts'
import { recordingsByDance } from '../../src/music/recordings.ts'
import { timeAtBeat, beatAtTime } from '../../src/engine/music-time.ts'

// Optional local review sheets. Decode from frame zero to keep frame indices exact.
function sheet(id, name, frames, columns, width) {
  const [, , media, out] = process.argv
  if (!media || !out) return
  mkdirSync(out,{recursive:true})
  const select = frames.map(i=>'eq(n,'+i+')').join('+')
  const rows = Math.ceil(frames.length/columns)
  execFileSync('ffmpeg',['-v','error','-i',join(media,id),'-vf',
    "select='"+select+"',scale="+width+":-2,tile="+columns+"x"+rows,
    '-frames:v','1','-q:v','2','-n',join(out,name+'.jpg')])
}
const [ball, stage] = recordingsByDance.madison
const [omiri] = recordingsByDance.repasseado
const median = xs => [...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)]
const ms = seconds => Math.round(seconds*1000)
const seq = n => Array.from({length:n}, (_,i)=>i)
const first = (fn, lo, hi) => {
  for (let i=0; i<=10000; i++) {
    const x = lo+(hi-lo)*i/10000
    if (fn(x)) return x
  }
  throw Error('Event outside search interval')
}

// Torso x and background x at half-count spacing from count zero.
// Gennetines, 320x180. Units are pixels, positive to the camera's right.
const traces = [
  {cycle:0, shirt:'blue',
   torso:[185,176,166,157,137,116,111,118,132,157,174,191,211,217,225,230,226],
   post:[249,255.4,252.6,256.2,255.8,257.5,256.8,264.1,270.1,274,275.8,274,276.1,276.2,281,282.8,286.8]},
  {cycle:8, shirt:'red',
   torso:[224,202,183,170,155,140,136,137,151,177,192,201,220,239,250,254,248],
   post:[36,38.2,39,38.2,41,41.8,40.7,41.1,36.8,34.8,26,27.1,25.7,23.8,21.7,21.6,21.2]}
]
function progress(xs) {
  const edge = Math.min(...xs)
  if (!(xs[0]>edge)) throw Error('Expected leftward screen motion')
  return xs.map(x=>(xs[0]-x)/(xs[0]-edge))
}
// Use the observed extent of each leg separately. Do not assume a return home.
function halfway(xs) {
  const edge = Math.min(...xs)
  const i = xs.indexOf(edge)
  const target = (edge+Math.max(...xs.slice(i)))/2
  const j = xs.findIndex((v,k)=>k>i && v>=target)
  return (j-1+(target-xs[j-1])/(xs[j]-xs[j-1]))/2
}
for (const {cycle,shirt,torso,post} of traces) {
  const x = torso.map((v,i)=>v-post[i])
  // Both dancers face the camera, so their right is screen left.
  const model = seq(17).map(i=>-madisonFrame(i/8,cycle).dancers[0].x)
  const film = progress(x), sim = progress(model)
  const width = x[0]-Math.min(...x)
  const at = count=>timeAtBeat(16*cycle+count,ball.beats)
  console.log(shirt, 'outbound px',width.toFixed(1), 'half return counts (video, model)',
    halfway(x),halfway(model),'lag ms',ms(at(halfway(model))-at(halfway(x))),
    'without camera correction',halfway(torso))
  const speed = xs=>(xs[9]-xs[7])/(Math.max(...xs.slice(6))-Math.min(...xs))
  console.log('Return fraction from 3.5 to 4.5',speed(x),speed(model))
  sheet(ball.videoId+'.webm','side-'+shirt,seq(17).map(i=>Math.round(30*at(i/2))),4,320)
  console.table(seq(17).map(i=>({
    count:i/2, frame:Math.round(30*timeAtBeat(16*cycle+i/2,ball.beats)),
    filmPct:Math.round(100*film[i]), modelPct:Math.round(100*sim[i])
  })))
}

// First sustained new torso facing, bracketed in eighth-count samples.
// Sample 0 is two counts before the next cycle, sample 16 its start.
const turns = [
  [1,'red',6,9], [1,'black top, patterned skirt',6,10],
  [2,'floral',8,11], [2,'blue',9,13],
  [8,'white',10,14], [9,'floral',9,13],
  [10,'floral',8,11], [10,'blue',9,13]
]
const heading = count=>madisonFrame(count/4).dancers[0].angle
// Within 22.5 degrees of the new wall for the rest of the turn.
const end = first(x=>Math.abs(heading(x)-heading(16))<=22.5,15,16)
console.log('Final heading sector at count',end)
console.table(turns.map(([cycle,shirt,a,b])=>{
  const at = count=>timeAtBeat(16*(cycle-1)+count,ball.beats)
  if (turns.find(row=>row[0]===cycle)[1]===shirt)
    sheet(ball.videoId+'.webm','turn-'+cycle,seq(20).map(i=>Math.round(30*at(14+i/8))),5,320)
  const times = [a,b].map(i=>Math.round(30*at(14+i/8))/30)
  return {cycle,shirt,firstFrame:Math.round(30*times[0]),lastFrame:Math.round(30*times[1]),
    minLagMs:ms(at(end)-times[1]),maxLagMs:ms(at(end)-times[0])}
}))
// Stage, same wide shot. First extended forward foot close to floor after lift.
for(const [cycle,a,b] of [[7,12,14],[23,10,12]]) {
  const at = count=>timeAtBeat(16*(cycle-1)+count,stage.beats)
  sheet(stage.videoId+'.webm','stage-'+cycle,seq(20).map(i=>Math.round(30*at(14+i/8))),5,320)
  console.log('stage',cycle,'last interval ms',ms(at(16)-at(15)),
    'foot frames',[a,b].map(i=>Math.round(30*at(14+i/8))),
    'model heading change during last interval',heading(16)-heading(15))
}

// Trad Mad Dublin, frame zero at t=0. One person in black on the left.
// Bracket first palm contact, not the last frame the hands stay together.
const offset = 10.946
const claps = [
  [2,54.04,[[5,6],[14,15],[24,25]]],
  [4,103.60,[[4,6],[13,15],[23,25]]],
  [5,128.36,[[4,5],[13,14],[23,24]]],
  // Additional windows. Black top in cycle 4, waistcoat in cycle 7.
  [3,78.84,[[4,5],[13,15],[22,24]]],
  [6,153.12,[[4,5],[13,14],[23,24]]]
]
function gap(count) {
  const {left,right} = repasseadoFrame((count < 0 ? count + 64 : count)/4).dancers[0].arms
  return Math.hypot(right.x-left.x,right.y-left.y)
}
for (const [cycle,start] of claps)
  sheet('mlELdda0XNE.mp4','claps-'+(cycle+1),seq(30).map(i=>Math.round(25*start)+i),5,480)
const rows = claps.flatMap(([cycle,start,frames])=>frames.map(([a,b],j)=>{
  const beat = 64*cycle+j
  const film = start+(a+b)/50+offset
  const closest = seq(1001).map(i=>(i-500)/1000).reduce((p,i)=>gap(j+i)<gap(j+p)?i:p)
  const peak = timeAtBeat(beat+closest,omiri.beats)
  return {cycle:cycle+1,clap:j+1,frameA:Math.round(25*start)+a,frameB:Math.round(25*start)+b,
    filmMs:ms(film-omiri.beats[beat]),modelMs:ms(peak-omiri.beats[beat]),
    oldLagMs:ms(timeAtBeat(beat+0.225,omiri.beats)-film), lagMs:ms(peak-film),lagCounts:+(beatAtTime(peak,omiri.beats)-beatAtTime(film,omiri.beats)).toFixed(3)}
}))
console.table(rows)
for (const sample of [rows.slice(0,9),rows.slice(9)]) {
  const mae = key=>sample.reduce((s,r)=>s+Math.abs(r[key]),0)/sample.length
  console.log(sample.length,'contacts, mean absolute error in ms, before and after',mae('oldLagMs'),mae('lagMs'))
}

// Dublin cycle 3. Screen order of white suit and waistcoat reverses.
// The white suit starts on the near side, corresponding to A in plan view.
const passes = [[1425,1431],[1492,1498],[1551,1557],[1613,1619]]
const separation = count => {
  const [a,,c] = repasseadoFrame((count < 0 ? count + 64 : count)/4).dancers
  return a.x-c.x
}
const passRows = passes.map(([a,b],i)=>{
  const lo = 8+7*i, hi = Math.min(32,12+7*i)
  const t = separation(hi)*(-1)**i>0 ? null : first(x=>separation(x)*(-1)**i<=0,lo,hi)
  const observed = frame=>beatAtTime(frame/25+offset,omiri.beats)-128
  sheet('mlELdda0XNE.mp4','pass-'+i,seq(9).map(j=>a-1+j),3,320)
  return {pass:i+1,from:observed(a),to:observed(b),model:t}
})
console.table(passRows)
const lap = passRows[2].model-passRows[0].model
for (const [cycle,[a,b],[c,d]] of [[3,passes[0],passes[2]],[5,[2662,2668],[2781,2787]]]) {
  const count = frame=>beatAtTime(frame/25+offset,omiri.beats)
  if (cycle===5) for (const n of [a,c])
    sheet('mlELdda0XNE.mp4','pass-frame-'+n,seq(9).map(j=>n-1+j),3,320)
  console.log('Dublin lap',cycle,'observed count range',count(c)-count(b),count(d)-count(a),'model',lap)
}

const eurre = recordingsByDance['congo-de-captieux'][2]
for(const [cycle,start,a,b] of [[3,2670,2682,2691],[4,3580,3604,3613]]) {
  const local = frame=>beatAtTime(frame/30,eurre.beats)-64*(cycle-1)
  sheet(eurre.videoId+'.mp4','arch-'+cycle,seq(16).map(i=>start+i*3),4,320)
  const arches = seq(b-a+1).map(i=>Math.max(0,...congoFrame(local(a+i)/4).hands.map(h=>h.arch??0)))
  console.log('Eurre raised arms',cycle,local(a),local(b),'max model arch',Math.max(...arches))
}
