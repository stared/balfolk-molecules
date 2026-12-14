import { build } from 'vite'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const [bundle]=await build({configFile:false,build:{write:false,lib:{
  entry:fileURLToPath(new URL('./player.mjs',import.meta.url)),name:'Review',formats:['iife']
}}})
writeFileSync(new URL('./preview.html',import.meta.url),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Madison and Congo · Motion review</title>
<style>
body{background:#edf2f6;margin:2vh auto;color:#193552;font:16px system-ui;max-width:1120px}
svg{display:block;width:100%;height:auto}section{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:0 3%}
button,select{background:white;border:1px solid #becdd7;padding:10px;border-radius:10px;font:inherit;color:inherit}
button{background:#00796c;color:white;width:94px}input{accent-color:#00796c}#scrub{width:93%;margin:0 3.5% 22px}
a{color:#00796c}p{margin:20px 3%;line-height:1.55}
</style>
<section><select id="clip" aria-label="Sequence"><option value="full">Madison · two cycles</option><option value="side">Madison · return</option><option value="turn">Madison · turn and next steps</option><option value="congo">Congo · Eurre</option></select>
<a id="source" target="_blank" rel="noopener">Reference film ↗</a></section>
<div id="stage"></div>
<input id="scrub" aria-label="Count" type="range" step="0.01">
<section><button id="play">Pause</button><select id="rate" aria-label="Speed"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select>Drag to pause and inspect a count.</section>
<p>Both panels use the same local beat map. Counts start at zero. The right panel is experimental. In Congo, compare the reunion around 82 s, arch around 89 s and free return around 96 s.</p>
<script>${bundle.output[0].code}</script></html>`)
