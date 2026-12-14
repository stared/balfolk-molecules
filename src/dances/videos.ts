// Hand-picked excerpts for learners. Keep the broader survey in research/motion.
// Paste a timestamped YouTube link and describe one thing a learner can follow.
interface TeachingVideo {
  title: string;
  url: string;
  cue: string;
}

export const teachingVideos: Record<string, TeachingVideo[]> = {
  bourree: [
    { title: 'Lombers · Demonstration', url: 'https://www.youtube.com/watch?v=0-y1Qst2EwM&t=12s', cue: 'Follow an outside dancer as the trio splits, passes and forms a new row.' },
  ],
  'hanter-dro': [
    { title: 'Workshop · Footwork', url: 'https://www.youtube.com/watch?v=2oPcCYtzECM&t=15s', cue: 'Watch the feet first, then see how the whole line moves together.' },
  ],
  'an-dro': [
    { title: 'Tamm Kreiz · Demonstration', url: 'https://www.youtube.com/watch?v=qZnkDnLcZ2s&t=46s', cue: 'Follow the arm movement through a full sequence of side steps.' },
  ],
  'drumul-dracului': [
    { title: 'Begodanzas · Circle', url: 'https://www.youtube.com/watch?v=nZiFSGN6dAg&t=36s', cue: 'Watch how neighbours stay connected as the circle changes direction.' },
    { title: 'Begodanzas · Footwork', url: 'https://www.youtube.com/watch?v=nZiFSGN6dAg&t=87s', cue: 'Compare two neighbours as they step apart and bring their feet together.' },
  ],
  'congo-de-captieux': [
    { title: 'Frisse Folk · Demonstration', url: 'https://www.youtube.com/watch?v=M0vr8fQoyCQ', cue: 'Follow one couple through the underarm exchange and their reunion.' },
    { title: 'Boombal · Social dance', url: 'https://www.youtube.com/watch?v=v0TO89A5B3s&t=92s', cue: 'Watch the red shirt and floral dress exchange places and return.' },
  ],
  chapelloise: [
    { title: 'Begodanzas · Demonstration', url: 'https://www.youtube.com/watch?v=sG3pYzNQp0s&t=76s', cue: 'Follow one dancer through the turn and find their next partner.' },
  ],
  cercle: [
    { title: 'Les Pieds dans l’Bal · Demonstration', url: 'https://www.youtube.com/watch?v=BbLJ4z5EiE4', cue: 'Watch the circle split into couples for the swing and promenade.' },
  ],
  'branle-de-noirmoutier': [
    { title: 'Single row · Demonstration', url: 'https://www.youtube.com/watch?v=eQNkqVfkG4o&t=35s', cue: 'Look at the knee bends and kicks in one row.' },
    { title: 'Paris · Social dance', url: 'https://www.youtube.com/watch?v=Ui6s1Xsz7bc&t=52s', cue: 'Watch both rows release hands and pass each other.' },
  ],
  waltz: [
    { title: 'French waltz · Lesson', url: 'https://www.youtube.com/watch?v=honwsw_O-Wg&t=210s', cue: 'Compare the partners’ steps and the space between them as they turn.' },
  ],
  schottische: [
    { title: 'Schottische · Lesson', url: 'https://www.youtube.com/watch?v=y1mfTqRCfyg', cue: 'Learn the step alone, then see how it fits into the partner turn.' },
  ],
  mazurka: [
    { title: 'Pierre and Minga · Close embrace', url: 'https://www.youtube.com/watch?v=vTj6wwWyEro&t=76s', cue: 'Follow the knee bends as the couple turns in a close embrace.' },
  ],
  madison: [
    { title: 'Balfolk Utrecht · Lesson', url: 'https://www.youtube.com/watch?v=ZphsCqujYWQ', cue: 'Learn the default quarter turn to the right and the first steps facing the new wall.' },
    { title: 'Gennetines · Social dance', url: 'https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=7s', cue: 'Watch the front row reverse direction during the leg swing.' },
  ],
  repasseado: [
    { title: 'Trad Mad Dublin · Demonstration', url: 'https://www.youtube.com/watch?v=mlELdda0XNE&t=53s', cue: 'Count three claps, then follow the four dancers around the ring to the Omiri recording.' },
  ],
  'tzadik-katamar': [
    { title: 'Gadi Bitton · Lesson', url: 'https://www.youtube.com/watch?v=rsYtGF61dy0&t=79s', cue: 'Watch the change of facing while travel continues around the circle.' },
  ],
};
