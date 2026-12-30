// Entwurf „Reise durch Europa“: Kokos Sätze (kämen in content/phrases.json).
export const SAETZE = {
  eu_hoch_intro: 'Wir fliegen höher und höher! Schau, die Schweiz wird ganz klein. Das alles ist Europa.',
  eu_hoch_frage: 'Wo ist die Schweiz? Tippe darauf.',
  eu_hoch_tipp: 'Such zwischen den zwei Ländern, die leuchten.',
  eu_hoch_da: 'Da ist die Schweiz! Bei uns sagt man: Grüezi! Bonjour! Ciao! Allegra!',
  eu_puzzle_intro: 'Oh, ein Land ist weggeflogen! Leg es an seinen Platz. Schau genau auf die Form.',
  eu_teil_ITA: 'Das ist Italien. Es sieht aus wie ein Stiefel. Wohin gehört es?',
  eu_teil_AUT: 'Das ist Österreich. Es hat einen dünnen Stiel, der zeigt zur Schweiz. Wohin gehört es?',
  eu_hier_ESP: 'Hier gehört Spanien hin.', eu_hier_POL: 'Hier gehört Polen hin.', eu_hier_GBR: 'Hier gehört Grossbritannien hin.',
  eu_hier_PRT: 'Hier gehört Portugal hin.', eu_hier_ROU: 'Hier gehört Rumänien hin.',
  eu_puzzle_tipp: 'Jetzt sind es nur noch zwei Plätze. Schau auf die Form!',
  eu_nachbarn_intro: 'Vier grosse Länder berühren die Schweiz. Tippe auf alle vier.',
  eu_nachbarn_nein: 'Dieses Land berührt die Schweiz nicht.',
  eu_nachbarn_tipp: 'Schau auf den Rand der Schweiz. Wer ist gleich daneben?',
  eu_nachbarn_hilfe: 'Schau, diese Länder leuchten. Tippe darauf.',
  eu_nachbarn_da: 'Das sind unsere Nachbarn! Und schau, dazwischen liegt noch ein ganz kleines: Liechtenstein.',
  eu_reise_intro: 'Wir machen eine Reise! Der Ballon fliegt immer in ein Land daneben. Tippe darauf!',
  eu_ziel_ESP: 'Siehst du die Gitarre? Dort ist Spanien. Flieg von Land zu Land bis dorthin!',
  eu_ziel_HUN: 'Siehst du die rote Paprika? Dort ist Ungarn. Flieg von Land zu Land bis dorthin!',
  eu_ziel_NLD: 'Siehst du die Windmühle? Dort sind die Niederlande. Flieg von Land zu Land bis dorthin!',
  eu_ziel_CZE: 'Siehst du die Burg? Dort ist Tschechien. Flieg von Land zu Land bis dorthin!',
  eu_ziel_HRV: 'Siehst du das Segelschiff? Dort ist Kroatien. Flieg von Land zu Land bis dorthin!',
  eu_ziel_DNK: 'Siehst du das Drachenschiff? Dort ist Dänemark. Flieg von Land zu Land bis dorthin!',
  eu_ziel_POL: 'Siehst du den Storch? Dort ist Polen. Flieg von Land zu Land bis dorthin!',
  eu_ziel_PRT: 'Siehst du das gelbe Tram? Dort ist Portugal. Flieg von Land zu Land bis dorthin!',
  eu_ziel_ROU: 'Siehst du den Bären? Dort ist Rumänien. Flieg von Land zu Land bis dorthin!',
  eu_zu_weit: 'So weit kommt der Ballon nicht auf einmal. Flieg zuerst in ein Land daneben.',
  eu_neben_tipp: 'Diese Länder sind gleich daneben. Welches bringt dich näher zum Ziel?',
  eu_leuchtet: 'Flieg dorthin, wo es leuchtet.',
  eu_reise_da: 'Wir sind da! Das gibt einen Stempel.',
  eu_wahl_intro: 'Jetzt darfst du wählen! Welches Land möchtest du besuchen? Ist es nicht dabei, tippe auf die Weltkugel.',
  eu_weit: 'Das ist weit! Der Ballon fliegt über das Meer.',
  eu_welt: 'Flieg, wohin du willst! Wie sagst du dort Hallo? Sag es laut!',
  eu_noch_eine: 'Noch eine Reise? Oder tippe auf den grünen Haken.',
  eu_wahl_da: 'Wieder daheim! Frag heute jemanden: Wie sagst du Hallo?',
};
// Alle Länder, die man antippen kann, dazu drei ferne für die freie Wahl
export const LANDNAME = {
  CHE: 'Schweiz', FRA: 'Frankreich', DEU: 'Deutschland', AUT: 'Österreich', ITA: 'Italien', ESP: 'Spanien', PRT: 'Portugal', GBR: 'Grossbritannien', IRL: 'Irland', NLD: 'Niederlande', BEL: 'Belgien', DNK: 'Dänemark', SWE: 'Schweden',
  POL: 'Polen', CZE: 'Tschechien', SVK: 'Slowakei', HUN: 'Ungarn', ROU: 'Rumänien', SVN: 'Slowenien', HRV: 'Kroatien', BIH: 'Bosnien', SRB: 'Serbien', MNE: 'Montenegro', KOS: 'Kosovo', MKD: 'Nordmazedonien', ALB: 'Albanien', GRC: 'Griechenland', BGR: 'Bulgarien',
  TUR: 'Türkei', UKR: 'Ukraine', MDA: 'Moldau', BLR: 'Belarus', LTU: 'Litauen', LVA: 'Lettland', RUS: 'Russland', ERI: 'Eritrea', LKA: 'Sri Lanka', BRA: 'Brasilien', MAR: 'Marokko', DZA: 'Algerien', TUN: 'Tunesien', LBY: 'Libyen',
};
const MIT_DIE = ['CHE', 'SVK', 'TUR', 'UKR'];
for (const [k, n] of Object.entries(LANDNAME)) SAETZE['eu_land_' + k] = k === 'NLD' ? 'Das sind die Niederlande.' : `Das ist ${MIT_DIE.includes(k) ? 'die ' : ''}${n}.`;
/**
 * Begrüssung je Land: [Gruss, Sprache], bei mehreren Landessprachen mehrere – jede mit eigener Stimme, in der App als Clip.
 * Gleiches Mass für alle: die grossen Landessprachen. Vor dem Einbau von Muttersprachigen prüfen lassen.
 */
export const GRUSS = {
  CHE: [['Grüezi!', 'de'], ['Bonjour!', 'fr'], ['Ciao!', 'it'], ['Allegra!', 'rm']],
  FRA: [['Bonjour!', 'fr']], DEU: [['Hallo!', 'de']], AUT: [['Servus!', 'de']], ITA: [['Ciao!', 'it']], ESP: [['¡Hola!', 'es']], PRT: [['Olá!', 'pt']], GBR: [['Hello!', 'en']], IRL: [['Hello!', 'en']],
  NLD: [['Hallo!', 'nl']], BEL: [['Hallo!', 'nl'], ['Bonjour!', 'fr']], DNK: [['Hej!', 'da']], SWE: [['Hej!', 'sv']], POL: [['Cześć!', 'pl']], CZE: [['Ahoj!', 'cs']], SVK: [['Ahoj!', 'sk']], HUN: [['Szia!', 'hu']], ROU: [['Salut!', 'ro']],
  SVN: [['Živjo!', 'sl']], HRV: [['Bok!', 'hr']], BIH: [['Zdravo!', 'bs']], SRB: [['Zdravo!', 'sr']], MNE: [['Zdravo!', 'sr']], KOS: [['Tungjatjeta!', 'sq']], MKD: [['Zdravo!', 'mk'], ['Tungjatjeta!', 'sq']], ALB: [['Tungjatjeta!', 'sq']],
  GRC: [['Jassu!', 'el']], BGR: [['Zdravej!', 'bg']], TUR: [['Merhaba!', 'tr']], UKR: [['Pryvit!', 'uk']], MDA: [['Salut!', 'ro']], BLR: [['Pryvitanne!', 'be']], LTU: [['Labas!', 'lt']], LVA: [['Sveiki!', 'lv']], RUS: [['Privet!', 'ru']],
  ERI: [['Selam!', 'ti']], LKA: [['Ayubowan!', 'si'], ['Vanakkam!', 'ta']], BRA: [['Oi!', 'pt']],
};
