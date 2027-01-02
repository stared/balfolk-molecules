// Two lessons or clear demonstrations, then two clips of people dancing.
// Link the whole video unless the dance is part of a longer programme.
interface TeachingVideo {
  title: string;
  url: string;
  channel: string;
}

export const teachingVideos: Record<string, TeachingVideo[]> = {
  bourree: [
    { title: 'Two-time step and crossings, in English', url: 'https://www.youtube.com/watch?v=yDCbfE0p3_Q', channel: 'Tirn0' },
    { title: 'Two trios crossing in Lombers', url: 'https://www.youtube.com/watch?v=0-y1Qst2EwM', channel: 'Raymic81' },
    { title: 'Dancing to a live band', url: 'https://www.youtube.com/watch?v=Js1n27JPUnw', channel: 'Mike Finn' },
    { title: 'Rue Bancale danced by twelve', url: 'https://www.youtube.com/watch?v=oJvCoEBZ8TQ', channel: 'Raymic81' },
  ],
  'hanter-dro': [
    { title: 'Workshop on the basic step', url: 'https://www.youtube.com/watch?v=2oPcCYtzECM', channel: 'cancoillottefolk' },
    { title: 'Lesson in Polish, feet and arm holds', url: 'https://www.youtube.com/watch?v=gHR2A44Z-lM', channel: 'Dom Bretanii' },
    { title: 'Long line at a fest-deiz in Theix, near Vannes', url: 'https://www.youtube.com/watch?v=GyCvdGnGZaU', channel: 'FestBreizh' },
    { title: 'Sung round in Rhuys, hands held high', url: 'https://www.youtube.com/watch?v=3osWhCs27bI', channel: 'Muzik-Dañs de Bretagne' },
  ],
  'an-dro': [
    { title: 'Side steps and arm movements', url: 'https://www.youtube.com/watch?v=qZnkDnLcZ2s', channel: 'Tamm Kreiz' },
    { title: 'Lesson in French, step then arms', url: 'https://www.youtube.com/watch?v=WOr9Lb_wTBI', channel: 'Thierry Girod' },
    { title: 'Circle at the Fête de la Bretagne', url: 'https://www.youtube.com/watch?v=YTqUY-ghtwY', channel: 'Graciane Franciane' },
    { title: 'Sung An Dro at the Gourin championship', url: 'https://www.youtube.com/watch?v=nZKuPpwQhv4', channel: 'Muzik-Dañs de Bretagne' },
  ],
  'gavotte-de-grenoble': [
    { title: 'Lesson in French, left foot forward on six', url: 'https://www.youtube.com/watch?v=u2XHMwyYJEM', channel: 'Thierry Girod' },
    { title: 'Lesson in Italian, to Ivoirine', url: 'https://www.youtube.com/watch?v=JToKFgIDdYc', channel: 'Juan Carlos Battilani' },
    { title: 'Italian ball, the whole floor in view', url: 'https://www.youtube.com/watch?v=IzMT-x1cHJg', channel: 'Bagaretta' },
    { title: 'Outdoors in Dublin, feet up close', url: 'https://www.youtube.com/watch?v=SGB2NMZVDIw', channel: 'Karawana Tańca' },
  ],
  'drumul-dracului': [
    { title: 'Circle and footwork close-ups', url: 'https://www.youtube.com/watch?v=nZiFSGN6dAg', channel: 'Begodanzas' },
    { title: 'Stage circle and feet up close', url: 'https://www.youtube.com/watch?v=HQrRUCGMSJU', channel: 'Így tedd rá! Program' },
    { title: 'Dancing on Margaret Island', url: 'https://www.youtube.com/watch?v=PrAkfUeL0hc', channel: 'Sültü Zenekar' },
    { title: 'Costumed circle at a festival in Tata', url: 'https://www.youtube.com/watch?v=4RPUIWMjq8I', channel: 'banderium80' },
  ],
  'congo-de-captieux': [
    { title: 'All four dancers in view', url: 'https://www.youtube.com/watch?v=821fuchnscU', channel: 'Jean-Marc Bonin' },
    { title: 'Demonstration of the full figure', url: 'https://www.youtube.com/watch?v=M0vr8fQoyCQ', channel: 'Frisse Folk' },
    { title: 'Social dancing at Boombal', url: 'https://www.youtube.com/watch?v=v0TO89A5B3s', channel: 'Karawana Tańca' },
    { title: 'Daytime ball at Gennetines', url: 'https://www.youtube.com/watch?v=W26zxaqs63g', channel: 'Jo Walter' },
  ],
  chapelloise: [
    { title: 'Step-by-step lesson in English', url: 'https://www.youtube.com/watch?v=A8AO1zcHD1o', channel: 'London Barndance Company' },
    { title: 'Partner change lesson in French', url: 'https://www.youtube.com/watch?v=kGau6uKu64w', channel: 'Les Pieds Dans l’Bal' },
    { title: 'On the beach at Fécamp', url: 'https://www.youtube.com/watch?v=zP7xwnAaWDg', channel: 'DanseFolk Fecamp' },
    { title: 'Evening ball at Andanças', url: 'https://www.youtube.com/watch?v=8-BU0tFy3vc', channel: 'MargaPires' },
  ],
  cercle: [
    { title: 'Lesson in French with counted steps', url: 'https://www.youtube.com/watch?v=2iy4JFDDkq8', channel: 'Patrice Passion Danse' },
    { title: 'Figures named on screen, in French', url: 'https://www.youtube.com/watch?v=X8iQtOlS8YI', channel: 'Folk Lab' },
    { title: 'Dancing at Le Bal de l’Aube', url: 'https://www.youtube.com/watch?v=C3wV6z0kIlE', channel: 'Les Bals Combiers' },
    { title: 'Fest-noz at Yaouank in Rennes', url: 'https://www.youtube.com/watch?v=fQvseDO8rXw', channel: 'avelenn' },
  ],
  'branle-de-noirmoutier': [
    { title: 'Steps shown by Christian Pacher', url: 'https://www.youtube.com/watch?v=13UD8GVFcMg', channel: 'Julien Wieser' },
    { title: 'Steps and turns, one dancer', url: 'https://www.youtube.com/watch?v=irwosIDSCoM', channel: 'Sabine Murzeau' },
    { title: 'Footwork with Maxime Chevrier', url: 'https://www.youtube.com/watch?v=7KMtjBA5XZI', channel: 'Daniel Giffard' },
    { title: 'Outdoor rows at Tradethik', url: 'https://www.youtube.com/watch?v=HVtu2KdPZEk', channel: 'Flavien Lo' },
    { title: 'Long rows at Prague Balfolk Immersion', url: 'https://www.youtube.com/watch?v=xBbyg_Aehzk', channel: 'agnyr' },
  ],
  waltz: [
    { title: 'French waltz lesson', url: 'https://www.youtube.com/watch?v=honwsw_O-Wg', channel: 'Tirn0' },
    { title: 'Turning, and resting without a turn', url: 'https://www.youtube.com/watch?v=mlI6ZAPjZ0g', channel: 'Frisse Folk' },
    { title: 'Waltzing at Gennetines', url: 'https://www.youtube.com/watch?v=AOKnISKCA4I', channel: 'Thierry Dupont' },
    { title: 'Improvised to Naragonia, then a polka', url: 'https://www.youtube.com/watch?v=JDC6lzm6zR4', channel: 'Frisse Folk' },
  ],
  schottische: [
    { title: 'Footwork with on-screen counts', url: 'https://www.youtube.com/watch?v=Bjw5O91jc_o', channel: 'Tamm Kreiz' },
    { title: 'Lesson in English, travel and turn', url: 'https://www.youtube.com/watch?v=y1mfTqRCfyg', channel: 'Tirn0' },
    { title: 'Social dancing in Budapest', url: 'https://www.youtube.com/watch?v=1cuu2OC2h30', channel: 'yvan83yago' },
    { title: 'Sara and Paulo improvise at CaDansa', url: 'https://www.youtube.com/watch?v=sezotuSoFRw', channel: '3temps' },
  ],
  mazurka: [
    { title: 'Lesson in English, weight shift on two', url: 'https://www.youtube.com/watch?v=SOMAKkDINZU', channel: 'Tirn0' },
    { title: 'Workshop with Gérard Godon', url: 'https://www.youtube.com/watch?v=FO_u9QzGbZw', channel: 'Fabrizio Conti' },
    { title: 'Bristol Clandestine Mazurka', url: 'https://www.youtube.com/watch?v=OxppIwnUPZo', channel: 'steveharrischelt' },
    { title: 'Full floor at Prague Balfolk Weekend', url: 'https://www.youtube.com/watch?v=8D8aTc7bsS0', channel: 'Magda S' },
  ],
  madison: [
    { title: 'Lesson with a 90° right turn', url: 'https://www.youtube.com/watch?v=ZphsCqujYWQ', channel: 'Balfolk Utrecht Online' },
    { title: 'Lesson in French, turning with a hop', url: 'https://www.youtube.com/watch?v=bdH_91sZaNQ', channel: 'Si on dansait avec MBM' },
    { title: 'Social dancing in Illkirch', url: 'https://www.youtube.com/watch?v=l5zsims0z2E', channel: 'Jo Walter' },
    { title: 'Under the trees at Tradidanças', url: 'https://www.youtube.com/watch?v=Yy8wStqfJuk', channel: 'MargaPires' },
  ],
  'bal-limousine': [
    { title: 'Lesson in Polish, steps and crossings', url: 'https://www.youtube.com/watch?v=Lp4xyg7d26M', channel: 'Fundacja Numinosum' },
    { title: 'Three couples, whole dance', url: 'https://www.youtube.com/watch?v=4N2DjVPLzzE', channel: 'Les Etournias' },
    { title: 'New Year’s Eve ball in Paris', url: 'https://www.youtube.com/watch?v=aFVPfqI21i4', channel: 'Atelier Folk en Seine' },
    { title: 'Crowded floor at Boombal', url: 'https://www.youtube.com/watch?v=qk-n-2Lg_t4', channel: 'David Shepherd' },
  ],
  repasseado: [
    { title: 'Quartet demo at Gennetines', url: 'https://www.youtube.com/watch?v=Lu4T4oup7eA', channel: 'Jo Walter' },
    { title: 'Trad Mad Dublin’s quartet demo', url: 'https://www.youtube.com/watch?v=mlELdda0XNE', channel: 'TRADITUM' },
    { title: 'Dancing at Andanças', url: 'https://www.youtube.com/watch?v=sHBKljL--vw', channel: 'MargaPires' },
    { title: 'Outdoor dancing in Cabiate, Italy', url: 'https://www.youtube.com/watch?v=afD5_NJjsgc', channel: 'constanta ruptureanu' },
  ],
  'tzadik-katamar': [
    { title: 'Lesson on the circle steps and turns', url: 'https://www.youtube.com/watch?v=rsYtGF61dy0', channel: 'Gadi Bitton' },
    { title: 'Large circle, feet and turns in view', url: 'https://www.youtube.com/watch?v=F0HDKA3IaKs', channel: 'Begodanzas' },
    { title: 'Street ball with live music', url: 'https://www.youtube.com/watch?v=N4EWPDqK_Vk', channel: 'Folkatres Ball Folk' },
    { title: 'Ball in Lisbon with B’rbicacho', url: 'https://www.youtube.com/watch?v=9CrK6FB1MT4', channel: 'MargaPires' },
  ],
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
  'hanter-dro': pecheux('French guide to steps and hold', 'Hanter_dro.pdf'),
  'gavotte-de-grenoble': { title: 'French step notes', author: 'AccroFolk', url: 'https://www.accrofolk.net/danses-folks/gavotte' },
  'congo-de-captieux': pecheux('French guide to crossings', 'Congo_de_Captieux.pdf#page=4'),
  'bal-limousine': { title: 'English step notes', author: 'Suzanne Davoust', url: 'https://www.evansvillefolkdancers.com/resources/Notes/B/Bal%20Limousine.pdf' },
  cercle: pecheux('French guide to figure counts', 'Cercle_circassien.pdf'),
};

/** English Wikipedia, only where an article is about this very dance. Left out on 2 January 2027:
 * Madison (the American line dance has other steps), Bourrée, Gavotte and Branle (whole families).
 * The other dances have no article. */
export const wikipediaArticles: Partial<Record<string, string>> = {
  'an-dro': 'An dro',
  chapelloise: 'Chapelloise',
  waltz: 'Waltz',
  schottische: 'Schottische',
  mazurka: 'Mazurka',
};
