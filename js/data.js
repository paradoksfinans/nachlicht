// Gegenstände, Rezepte, Geschichte
export const COLN = ['Rot', 'Grün', 'Blau'];
const I = (name, svg, desc) => ({ name, svg, desc });
export const ITEMS = {
  holz: I('Holz', '<path d="M4 17 18 5l3 3L7 20z" fill="#a5774b"/><circle cx="5.6" cy="18.5" r="2.2" fill="#e0b98a"/>', 'Liegt im Wald. Mit der Axt bekommst du mehr.'),
  stein: I('Stein', '<path d="M3 17 7 8l6-3 7 5 1 7-5 3H6z" fill="#9b968d"/><path d="m7 8 6-3 1 7-6 3z" fill="#c4beb3"/>', 'Liegt auf Wegen, Wiesen und am Strand.'),
  faser: I('Faser', '<path d="M12 21C11 14 7 9 4 6M12 21c0-7 1-12 3-17M12 21c1-6 4-9 8-11" stroke="#b6c25c" stroke-width="2.2" fill="none"/>', 'Trockenes Gras zum Binden.'),
  beeren: I('Lichtbeeren', '<circle cx="8" cy="14" r="4.5" fill="#8fe04a"/><circle cx="16" cy="13" r="4.5" fill="#6fc236"/><circle cx="12" cy="7.5" r="4" fill="#a9f06a"/>', 'Essen: +14 Grün.'),
  pilz: I('Pilze', '<path d="M3 12a9 8 0 0 1 18 0z" fill="#d08a4e"/><path d="M9.5 12h5l-1 8h-3z" fill="#efe5cf"/>', 'Roh +6 Grün, geröstet viel mehr.'),
  mohn: I('Glutmohn', '<circle cx="12" cy="6.5" r="4" fill="#ff5a2c"/><circle cx="17" cy="12" r="4" fill="#ff5a2c"/><circle cx="7" cy="12" r="4" fill="#ff5a2c"/><circle cx="12" cy="16" r="4" fill="#e8431a"/><circle cx="12" cy="11.5" r="2.6" fill="#2a0d08"/>', 'Kauen: +22 Rot.'),
  muschel: I('Muscheln', '<path d="M12 20C5 17 3 11 5 7c4-4 10-4 14 0 2 4 0 10-7 13z" fill="#ecd3bf"/><path d="M12 20 8 6M12 20V5M12 20l4-14" stroke="#b98d75"/>', 'Nur am Strand. Essen: +8 Grün, +5 Blau.'),
  glas: I('Lichtglas', '<path d="m12 2 5 7-5 13L7 9z" fill="#bfe9ff"/><path d="m12 2 5 7h-5z" fill="#fff"/>', 'Wächst auf Fels. Blitze brennen neues in den Sand.'),
  schatten: I('Schatten', '<path d="M4 18c0-8 4-14 9-14s7 5 7 9-3 4-4 7H6z" fill="#231c42"/><path d="M8 17c0-6 2-10 5-10" stroke="#8f7bff" fill="none" stroke-width="1.5"/>', 'Mit der Sichel geschnitten. Je tiefer die Sonne, desto länger, desto mehr.'),
  roestpilz: I('Röstpilze', '<path d="M3 12a9 8 0 0 1 18 0z" fill="#8a4c22"/><path d="M9.5 12h5l-1 8h-3z" fill="#d9b888"/>', 'Essen: +38 Grün, +10 Rot.'),
  suppe: I('Regenbogensuppe', '<path d="M3 11h18c0 6-4 9-9 9s-9-3-9-9z" fill="#c9b79a"/><path d="M5 10a7 5 0 0 1 14 0" stroke="#ff5a2c" fill="none" stroke-width="1.6"/><path d="M7 10a5 3.4 0 0 1 10 0" stroke="#5fd65a" fill="none" stroke-width="1.6"/><path d="M9 10a3 2 0 0 1 6 0" stroke="#4a90ff" fill="none" stroke-width="1.6"/>', 'Essen: +35 in allen Farben.'),
  axt: I('Steinaxt', '<path d="m6 21 9-15 2 1-9 15z" fill="#a5774b"/><path d="M11 4c4-3 8-1 10 4l-7 2z" fill="#b5afa4"/>', 'Fällt Bäume.'),
  sichel: I('Schattensichel', '<path d="M5 21 9 14" stroke="#a5774b" stroke-width="3"/><path d="M8 14C5 5 14 1 21 6c-7-1-10 3-9 9z" fill="#bfe9ff"/>', 'Trennt Dinge von ihrem Schatten. Ohne Schatten hat nichts Gewicht.'),
  laterne: I('Laterne', '<path d="M8 7h8l1 12H7z" fill="#ffd27a"/><path d="M7 5h10v2H7zM6 19h12v2H6zM10 2h4v3h-4z" fill="#8a6a3a"/>', 'Leuchtet nachts von selbst, hält Bleichlinge auf Abstand und zehrt am Rot.'),
  flasche: I('Glasflasche', '<path d="M10 2h4v5l3 4v10H7V11l3-4z" fill="#a9d8ee"/><path d="M7 14h10v7H7z" fill="#3d8bff"/>', 'Fasst drei Schlucke. Am See füllen.'),
  mantel: I('Schattenmantel', '<path d="M12 3c4 0 5 3 5 5l3 13H4L7 8c0-2 1-5 5-5z" fill="#231c42"/><path d="M12 9v12" stroke="#8f7bff"/>', 'Bleichlinge sehen dich erst auf halbe Entfernung.'),
};
// near: am Feuer, place: wird gebaut, once: nur einmal
export const RECIPES = [
  { id: 'feuer', name: 'Lagerfeuer', cost: { holz: 5, stein: 3 }, place: 1, desc: 'Wärmt, schützt und kocht. Hier wachst du wieder auf.' },
  { id: 'axt', cost: { holz: 3, stein: 2, faser: 2 }, once: 1 },
  { id: 'sichel', cost: { holz: 2, stein: 1, glas: 2 }, once: 1 },
  { id: 'laterne', cost: { holz: 2, faser: 2, glas: 1 }, once: 1 },
  { id: 'flasche', cost: { glas: 2, faser: 1 }, once: 1 },
  { id: 'roestpilz', cost: { pilz: 2 }, near: 1 },
  { id: 'suppe', cost: { beeren: 2, pilz: 2, mohn: 1 }, near: 1 },
  { id: 'dach', name: 'Unterschlupf', cost: { holz: 8, faser: 8 }, place: 1, desc: 'Schlafen bis zum Morgen und trocken bleiben.' },
  { id: 'beet', name: 'Beerenbeet', cost: { holz: 4, faser: 3, beeren: 3 }, place: 1, desc: 'Trägt jeden Morgen neue Beeren, wenn der Boden lebt.' },
  { id: 'stele', name: 'Gesternspiegel', cost: { stein: 4, glas: 3 }, place: 1, desc: 'Speichert Tageslicht und strahlt es nachts als sicheren Kreis ab.' },
  { id: 'mantel', cost: { schatten: 6, faser: 5 }, once: 1 },
  { id: 'boot', name: 'Schattensegler', cost: { holz: 20, faser: 8, schatten: 8 }, once: 1, desc: 'Ein Boot am Wrackstrand. Das Segel ist aus Schatten und wiegt nichts.' },
];
// ---------- Lichtplatten ----------
// fig: [Farbe, Größe, dx, dz, Drehung]
export const PLATES = [
  { x: -3, z: 154, t: 'Platte 1: Ankunft', fig: [[0, 1, 1.8, -1.6, .6], [1, .62, 2.7, -1, -.6]], l: ['Ich bin Ilse Thorn, Wärterin auf Halm. Wenn du mich siehst, siehst du gestern. Dieses Glas hält Licht fest und lässt es später wieder los.', 'Neben mir steht Jonna. Sieben Jahre alt, und sie kann die Laterne schon höher halten als ich.'] },
  { x: -42, z: 88, t: 'Platte 2: Die Hütte', fig: [[1, .62, 1.6, 1.2, 2]], l: ['Jonna hat heute gefragt, wo das Licht hingeht, wenn ich die Lampe lösche.', 'Ich habe gesagt: nirgendwohin, es ist nur gestern. Seitdem baue ich an einer Linse, die das wahr macht.'] },
  { x: 47, z: 92, t: 'Platte 3: Am See', fig: [[0, 1, 1.6, 1.4, 1], [1, .7, 3, .6, -1.6]], l: ['Letzter gemeinsamer Abend. Morgen holt die Halkyon sie zur Schule aufs Festland. Neun Jahre ist sie jetzt.', 'Ich habe die Linse geöffnet, gut zwei Minuten vor Sonnenuntergang. Ich wollte nur diesen einen Abend behalten.'] },
  { x: -12, z: -4, t: 'Platte 4: Es läuft weiter', fig: [[1, .7, 2, 0, 1.4]], l: ['Es funktioniert. Jede Nacht läuft Jonna noch einmal zum See, genau wie an jenem Abend. Ich setze mich daneben.', 'Man darf sie nicht berühren. Wer sein Gestern anfasst, verliert beide Tage.'] },
  { x: 62, z: -38, t: 'Platte 5: Was es kostet', fig: [[0, 1, 1.8, .8, -1]], l: ['Der Hain ist weiß geworden. Kein Schnee, keine Krankheit. Die Linse braucht Farbe, um das Gestern hell zu halten.', 'Die Rehe auch. Sie sind nicht böse. Sie sind leer und suchen, was ihnen fehlt. Gib es ihnen, und sie wissen wieder, wer sie sind.'] },
  { x: -82, z: 20, t: 'Platte 6: Der Krater', fig: [[0, 1, 2, 0, .4], [0, 1, 5, 2.5, -2.6]], l: ['Zwei Steine, ein Tor. Der Berg öffnet nur für zwei. Ich war allein, also habe ich es mit mir selbst versucht.', 'Am Abend stand ich auf dem einen Stein. In der Nacht stand mein Nachlicht dort, und ich auf dem anderen. Das Tor kannte den Unterschied nicht.'] },
  { x: 144, z: 57, t: 'Platte 7: Der Zeiger', fig: [[0, 1, 1.5, 1.5, 1.5]], l: ['Auf Halm hat Schatten Gewicht. Wenn die Sonne tief steht, legt sich der Schatten des Zeigers über das Meer bis zur Salzinsel.', 'Er trägt. Man muss nur schneller sein als die Dämmerung.'] },
  { x: 23, z: -122, t: 'Platte 8: Die Nacht der Halkyon', fig: [[0, 1, 1.8, 0, .2]], l: ['Sturm. Ein Schiff im Norden, und mein Turm war dunkel. Ich hatte die Lampe ausgebaut, für die Linse, für einen Abend am See.', 'Es war die Halkyon. Jonna war an Bord, sie wollte mich überraschen. Man hat sie lebend gefunden. Ich habe es nie erfahren, ich war oben und sah gestern zu.'] },
];
export const LASTPLATE = { t: 'Platte 9: An dich', l: ['Du hast es sicher längst bemerkt. Du frierst, du hast Hunger, aber sieh auf den Boden: Du wirfst keinen Schatten.', 'Ich bin Ilse Thorn, und ich bin vor vielen Jahren gestorben. Du bist der letzte Abend, den die Linse von mir aufgenommen hat. Du bist mein Nachlicht.', 'Jonna fährt noch zur See. Sie ist heute älter als wir beide. Sie sucht diese Insel, aber die Insel hat kein Licht. Mach damit, was ich nicht konnte.'] };
export const ENDINGS = {
  licht: { t: 'Leuchtfeuer', l: ['Du gibst der Lampe alles: das Rot, das Grün, zuletzt das Blau.', 'Zum ersten Mal seit einundvierzig Jahren dreht sich über Halm ein Licht. Draußen ändert ein Schiff den Kurs.', 'Am Morgen geht eine alte Frau an Land. Die Insel blüht bis ans Wasser. Oben am Geländer findet sie eine Laterne, noch warm.', 'Sie hält sie hoch, höher als ihre Mutter es je konnte.'] },
  scherben: { t: 'Scherben', l: ['Die Linse bricht mit einem Ton, der klingt wie das Ende eines sehr langen Atemzugs.', 'Kein Gestern läuft mehr durch die Nacht. Die weißen Tiere legen sich hin und schlafen, zum ersten Mal wirklich.', 'Du bist noch da. Du weißt nicht, warum. Vielleicht, weil du heute etwas getan hast, das Ilse nie getan hätte: loslassen.', 'Die Sonne geht auf, und am Boden vor dir liegt, ganz dünn, ein Schatten.'] },
  abloesung: { t: 'Ablösung', l: ['Dein Nachlicht steht an der Linse, wo du gestern gestanden hast, und hält sie. Ab jetzt steht dort jede Nacht jemand.', 'Du stößt das Boot ab. Das Segel aus Schatten fängt einen Wind, den es nicht gibt.', 'Weit draußen kommt dir ein Schiff entgegen, geführt vom Licht hinter dir. An der Reling steht eine alte Frau und hebt die Laterne.', '„Du bist nur gestern“, sagt sie. „Ja“, sagst du. „Aber ich bin gekommen.“'] },
};
export const EPILOG = n => n === 9 ? 'Alle neun Bleichlinge tragen wieder Farbe. In warmen Nächten stehen sie am See und warten auf ein Kind mit einer Laterne.' : n > 0 ? `${n === 1 ? 'Ein Bleichling trägt' : n + ' Bleichlinge tragen'} wieder Farbe. Die anderen stehen still im hohen Gras und warten.` : 'Die weißen Tiere stehen am Waldrand. Niemand hat ihnen etwas gegeben, und sie haben es nicht vergessen.';
