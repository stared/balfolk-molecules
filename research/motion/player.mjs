import { clips, picture, position } from './preview.mjs'
import { timeAtBeat } from '../../src/engine/music-time.ts'
const get = id=>document.getElementById(id)
const select=get('clip'), slider=get('scrub'), button=get('play')
let playing=true,elapsed=0,last=performance.now()
function display(count) {
  get('stage').innerHTML=picture(select.value,count)
  slider.value=count
}
function reset(){
  const mode=select.value
  const [,start,end]=clips[mode]
  slider.min=start
  slider.max=end
  elapsed=0
  display(start)
  get('source').href='https://www.youtube.com/watch?v='+(mode==='congo'?'FqqQUn081W0&t=80s':'Kmh3_-Z_vkU&t=7s')
}
function play(value){
  playing=value
  button.textContent=playing?'Pause':'Play'
}
button.onclick=()=>play(!playing)
select.onchange=reset
slider.oninput=()=>{
  play(false)
  const [beats,start]=clips[select.value]
  elapsed=timeAtBeat(+slider.value,beats)-beats[start]
  display(+slider.value)
}
function tick(now){
  if(playing){
    elapsed+=(now-last)*get('rate').value/1000
    display(position(select.value,elapsed))
  }
  last=now
  requestAnimationFrame(tick)
}
reset()
requestAnimationFrame(tick)
