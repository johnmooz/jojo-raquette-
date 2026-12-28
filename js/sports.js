// Données du jeu : sports, volants, raquettes, joueurs, coups spéciaux, niveaux.
export const G = 9.81;

export const SPORTS = {
  badminton: { nom: 'Badminton', L: 13.4, W1: 5.18, W2: 6.1, net: 1.524, posts: 3.05, kind: 'shuttle', spd: 4.9, acc: 34, reach: 1.45, hPref: 2.15, hMax: 2.65, hLow: .12,
    volley: true, bounce: false, base: 3.4, baseF: 2.4, baseB: 5.1, score: 'rally', pts: [11, 15, 21], defPts: 11, outM: .02 },
  tennis: { nom: 'Tennis', L: 23.77, W1: 8.23, W2: 10.97, net: .93, posts: 6.4, kind: 'ball', drag: .0185, r: .034, spd: 6.0, acc: 26, reach: 1.55, hPref: 1.0, hMax: 2.7, hLow: .1,
    volley: true, bounce: true, base: 11.6, baseF: 4.2, baseB: 11.8, box: 6.4, score: 'tennis', pts: [2, 4, 6], defPts: 2, outM: .05 },
  ballon: { nom: 'Tennis ballon', L: 12.8, W1: 8.2, W2: 8.2, net: 1.1, posts: 4.5, kind: 'ball', drag: .02, r: .11, spd: 4.4, acc: 22, reach: 1.15, hPref: .75, hMax: 2.15, hLow: .11,
    volley: true, bounce: true, base: 5.2, baseF: 3, baseB: 5.6, score: 'rally', pts: [7, 11, 15], defPts: 7, touches: 2, outM: .1 },
  ping: { nom: 'Tennis de table', L: 2.74, W1: 1.525, W2: 1.525, top: .76, net: .9125, posts: .915, kind: 'ball', drag: .1, r: .02, spd: 1.75, acc: 17, reach: .98, hPref: 1.02, hMax: 1.8, hLow: .4,
    volley: false, bounce: true, base: 2.15, score: 'rally', pts: [7, 11, 21], defPts: 11, outM: .02 },
  squash: { nom: 'Squash', L: 9.75, W1: 6.4, W2: 7.62, kind: 'ball', drag: .016, r: .025, spd: 4.6, acc: 30, reach: 1.4, hPref: .85, hMax: 2.6, hLow: .07,
    volley: true, bounce: true, base: 1.1, score: 'rally', pts: [7, 9, 11], defPts: 7, tin: .48, serveH: 1.78, outH: 4.57, backH: 2.13, short: .555, outM: .03 },
  padel: { nom: 'Padel', L: 20, W1: 10, W2: 10, net: .9, posts: 5, kind: 'ball', drag: .019, r: .034, spd: 4.6, acc: 24, reach: 1.4, hPref: .95, hMax: 2.6, hLow: .09,
    volley: true, bounce: true, base: 7.6, baseF: 3, baseB: 7.8, box: 6.95, score: 'tennis', pts: [2, 4, 6], defPts: 2, outM: .05 },
};

// vt : vitesse de chute limite ; flex : la jupe se déforme à haute vitesse et freine moins
export const VOLANTS = {
  plume:     { nom: 'Plume',     vt: 6.75, flex: 260, desc: 'Le volant des pros : part vite, freine fort et tombe à la verticale.' },
  hybride:   { nom: 'Hybride',   vt: 6.95, flex: 150, desc: 'Plumes sur base synthétique : presque la plume, plus régulier.' },
  plastique: { nom: 'Plastique', vt: 7.35, flex: 85,  desc: 'Jupe en nylon : plus flottant, il va plus loin et pardonne plus.' },
};

// Surfaces : e = rebond vertical, f = vitesse gardée au sol
export const SURFACES = {
  dur:    { nom: 'Dur',          e: .76, f: .72, desc: 'Rebond régulier, vitesse moyenne.' },
  terre:  { nom: 'Terre battue', e: .80, f: .62, desc: 'Rebond haut et lent, les échanges durent.' },
  gazon:  { nom: 'Gazon',        e: .66, f: .80, desc: 'Rebond bas et rapide, place aux attaquants.' },
};

// p puissance, c contrôle, v maniabilité (vitesse de frappe et portée)
export const RAQUETTES = [
  { id: 'equilibre', nom: 'Équilibre',    p: 3, c: 3, v: 3, cadre: '#f2f4f0', deco: '#e4572e', cordage: '#ffffff', desc: 'Polyvalente, sans défaut.' },
  { id: 'marteau',   nom: 'Marteau',      p: 5, c: 2, v: 2, cadre: '#1b1d22', deco: '#ffb000', cordage: '#ffd76a', desc: 'Lourde en tête, faite pour smasher.' },
  { id: 'aiguille',  nom: 'Aiguille',     p: 2, c: 5, v: 3, cadre: '#dfe7ea', deco: '#1f7a8c', cordage: '#bff3ff', desc: 'Précise au centimètre près des lignes.' },
  { id: 'libellule', nom: 'Libellule',    p: 2, c: 3, v: 5, cadre: '#b7e24a', deco: '#1d4d2b', cordage: '#f2ffd0', desc: 'Ultra-légère, portée et réflexes.' },
  { id: 'dragon',    nom: 'Dragon',       p: 4, c: 3, v: 2, cadre: '#b3132b', deco: '#ffd23f', cordage: '#ffffff', desc: 'Attaque franche, cadre laqué.' },
  { id: 'orage',     nom: 'Orage',        p: 3, c: 2, v: 4, cadre: '#3a2f8f', deco: '#7df9ff', cordage: '#7df9ff', desc: 'Nerveuse, idéale pour accélérer.' },
  { id: 'bois',      nom: 'Grand-mère',   p: 3, c: 4, v: 1, cadre: '#a5713c', deco: '#5a3417', cordage: '#f7ecd2', desc: 'En bois verni. Lente, mais quel toucher.' },
  { id: 'poele',     nom: 'La Poêle',     p: 4, c: 1, v: 3, cadre: '#2b2b2e', deco: '#8c8c92', cordage: '#3a3a3e', desc: 'Empruntée à la cuisine. Bruit garanti.' },
];

export const SPECIAUX = {
  comete:   { nom: 'Comète',         col: '#ff6a1f', desc: 'Frappe enflammée, presque deux fois plus rapide.' },
  serpent:  { nom: 'Serpentin',      col: '#7ed957', desc: 'La trajectoire ondule de gauche à droite.' },
  fantome:  { nom: 'Fantôme',        col: '#c9b8ff', desc: 'Le projectile disparaît au milieu du vol.' },
  glace:    { nom: 'Grand froid',    col: '#7fe3ff', desc: 'L’adversaire reste engourdi quelques secondes.' },
  tornade:  { nom: 'Tornade',        col: '#5fd1c5', desc: 'Une immense courbe contourne la défense.' },
  enclume:  { nom: 'Enclume',        col: '#9aa3ad', desc: 'Part long, puis tombe d’un coup derrière le filet.' },
  mirage:   { nom: 'Mirage',         col: '#ff7ac8', desc: 'Trois projectiles, un seul est le vrai.' },
  eclair:   { nom: 'Éclair',         col: '#ffe14d', desc: 'Reste suspendu un instant, puis file.' },
  geant:    { nom: 'Géant',          col: '#ff9f6b', desc: 'Projectile énorme qui repousse l’adversaire.' },
  boomerang: { nom: 'Boomerang',     col: '#ff8f3f', desc: 'Part d’un côté, revient de l’autre.' },
  fusee:    { nom: 'Fusée',          col: '#ff4d6d', desc: 'Décolle doucement, puis accélère d’un coup.' },
  arcenciel: { nom: 'Arc-en-ciel',   col: '#ff9ad5', desc: 'Frappe précise qui rend la moitié de la jauge.' },
  papillon: { nom: 'Papillon',       col: '#b9f27c', desc: 'Volette lentement en zigzags serrés.' },
  castagnettes: { nom: 'Castagnettes', col: '#ff3b3b', desc: 'Change de rythme sans arrêt : lent, vite, lent, vite.' },
  sablier:  { nom: 'Sablier',        col: '#e8c47a', desc: 'Le temps ralentit pour l’adversaire.' },
};

// v vitesse, p puissance, c contrôle, d détente (saut)
export const JOUEURS = [
  { id: 'jojo',   nom: 'Jojo',    v: 3, p: 4, c: 3, d: 3, sp: 'comete',  desc: 'Le patron du club, smash généreux.', peau: '#e8b48c', chev: '#4a2f1d', coupe: 'court', t: 1.0, l: 1.0, bandeau: true },
  { id: 'lina',   nom: 'Lina',    v: 5, p: 2, c: 3, d: 3, sp: 'serpent', desc: 'Partout à la fois, jamais essoufflée.', peau: '#c98d63', chev: '#1d1512', coupe: 'queue', t: .95, l: .9, f: true },
  { id: 'maxime', nom: 'Maxime',  v: 2, p: 5, c: 2, d: 3, sp: 'geant',   desc: 'Un mètre quatre-vingt-quinze de puissance.', peau: '#f0c4a2', chev: '#c98a35', coupe: 'brosse', t: 1.11, l: 1.22, barbe: true },
  { id: 'aiko',   nom: 'Aïko',    v: 4, p: 2, c: 5, d: 2, sp: 'fantome', desc: 'Place l’amorti où elle veut.', peau: '#f3d0ae', chev: '#15131a', coupe: 'carre', t: .92, l: .88, f: true },
  { id: 'samba',  nom: 'Samba',   v: 4, p: 3, c: 2, d: 5, sp: 'eclair',  desc: 'Saute au-dessus des problèmes.', peau: '#6b432b', chev: '#0f0b0a', coupe: 'afro', t: 1.05, l: .95 },
  { id: 'freya',  nom: 'Freya',   v: 3, p: 4, c: 3, d: 3, sp: 'glace',   desc: 'Calme polaire, frappe lourde.', peau: '#f6d5c0', chev: '#e3c069', coupe: 'tresse', t: 1.03, l: 1.0, f: true },
  { id: 'rafik',  nom: 'Rafik',   v: 3, p: 3, c: 4, d: 3, sp: 'tornade', desc: 'Met de l’effet dans tout, même le café.', peau: '#b9794e', chev: '#201510', coupe: 'boucles', t: 1.0, l: 1.02, barbe: true },
  { id: 'paulette', nom: 'Paulette', v: 1, p: 3, c: 5, d: 2, sp: 'enclume', desc: 'Soixante ans de club. Elle lit le jeu.', peau: '#f1cdb4', chev: '#dfe3ea', coupe: 'chignon', t: .88, l: 1.04, f: true, lunettes: true },
  { id: 'neo',    nom: 'Néo',     v: 4, p: 3, c: 3, d: 3, sp: 'mirage',  desc: 'Cheveux bleus, idées tordues.', peau: '#dba57c', chev: '#2f6bff', coupe: 'pics', t: .98, l: .92 },
  { id: 'inca',   nom: 'Inès',    v: 3, p: 3, c: 3, d: 4, sp: 'sablier', desc: 'Prend toujours son temps, pas le tien.', peau: '#a96c43', chev: '#5c1f2e', coupe: 'longs', t: .99, l: .95, f: true },
  { id: 'zoe',    nom: 'Zoé',     v: 4, p: 2, c: 4, d: 3, sp: 'boomerang', desc: 'Couettes au vent et effets impossibles.', peau: '#f8d9c4', chev: '#d2602a', coupe: 'couettes', t: .93, l: .9, f: true, yeux: '#3f8f5a', taches: true },
  { id: 'naima',  nom: 'Naïma',   v: 3, p: 4, c: 2, d: 4, sp: 'fusee',   desc: 'Ancienne sprinteuse, démarre au quart de tour.', peau: '#7a4a2e', chev: '#17100e', coupe: 'nattes', t: 1.04, l: .95, f: true },
  { id: 'chloe',  nom: 'Chloé',   v: 3, p: 3, c: 4, d: 3, sp: 'arcenciel', desc: 'Toujours souriante, même à 0 à 10.', peau: '#f3cbb0', chev: '#e2b04a', coupe: 'ondule', t: .98, l: .91, f: true, yeux: '#3f86c8' },
  { id: 'mei',    nom: 'Mei',     v: 5, p: 1, c: 4, d: 3, sp: 'papillon', desc: 'La plus petite, la plus rapide.', peau: '#f2cfae', chev: '#2a1720', coupe: 'macarons', t: .87, l: .87, f: true },
  { id: 'carmen', nom: 'Carmen',  v: 2, p: 5, c: 3, d: 3, sp: 'castagnettes', desc: 'Une rose dans les cheveux, un canon dans le bras.', peau: '#cf9468', chev: '#2d1610', coupe: 'ondule', t: 1.02, l: 1.02, f: true, rose: true },
];

// Objets : bons pour soi (moi) ou contre l'équipe d'en face
export const OBJETS = {
  turbo:   { nom: 'Piment turbo',    moi: true,  col: '#ff5a2a', desc: 'Tu cours bien plus vite pendant 6 secondes.' },
  maxi:    { nom: 'Raquette maxi',   moi: true,  col: '#59b9ff', desc: 'Raquette énorme : plus de portée et de force.' },
  or:      { nom: 'Médaille d’or',   moi: true,  col: '#ffd23f', desc: 'Frappes parfaites, vitesse et invincibilité.' },
  bulle:   { nom: 'Bulle',           moi: true,  col: '#9fe8ff', desc: 'Bloque le prochain mauvais coup.' },
  soda:    { nom: 'Soda pétillant',  moi: true,  col: '#7ed957', desc: 'Remplit ta jauge de coup spécial.' },
  peau:    { nom: 'Peau de banane',  moi: false, col: '#ffe14d', desc: 'Deux peaux glissantes chez l’adversaire.' },
  neige:   { nom: 'Boule de neige',  moi: false, col: '#eaf7ff', desc: 'Elle poursuit un adversaire et le renverse.' },
  orage:   { nom: 'Nuage rétrécisseur', moi: false, col: '#a78bfa', desc: 'Les adversaires deviennent tout petits.' },
  boue:    { nom: 'Seau de boue',    moi: false, col: '#8a5a32', desc: 'Éclabousse l’écran d’en face et trouble les ordinateurs.' },
};

export const NIVEAUX = [
  { nom: 'Débutant', v: .74, err: .75, rea: .42, smash: .12, ruse: .1, faute: .05, sp: .15 },
  { nom: 'Amateur',  v: .88, err: .48, rea: .27, smash: .35, ruse: .4, faute: .03, sp: .4 },
  { nom: 'Pro',      v: 1.0, err: .28, rea: .15, smash: .65, ruse: .72, faute: .015, sp: .7 },
  { nom: 'Légende',  v: 1.12, err: .14, rea: .06, smash: .9, ruse: .95, faute: .004, sp: 1 },
];

export const MAILLOTS = ['#e4572e', '#1f7a8c', '#f2b705', '#2f8f4e', '#7b3fa8', '#f3f1ea', '#22262e', '#e86aa6'];

export const LIEUX = {
  gymnase: { nom: 'Gymnase du club', dedans: true,  g: 1,   desc: 'Parquet, gradins en bois et néons du mardi soir.' },
  arene:   { nom: 'Grande Arène',    dedans: true,  g: 1,   desc: 'Projecteurs, écran géant et tribunes pleines.' },
  plage:   { nom: 'Plage dorée',     dedans: false, g: 1,   desc: 'Coucher de soleil, palmiers et brise marine.' },
  jardin:  { nom: 'Jardin de Kyoto', dedans: false, g: 1,   desc: 'Cerisiers en fleurs, torii et pagode.' },
  neon:    { nom: 'Toit néon',       dedans: false, g: 1,   desc: 'Au sommet d’une ville qui ne dort pas.' },
  alpage:  { nom: 'Alpage',          dedans: false, g: 1,   desc: 'Chalet, sommets enneigés et vaches au public.' },
  lune:    { nom: 'Base lunaire',    dedans: false, g: .55, desc: 'Gravité réduite : tout vole plus haut.' },
};
