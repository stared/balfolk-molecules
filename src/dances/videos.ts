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
    { title: 'Dancing to Bagad New York at a fest-noz', url: 'https://www.youtube.com/watch?v=94qL6c0wVUA', channel: 'scanditube' },
  ],
  'an-dro': [
    { title: 'Lesson on arm movements and side steps', url: 'https://www.youtube.com/watch?v=qZnkDnLcZ2s', channel: 'Tamm Kreiz' },
    { title: 'Social dancing at the Fête de la Bretagne', url: 'https://www.youtube.com/watch?v=YTqUY-ghtwY', channel: 'Graciane Franciane' },
  ],
  'drumul-dracului': [
    { title: 'Circle and footwork close-ups', url: 'https://www.youtube.com/watch?v=nZiFSGN6dAg', channel: 'Begodanzas' },
    { title: 'Dancing to Festeres at a táncház', url: 'https://www.youtube.com/watch?v=Rl6PGGibPik', channel: 'Márton Szabó' },
    { title: 'Open circle demo in Arizona', url: 'https://www.youtube.com/watch?v=QuN14eqP8_A', channel: 'Harvey J Gardner' },
  ],
  'congo-de-captieux': [
    { title: 'Demonstration of the full figure', url: 'https://www.youtube.com/watch?v=M0vr8fQoyCQ', channel: 'Frisse Folk' },
    { title: 'Social dancing at Boombal', url: 'https://www.youtube.com/watch?v=v0TO89A5B3s', channel: 'Karawana Tańca' },
  ],
  chapelloise: [
    { title: 'Partner changes in a group demonstration', url: 'https://www.youtube.com/watch?v=sG3pYzNQp0s', channel: 'Begodanzas' },
    { title: 'Dancing at Girasuonati', url: 'https://www.youtube.com/watch?v=VcqHbqxbEHQ', channel: 'Ritminfolk Sopranuvole' },
  ],
  cercle: [
    { title: 'From the circle to the swing and promenade', url: 'https://www.youtube.com/watch?v=BbLJ4z5EiE4', channel: 'Les Pieds Dans l’Bal' },
    { title: 'Social dancing on the Paris quays', url: 'https://www.youtube.com/watch?v=jfsmatSWQig', channel: 'Danse Folk Paris' },
  ],
  'branle-de-noirmoutier': [
    { title: 'Kicks and knee bends in a single row', url: 'https://www.youtube.com/watch?v=eQNkqVfkG4o', channel: 'CHAUDEAU' },
    { title: 'Two rows passing at a ball in Paris', url: 'https://www.youtube.com/watch?v=Ui6s1Xsz7bc', channel: 'Folk en Seine' },
  ],
  waltz: [
    { title: 'French waltz lesson', url: 'https://www.youtube.com/watch?v=honwsw_O-Wg', channel: 'Tirn0' },
    { title: 'Waltzing at Vitruve Folk in Paris', url: 'https://www.youtube.com/watch?v=dSv4orCCgnQ', channel: 'Geneviève Regnault' },
  ],
  schottische: [
    { title: 'Solo steps and partner turns', url: 'https://www.youtube.com/watch?v=y1mfTqRCfyg', channel: 'Tirn0' },
    { title: 'Social dancing in Budapest', url: 'https://www.youtube.com/watch?v=1cuu2OC2h30', channel: 'yvan83yago' },
  ],
  mazurka: [
    { title: 'Pierre and Minga dancing in close embrace', url: 'https://www.youtube.com/watch?v=vTj6wwWyEro', channel: 'TheMaja68' },
    { title: 'Dancing at Bristol Clandestine Mazurka', url: 'https://www.youtube.com/watch?v=OxppIwnUPZo', channel: 'steveharrischelt' },
  ],
  madison: [
    { title: 'Lesson with a quarter turn to the right', url: 'https://www.youtube.com/watch?v=ZphsCqujYWQ', channel: 'Balfolk Utrecht Online' },
    { title: 'Social dancing at Gennetines', url: 'https://www.youtube.com/watch?v=Kmh3_-Z_vkU', channel: 'Carole CHOQUET' },
  ],
  repasseado: [
    { title: 'Trad Mad Dublin’s four-person demonstration', url: 'https://www.youtube.com/watch?v=mlELdda0XNE', channel: 'TRADITUM' },
    { title: 'JAM.PT performing at Gennetines', url: 'https://www.youtube.com/watch?v=Lu4T4oup7eA', channel: 'Jo Walter' },
  ],
  'tzadik-katamar': [
    { title: 'Lesson on the circle steps and turns', url: 'https://www.youtube.com/watch?v=rsYtGF61dy0', channel: 'Gadi Bitton' },
    { title: 'Circle demonstration in Delray Beach', url: 'https://www.youtube.com/watch?v=m-OJ_CDoiHw', channel: 'Ira Weisburd' },
  ],
};

// Keep cues specific to the version shown. Omit them when the footage is ambiguous.
export const practiceCues: Partial<Record<string, string>> = {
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

function pecheux(file: string): StepGuide {
  return { title: 'Written steps in French', author: 'Olivier Pécheux', url: 'https://www.dansetrad.fr/fiches/fiches_pdf/' + file + '.pdf' };
}

function accroFolk(dance: string): StepGuide {
  return { title: 'Written steps in French', author: 'AccroFolk', url: 'https://www.accrofolk.net/danses-folks/' + dance };
}

export const stepGuides: Partial<Record<string, StepGuide>> = {
  'drumul-dracului': { title: 'Written steps and variations', author: 'Andrew Hardwick', url: 'https://duramecho.com/Dance/BEECIIFolkDance/Drumul_Dracului.html' },
  'congo-de-captieux': pecheux('Congo_de_Captieux'),
  chapelloise: pecheux('Chapelloise'),
  cercle: pecheux('Cercle_circassien'),
  'hanter-dro': pecheux('Hanter_dro'),
  'an-dro': accroFolk('an-dro'),
  schottische: accroFolk('scottish'),
  waltz: accroFolk('valse'),
};
