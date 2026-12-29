import assert from 'node:assert/strict';
import test from 'node:test';
import { MusicClock } from '../src/engine/music-clock.ts';

test('the drawn clock starts evenly, absorbs a backward correction and stays with the music',()=>{
  const clock=new MusicClock(), frame=1/60;
  clock.set(4);
  let shown=4;
  for(let i=1;i<=120;i++) {
    // The player starts 0.1 s ahead, then takes 0.16 s back after a quarter of a second.
    const music=4+i*frame+(i<15 ? 0.1 : -0.06), next=clock.follow(music,frame);
    assert.ok(next>=shown && next-shown<=2*frame+1e-9);
    shown=next;
    if(i>90)assert.ok(Math.abs(shown-music)<0.02);
  }
  assert.equal(clock.follow(shown-0.1,0),shown);
  assert.equal(clock.follow(60,frame),60);
  for(let i=0;i<30;i++)assert.equal(clock.follow(60,frame),60);
});

test('a paused clock settles exactly on the music',()=>{
  const clock=new MusicClock();
  clock.set(10);
  for(let i=0;i<60;i++)clock.settle(10.2,1/60);
  assert.ok(Math.abs(clock.follow(10.2,0)-10.2)<0.001);
});
