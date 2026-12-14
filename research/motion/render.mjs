import { Resvg } from '@resvg/resvg-js'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { clips, picture, position } from './preview.mjs'
const fps = 50
const font = {
  loadSystemFonts:false,
  defaultFontFamily:'Inter',
  fontFiles:['500Medium/Inter_500Medium','700Bold/Inter_700Bold'].map(name=>
    new URL('../../node_modules/@expo-google-fonts/inter/'+name+'.ttf',import.meta.url).pathname)
}
const ff = spawn('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1120x620','-r',String(fps),'-i','pipe:0','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-y',process.argv[2]],{stdio:['pipe','inherit','inherit']})
for(const [mode,rate] of [['full',1],['side',.5],['turn',.25]]) {
  const [beats,start,end]=clips[mode]
  for(let n=0;n*rate/fps<beats[end]-beats[start];n++){
    const svg=picture(mode,position(mode,n*rate/fps)).replace('</svg>',`<text x="284" y="46" font-size="18" fill="#00796c">${rate}×</text></svg>`)
    const buffer=new Resvg(svg,{font}).render().pixels
    if(!ff.stdin.write(buffer)) await once(ff.stdin,'drain')
  }
}
ff.stdin.end()
process.exitCode=(await once(ff,'close'))[0]
