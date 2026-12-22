// Link the whole video unless the dance is part of a longer programme.
interface TeachingVideo {
  title: string;
  url: string;
  channel: string;
}

export const teachingVideos: Record<string, TeachingVideo[]> = {
  bourree: [
    { title: 'Two trios crossing in Lombers', url: 'https://www.youtube.com/watch?v=0-y1Qst2EwM', channel: 'Raymic81' },
  ],
  'hanter-dro': [
    { title: 'Workshop on the basic step', url: 'https://www.youtube.com/watch?v=2oPcCYtzECM', channel: 'cancoillottefolk' },
    { title: 'Fest-noz with Bagad New York', url: 'https://www.youtube.com/watch?v=94qL6c0wVUA', channel: 'scanditube' },
  ],
  'an-dro': [
    { title: 'Side steps and arm movements', url: 'https://www.youtube.com/watch?v=qZnkDnLcZ2s', channel: 'Tamm Kreiz' },
    { title: 'Circle at the Fête de la Bretagne', url: 'https://www.youtube.com/watch?v=YTqUY-ghtwY', channel: 'Graciane Franciane' },
  ],
  'drumul-dracului': [
    { title: 'Circle and footwork close-ups', url: 'https://www.youtube.com/watch?v=nZiFSGN6dAg', channel: 'Begodanzas' },
    { title: 'Dancing on Margaret Island', url: 'https://www.youtube.com/watch?v=PrAkfUeL0hc', channel: 'Sültü Zenekar' },
  ],
  'congo-de-captieux': [
    { title: 'Demonstration of the full figure', url: 'https://www.youtube.com/watch?v=M0vr8fQoyCQ', channel: 'Frisse Folk' },
    { title: 'Social dancing at Boombal', url: 'https://www.youtube.com/watch?v=v0TO89A5B3s', channel: 'Karawana Tańca' },
  ],
  chapelloise: [
    { title: 'Partner change lesson in French', url: 'https://www.youtube.com/watch?v=kGau6uKu64w', channel: 'Les Pieds Dans l’Bal' },
    { title: 'Dancing at a ball in Paris', url: 'https://www.youtube.com/watch?v=amo3eEh56lA', channel: 'Folk en Seine' },
  ],
  cercle: [
    { title: 'Circle, swing and promenade', url: 'https://www.youtube.com/watch?v=BbLJ4z5EiE4', channel: 'Les Pieds Dans l’Bal' },
    { title: 'Dancing at Le Bal de l’Aube', url: 'https://www.youtube.com/watch?v=C3wV6z0kIlE', channel: 'Les Bals Combiers' },
  ],
  'branle-de-noirmoutier': [
    { title: 'Single-row kicks and knee bends', url: 'https://www.youtube.com/watch?v=eQNkqVfkG4o', channel: 'CHAUDEAU' },
    { title: 'Two rows passing at a ball in Paris', url: 'https://www.youtube.com/watch?v=Ui6s1Xsz7bc', channel: 'Folk en Seine' },
  ],
  waltz: [
    { title: 'French waltz lesson', url: 'https://www.youtube.com/watch?v=honwsw_O-Wg', channel: 'Tirn0' },
    { title: 'Waltzing at Gennetines', url: 'https://www.youtube.com/watch?v=AOKnISKCA4I', channel: 'Thierry Dupont' },
  ],
  schottische: [
    { title: 'Footwork with on-screen counts', url: 'https://www.youtube.com/watch?v=Bjw5O91jc_o', channel: 'Tamm Kreiz' },
    { title: 'Social dancing in Budapest', url: 'https://www.youtube.com/watch?v=1cuu2OC2h30', channel: 'yvan83yago' },
  ],
  mazurka: [
    { title: 'Pierre and Minga in close embrace', url: 'https://www.youtube.com/watch?v=vTj6wwWyEro', channel: 'TheMaja68' },
    { title: 'Bristol Clandestine Mazurka', url: 'https://www.youtube.com/watch?v=OxppIwnUPZo', channel: 'steveharrischelt' },
  ],
  madison: [
    { title: 'Lesson with a 90° right turn', url: 'https://www.youtube.com/watch?v=ZphsCqujYWQ', channel: 'Balfolk Utrecht Online' },
    { title: 'Social dancing in Illkirch', url: 'https://www.youtube.com/watch?v=l5zsims0z2E', channel: 'Jo Walter' },
  ],
  repasseado: [
    { title: 'Trad Mad Dublin’s quartet demo', url: 'https://www.youtube.com/watch?v=mlELdda0XNE', channel: 'TRADITUM' },
    { title: 'Dancing at Andanças', url: 'https://www.youtube.com/watch?v=sHBKljL--vw', channel: 'MargaPires' },
  ],
  'tzadik-katamar': [
    { title: 'Lesson on the circle steps and turns', url: 'https://www.youtube.com/watch?v=rsYtGF61dy0', channel: 'Gadi Bitton' },
    { title: 'Delray Beach circle demo', url: 'https://www.youtube.com/watch?v=m-OJ_CDoiHw', channel: 'Ira Weisburd' },
  ],
};

// Keep cues specific to the version shown. Omit them when the footage is ambiguous.
export const practiceCues: Partial<Record<string, string>> = {
  bourree: 'When the lines meet, the dancer on the right end of each trio joins the left end of the opposite trio.',
  madison: 'Finish facing the wall on your right. Turn 90° right, or 270° left with Big turn.',
  repasseado: 'Face the centre and clap three times. As the ring moves anticlockwise, greet your partner first, then your other neighbour.',
  'congo-de-captieux': 'On the first exchange, the follower turns under the raised arm. On the way back, the leader passes behind the follower.',
  chapelloise: 'Walk four steps forward, turn halfway and take four steps backwards in the same direction. Repeat to return to your starting place.',
  'tzadik-katamar': 'In the second figure, take two steps forward, turn to face the other way and take two steps backwards. Keep moving anticlockwise throughout.',
};

interface StepGuide {
  title: string;
  author: string;
  url: string;
}

function pecheux(title: string, file: string): StepGuide {
  return { title, author: 'Olivier Pécheux', url: 'https://www.dansetrad.fr/fiches/fiches_pdf/' + file };
}

export const stepGuides: Partial<Record<string, StepGuide>> = {
  'hanter-dro': pecheux('Arm hold and steps in French', 'Hanter_dro.pdf'),
  'congo-de-captieux': pecheux('Crossing sequence in French', 'Congo_de_Captieux.pdf#page=4'),
  cercle: pecheux('Figure counts in French', 'Cercle_circassien.pdf'),
};
