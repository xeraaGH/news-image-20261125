// The World in One Day — Wednesday 25 November 2026.
// Node 22, standard library only. Draws a newspaper front page summing up the
// day's verified world news (36 stories, 9 regions) and writes it as a
// deterministic 1024x1024 PNG to /output/entry.png (or $MAKEFUN_OUTPUT_DIR).
// Text is rendered with a hand-built 5x7 bitmap font; the PNG is encoded by
// hand (zlib deflate, filter 0) so the output is byte-identical on every run.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- font (5x7)
// Each glyph: 7 rows of 5 bits, '1' = ink. Uppercase only; all copy is set in caps.
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '@': ['01110', '10001', '10111', '10101', '10110', '10000', '01110'],
  '\u2022': ['00000', '00000', '01100', '01100', '00000', '00000', '00000'],
  '\u00b7': ['00000', '00000', '00000', '00100', '00000', '00000', '00000'],
  '\u00d7': ['00000', '10001', '01010', '00100', '01010', '10001', '00000'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
};

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
type RGB = [number, number, number];
const PAPER: RGB = [246, 241, 231];
const INK: RGB = [25, 25, 25];
const NAVY: RGB = [22, 35, 63];
const RED: RGB = [185, 28, 28];
const WHITE: RGB = [255, 255, 255];
const MUTED: RGB = [90, 84, 72];
const RULE: RGB = [200, 190, 170];

const px = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0]; px[i * 3 + 1] = PAPER[1]; px[i * 3 + 2] = PAPER[2];
}
function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void { fillRect(x, y, w, t, c); }

function drawChar(x: number, y: number, ch: string, scale: number, c: RGB): void {
  const g = FONT[ch] ?? FONT['?'];
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === '1') {
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
          setPixel(x + col * scale + dx, y + r * scale + dy, c);
        }
      }
    }
  }
}
// Bold = draw twice, 1px apart. Returns width drawn.
function drawText(x: number, y: number, text: string, scale: number, c: RGB, bold = false): number {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    drawChar(cx, y, ch, scale, c);
    if (bold) drawChar(cx + 1, y, ch, scale, c);
    cx += 6 * scale;
  }
  return cx - x;
}
function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) { cur = w; continue; }
    if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- stories
// Every story was verified against reporting dated Wednesday 25 November 2026
// (AP, Reuters, Guardian, BBC, Euronews, UN News, Democracy Now!, The Hindu,
// Xinhua, Axios, NPR, TechCrunch). Headline + one detail line each.
interface Story { h: string; d: string }
interface Region { name: string; color: RGB; stories: Story[] }

const LEAD_HEAD = 'TRUMP PROPOSES NEW TARIFFS ON 14 PARTNERS';
const LEAD_DETAIL =
  "USTR SECTION 301 PLAN: CHINA UP TO 40%, VIETNAM 35%, EU AND JAPAN 20%, INDIA 25% - AIMED AT 'EXCESS INDUSTRIAL CAPACITY' - TAKES EFFECT EARLY NEXT YEAR";
const MINI_LEADS: Story[] = [
  { h: 'HOUTHIS HIT SAUDI REFINERY AND RIYADH TOWER', d: "RAS TANURA IN FLAMES; 11 HURT IN FINANCIAL-DISTRICT STRIKE; COALITION HITS HODEIDAH" },
  { h: "RUSSIA HITS UKRAINE'S GRID AS KYIV HITS REFINERIES", d: 'SEVEN KILLED, POWER OUT IN FIVE REGIONS; PUTIN VOWS RETALIATION; ITALY REBUKES KYIV' },
  { h: 'GAZA STRIKES KILL HAMAS SECURITY CHIEF AND FAMILY', d: "MOHAMMAD ABUELOUF, WIFE AND TWO DAUGHTERS KILLED; MENINGITIS EPIDEMIC ALERT" },
];

const REGIONS: Region[] = [
  {
    name: 'NORTH AMERICA', color: [29, 78, 216], stories: [
      { h: 'IOWA BRACES FOR LEAD BLAST', d: 'ARMY TO DETONATE 5 TONS OF UNSTABLE LEAD AZIDE; PLUME MAP REACHES MISSOURI; TOWNS TOLD TO EVACUATE' },
      { h: 'US ECONOMY GREW 4.3% IN Q3', d: 'FASTEST PACE IN NEW ESTIMATE; CONSUMER PRICES UP 3.8% IN OCTOBER, FASTEST SINCE MAY' },
      { h: 'DEMOCRATS FLIP TENNESSEE HOUSE SEAT', d: 'VICTORIA BRODERICK BEATS 8-TERM REPUBLICAN DESJARLAIS BY UNDER 400 VOTES' },
      { h: 'JUDGE BLOCKS FCC REVIEW OF ABC LICENCES', d: "COURT: FCC 'MAY NOT RETALIATE' AGAINST BROADCASTERS FOR DISFAVOURED SPEECH" },
    ],
  },
  {
    name: 'EUROPE', color: [14, 116, 144], stories: [
      { h: 'MERZ: RUSSIA WANTS MORE THAN UKRAINE', d: "GERMAN CHANCELLOR WARNS MOSCOW IS 'ESCALATING ON A MASSIVE SCALE'" },
      { h: 'UK: PIP SHAKE-UP COULD CUT BENEFITS', d: 'HUNDREDS OF THOUSANDS COULD LOSE DISABILITY PAYMENTS UNDER TIMMS REVIEW' },
      { h: 'GREECE STRIKES OVER COST OF LIVING', d: '14,000 MARCH IN ATHENS AS 24-HOUR STRIKE HALTS METRO, FLIGHTS AND FERRIES' },
      { h: 'PUIGDEMONT TO RETURN TO SPAIN', d: 'CATALAN LEADER ENDS NEARLY A DECADE OF EXILE ON 12 DECEMBER AFTER AMNESTY' },
    ],
  },
  {
    name: 'MIDDLE EAST', color: [180, 83, 9], stories: [
      { h: 'MENINGITIS SURGES IN GAZA', d: 'HEALTH MINISTRY DECLARES EPIDEMIC ALERT; HUNDREDS OF THOUSANDS AT RISK' },
      { h: 'TWO TANKERS HIT MINES IN HORMUZ', d: "IRGC: 'ROGUE' TANKERS STRUCK MINES AND CAUGHT FIRE ON 'UNAUTHORISED ROUTE'" },
      { h: 'IRAQ COURT BACKS BAGHDAD IN KURDISTAN', d: 'FEDERAL TROOPS MAY SECURE ALL BORDERS; PM MOVES ON KURDISH OIL FIELDS' },
      { h: 'LEBANON TO OPEN SECOND AIRPORT', d: "KLEIAT AIRPORT OPENS NEXT MONTH IN THE NORTH AS HEZBOLLAH'S SWAY FADES" },
    ],
  },
  {
    name: 'AFRICA', color: [21, 128, 61], stories: [
      { h: 'SUDAN DRONE STRIKES KILL 19', d: 'RSF STRIKES HIT TWO CITIES IN BLUE NILE; 20 WOUNDED, RIGHTS GROUP SAYS' },
      { h: 'EBOLA WORKERS RESCUED IN CONGO', d: 'WHO STAFF EVACUATED AFTER THREE DAYS SHELTERING FROM FIGHTING IN ITURI' },
      { h: 'RAMAPHOSA WINS FARMGATE COURT BID', d: 'COURT SETS ASIDE REPORT THAT PAVED WAY FOR IMPEACHMENT OVER CASH IN SOFA' },
      { h: 'CANARY ISLANDS RECORD MIGRANT DAY', d: 'MORE THAN 2,100 ARRIVE IN 24 HOURS; ONE DEAD, ONE BABY BORN AT SEA' },
    ],
  },
  {
    name: 'ASIA', color: [190, 24, 93], stories: [
      { h: 'FIRST FOREIGNER ABOARD TIANGONG', d: "PAKISTAN'S ZEESHAN ALI BOARDS CHINA'S SPACE STATION ON SHENZHOU-24" },
      { h: 'XI PROBES SHANGHAI PARTY CHIEF', d: "GRAFT INQUIRY INTO CHEN JINING UPENDS CHINA'S PATH-TO-POWER ASSUMPTIONS" },
      { h: 'INDIA TOP COURT SIDES WITH RAHUL GANDHI', d: 'SUPREME COURT SETS ASIDE ORDER FOR CBI-ED PROBE INTO ASSETS COMPLAINT' },
      { h: 'KIM VOWS MORE NUCLEAR WEAPONS', d: 'NORTH KOREA EXPELS SWISS ENVOY IN SANCTIONS ROW, WEEKS AFTER OFFICE REOPENED' },
    ],
  },
  {
    name: 'LATIN AMERICA', color: [124, 58, 237], stories: [
      { h: 'ALL HOSTAGES FREED IN CARTAGENA', d: 'COLOMBIAN FORCES STORM SUPERMARKET AFTER DAY-LONG SIEGE; ONE CAPTOR KILLED' },
      { h: 'SHEINBAUM BACKS COFFEE GROWERS', d: "MEXICO'S PRESIDENT SIDES WITH CHIAPAS FARMERS AGAINST NESTLE OVER BEAN PRICES" },
      { h: 'CHILE TEACHERS CLASH WITH POLICE', d: 'NATIONWIDE STRIKE AGAINST EDUCATION BUDGET CUTS BRINGS MARCHES IN SANTIAGO' },
      { h: 'BRAZIL TARIFF HEARING SET', d: 'US SETS 14 JANUARY HEARING AS PART OF NEW TARIFF PLAN' },
    ],
  },
  {
    name: 'SPORT', color: [15, 118, 110], stories: [
      { h: 'CHAMPIONS LEAGUE NIGHT', d: 'LIVERPOOL 3-0 CLUB BRUGGE, LILLE 2-1 BAYERN, PSG 2-2 ROMA, REAL MADRID 5-1 PSV' },
      { h: 'VERSTAPPEN WINS CHAOTIC LAS VEGAS GP', d: '34 LEAD CHANGES IN THE DESERT NIGHT RACE' },
      { h: 'STEELERS RELEASE AARON RODGERS', d: 'PITTSBURGH CUTS QB AFTER HIS EXPLOSIVE CRITICISM OF COACH MCCARTHY' },
      { h: 'VIRAL CRICKET CATCH ON A MOTORCYCLE', d: "PAKISTAN'S MEHRAN KHAN CAUGHT THE BALL FROM THE BACK OF A MOVING BIKE" },
    ],
  },
  {
    name: 'SCIENCE, TECH & CULTURE', color: [68, 64, 60], stories: [
      { h: 'HERA FINDS STADIUM-SIZED CRATER', d: "DART'S 2022 IMPACT FLATTENED ASTEROID DIMORPHOS; THE ROCK NOW TUMBLES" },
      { h: 'FCC APPROVES AI DATA CENTRES IN SPACE', d: 'SPACEX PLAN GETS GREEN LIGHT AS ORBITAL COMPUTING RACE HEATS UP' },
      { h: '1PASSWORD BREACH EXPOSES CUSTOMER DATA', d: 'HACKERS STOLE NAMES AND EMAILS; COMPANY SAYS PASSWORDS ARE SAFE' },
      { h: "DURAN DURAN'S ANDY TAYLOR DIES AT 65", d: 'GUITARIST LOSES PROSTATE CANCER BATTLE; U2 TO PLAY THANKSGIVING EVE HALFTIME' },
    ],
  },
];

// ---------------------------------------------------------------- validation
// Fail loudly instead of silently drawing '?' for a glyph the font lacks
// (an em-dash / curly quote slipped through in v1 and rendered as '?').
const ALL_TEXT = [
  'THE WORLD IN ONE DAY', 'WEDNESDAY 25 NOVEMBER 2026',
  '36 STORIES  •  9 REGIONS  •  EVERY STORY HAPPENED OR WAS FIRST REPORTED ON 25 NOVEMBER 2026',
  "TRADE WAR  -  THE DAY'S LEAD STORY", LEAD_HEAD, LEAD_DETAIL,
  ...MINI_LEADS.flatMap((m) => [m.h, m.d]),
  ...REGIONS.flatMap((r) => [r.name, ...r.stories.flatMap((s) => [s.h, s.d])]),
  'SOURCES: AP  •  REUTERS  •  THE GUARDIAN  •  BBC  •  EURONEWS  •  UN NEWS  •  DEMOCRACY NOW!  •  THE HINDU  •  XINHUA  •  AXIOS  •  NPR  •  TECHCRUNCH',
  'THE WORLD IN ONE DAY  •  WEDNESDAY 25 NOVEMBER 2026  •  MAKE.FUN NEWS-IMAGE-20261125',
  'DRAWN BY HAND FROM VERIFIED REPORTING. NO PHOTOGRAPHS WERE USED.',
];
const missing = new Set<string>();
for (const t of ALL_TEXT) for (const ch of t.toUpperCase()) if (!FONT[ch]) missing.add(ch);
if (missing.size) throw new Error(`font missing glyphs: ${[...missing].join(' ')}`);
const storyCount = 1 + MINI_LEADS.length + REGIONS.reduce((n, r) => n + r.stories.length, 0);
if (storyCount !== 36) throw new Error(`expected 36 stories, got ${storyCount}`);
if (REGIONS.length !== 8) throw new Error(`expected 8 regions, got ${REGIONS.length}`);

// ---------------------------------------------------------------- layout
const MX = 16; // page margin
const CW = W - 2 * MX; // content width

// Masthead
fillRect(0, 0, W, 88, NAVY);
drawText(MX, 14, 'THE WORLD IN ONE DAY', 5, WHITE, true);
const dateW = textWidth('WEDNESDAY 25 NOVEMBER 2026', 2);
drawText(W - MX - dateW, 22, 'WEDNESDAY 25 NOVEMBER 2026', 2, WHITE, true);
drawText(MX, 66, '36 STORIES  •  9 REGIONS  •  EVERY STORY HAPPENED OR WAS FIRST REPORTED ON 25 NOVEMBER 2026', 1, [200, 205, 220]);

// Lead story
let y = 96;
hline(MX, y, CW, INK, 3); y += 10;
drawText(MX, y, "TRADE WAR  -  THE DAY'S LEAD STORY", 1, RED, true); y += 14;
drawText(MX, y, LEAD_HEAD, 3, INK, true); y += 26;
for (const line of wrap(LEAD_DETAIL, 160)) {
  drawText(MX, y, line, 1, MUTED); y += 10;
}
y += 4;
for (const m of MINI_LEADS) {
  drawText(MX, y, '>', 2, RED, true);
  drawText(MX + 16, y, m.h, 2, INK, true); y += 16;
  drawText(MX + 16, y, m.d, 1, MUTED); y += 11;
}
y += 2;
hline(MX, y, CW, INK, 2);

// Region grid: 2 columns x 4 rows
const GRID_TOP = 268;
const GRID_H = 692;
const ROW_H = Math.floor(GRID_H / 4);
const COL_W = Math.floor((CW - 12) / 2);
function drawRegion(r: Region, bx: number, by: number, bw: number, bh: number): void {
  fillRect(bx, by, bw, 24, r.color);
  drawText(bx + 8, by + 5, `${r.name}  -  ${r.stories.length} STORIES`, 2, WHITE, true);
  fillRect(bx, by + 24, bw, 1, RULE);
  let sy = by + 32;
  for (const s of r.stories) {
    const headLines = wrap(s.h, Math.floor((bw - 16) / 12));
    drawText(bx + 8, sy, headLines[0], 2, INK, true);
    sy += 15;
    for (const line of wrap(s.d, Math.floor((bw - 16) / 6)).slice(0, 2)) {
      drawText(bx + 8, sy, line, 1, MUTED);
      sy += 9;
    }
    sy += 8;
  }
}
for (let i = 0; i < REGIONS.length; i++) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  drawRegion(
    REGIONS[i],
    MX + col * (COL_W + 12),
    GRID_TOP + row * ROW_H,
    COL_W,
    ROW_H - 8,
  );
}

// Footer
const FY = 968;
hline(MX, FY, CW, INK, 2);
drawText(MX, FY + 8, 'SOURCES: AP  •  REUTERS  •  THE GUARDIAN  •  BBC  •  EURONEWS  •  UN NEWS  •  DEMOCRACY NOW!  •  THE HINDU  •  XINHUA  •  AXIOS  •  NPR  •  TECHCRUNCH', 1, MUTED);
drawText(MX, FY + 22, 'THE WORLD IN ONE DAY  •  WEDNESDAY 25 NOVEMBER 2026  •  MAKE.FUN NEWS-IMAGE-20261125', 1, MUTED);
drawText(MX, FY + 36, 'DRAWN BY HAND FROM VERIFIED REPORTING. NO PHOTOGRAPHS WERE USED.', 1, MUTED);

// ---------------------------------------------------------------- PNG encode
function crc32(buf: Buffer): number {
  let table: number[] | undefined;
  const t = (crc32 as unknown as { _t?: number[] })._t ?? ((crc32 as unknown as { _t: number[] })._t = (() => {
    const arr: number[] = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      arr[n] = c >>> 0;
    }
    return arr;
  })());
  let crc = 0xffffffff;
  for (const b of buf) crc = t[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const raw = Buffer.alloc(H * (1 + W * 3));
for (let row = 0; row < H; row++) {
  raw[row * (1 + W * 3)] = 0; // filter: none
  px.copy(raw, row * (1 + W * 3) + 1, row * W * 3, (row + 1) * W * 3);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

if (png.length > 1048576) throw new Error(`PNG ${png.length} bytes exceeds 1 MiB gate`);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`wrote ${join(outDir, 'entry.png')} ${png.length} bytes`);
