// As três fases do Rio, montadas por blocos de 16 tiles de largura.
// Legenda: . vazio, # chão, B tijolo, ? bloco de item, X bloco usado,
//          - plataforma atravessável, ^ espinho, C caipirinha, G bandeira, S início.

const H = 17;
const W = 16;
//PLAN-10: 13 linhas vazias no topo para a grade interna 640×480 (30×16).
const TOP_PAD = 13;

function mkChunk(spec) {
  const rows = [];
  for (let y = 0; y < 15; y++) rows.push(spec.rows?.[y] ?? '.'.repeat(W));
  const floor = spec.floor ?? '#'.repeat(W);
  rows.push(floor, spec.under ?? floor);
  return rows;
}

function joinChunks(chunks, themeName) {
  const rows = [];
  for (let y = 0; y < H; y++) rows.push(chunks.map((c) => c[y]).join(''));
  // validação estrutural: qualquer linha torta quebra o jogo, então falha alto
  const width = chunks.length * W;
  rows.forEach((r, i) => {
    if (r.length !== width) throw new Error(`${themeName}: linha ${i} tem ${r.length}, esperado ${width}`);
  });
  chunks.forEach((c, ci) => {
    if (c.length !== H) throw new Error(`${themeName}: bloco ${ci} tem ${c.length} linhas`);
    c.forEach((r, ri) => {
      if (r.length !== W) throw new Error(`${themeName}: bloco ${ci} linha ${ri} tem ${r.length} chars`);
    });
  });
  // PLAN-10: linhas vazias no topo — grade 640×480 = 30 rows.
  for (let i = 0; i < TOP_PAD; i++) rows.unshift('.'.repeat(width));
  return rows;
}

const toEnemies = (list) => list.map(([chunk, ox, ty, type]) => ({ type, tx: chunk * W + ox, ty }));

const level1Chunks = [
  mkChunk({ rows: { 11: '....CCC.........' } }),
  mkChunk({ rows: { 11: '...C.C.C........', 13: '.....?..B.......' } }),
  mkChunk({ floor: '#####.....######', rows: { 12: '.......---......' } }),
  mkChunk({ rows: { 12: '.............B..', 13: '............B...', 14: '...........B....' } }),
  mkChunk({ rows: { 10: '...---..........', 13: '..........---...' } }),
  mkChunk({ rows: { 14: '.......^........' } }),
  mkChunk({ floor: '###..........###', rows: { 12: '....--------....' } }),
  mkChunk({ rows: { 10: '......CCC.......', 13: '....?...?...B...' } }),
  mkChunk({ rows: { 11: '..........CC....', 14: '...............^' } }),
  mkChunk({ rows: { 14: '............G...' } }),
];

const level2Chunks = [
  mkChunk({ rows: { 12: '........---.....' } }),
  mkChunk({ rows: { 9: '....---.........', 12: '........---.....' } }),
  mkChunk({ floor: '#####.....######', rows: { 11: '.....---........' } }),
  mkChunk({ rows: { 14: '....^.....^.....' } }),
  mkChunk({ rows: { 14: '########........', 10: '...........CC...' } }),
  mkChunk({ rows: { 8: '.....---........', 11: '...........---..' } }),
  mkChunk({ floor: '####.......#####', rows: { 12: '.....---........' } }),
  mkChunk({ rows: { 10: '..---...........', 13: '..........---...' } }),
  mkChunk({ rows: { 10: '......CCC.......', 14: '....^....^....^.' } }),
  mkChunk({ rows: { 14: '............G...' } }),
];

const level3Chunks = [
  mkChunk({ rows: { 12: '...........CC...' } }),
  mkChunk({ rows: { 13: '.....?..B.......' } }),
  mkChunk({ floor: '#####.....######', rows: { 12: '.....-------....' } }),
  mkChunk({ rows: { 14: '.....^....^.....' } }),
  mkChunk({ rows: { 10: '...----.........', 13: '..........----..' } }),
  mkChunk({ rows: { 11: '......CCC.......' } }),
  mkChunk({ floor: '###.....########', rows: { 11: '...---..........' } }),
  mkChunk({ rows: { 14: '...^..^.^..^....' } }),
  mkChunk({ rows: { 9: '...CCCC.........', 13: '......?.........' } }),
  mkChunk({}),
  mkChunk({ rows: { 14: '...........G....' } }),
];

const RAW = [
  {
    id: 1,
    name: 'FASE 1 — COPACABANA',
    subtitle: 'Arrastão na areia: reage, parça!',
    theme: 'copacabana',
    chunks: level1Chunks,
    enemies: toEnemies([
      [1, 9, 14, 'bola'],
      [3, 6, 14, 'bola'],
      [5, 2, 14, 'arrastao'],
      [7, 9, 14, 'bola'],
      [8, 5, 14, 'arrastao'],
    ]),
  },
  {
    id: 2,
    name: 'FASE 2 — MORRO DO CANTAGALO',
    subtitle: 'Pivete arremessa, moto buzuna — desvia!',
    theme: 'morro',
    chunks: level2Chunks,
    enemies: toEnemies([
      [1, 9, 14, 'pivete'],
      [2, 8, 14, 'motoqueiro'],
      [3, 10, 14, 'pivete'],
      [5, 6, 6, 'pipa'],
      [6, 10, 8, 'pipa'],
      [7, 2, 14, 'pivete'],
      [8, 12, 14, 'motoqueiro'],
    ]),
  },
  {
    id: 3,
    name: 'FASE 3 — SAMBÓDROMO',
    subtitle: 'Bicheiro cospe rolha: derruba o patrão!',
    theme: 'sambodromo',
    chunks: level3Chunks,
    enemies: toEnemies([
      [1, 10, 14, 'bola'],
      [3, 2, 14, 'arrastao'],
      [5, 6, 14, 'motoqueiro'],
      [6, 9, 14, 'arrastao'],
      [8, 4, 14, 'bola'],
      [9, 8, 13, 'bicheiro'],
      [9, 13, 14, 'arrastao'],
    ]),
  },
];

export const LEVELS = RAW.map((l) => ({
  ...l,
  width: l.chunks.length * W,
  map: joinChunks(l.chunks, l.name),
}));

export const LEVEL_WIDTH_TILES = W;
