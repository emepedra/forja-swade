// Protótipo offline isolado. NÃO importar na UI/ponte, nem usar para autorizar mapa.
// Só reconhece a representação estreita observada em FG 5.1.20.
// Cada rejeição é fechada: jamais devolve uma máscara parcial.
export const LIMITS = Object.freeze({
  maxBytes: 16 * 1024,
  maxVertices: 256,
  maxAbsCoordinate: 1_000_000,
  maxFractionDigits: 6,
});
const SCALE = 10n ** BigInt(LIMITS.maxFractionDigits);
const MAX_COORD = BigInt(LIMITS.maxAbsCoordinate) * SCALE;
const DECIMAL = /^-?(?:\d{1,7}(?:\.\d{1,6})?|\.\d{1,6})$/;
const rejected = (code) => ({ ok: false, code, renderAuthorized: false });

// BigInt mantém a geometria EXATA nas casas decimais aceitas, sem epsilon ou
// arredondar pontos quase colineares em um dos dois lados de uma parede.
function coordinate(text) {
  if (!DECIMAL.test(text)) return null;
  const negative = text.startsWith('-');
  const [whole, fraction = ''] = (negative ? text.slice(1) : text).split('.');
  const fixed =
    BigInt(whole || '0') * SCALE + BigInt(fraction.padEnd(LIMITS.maxFractionDigits, '0'));
  if (fixed > MAX_COORD) return null;
  return negative ? -fixed : fixed;
}
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const between = (n, a, b) => n >= (a < b ? a : b) && n <= (a > b ? a : b);
const onSegment = (a, b, p) =>
  cross(a, b, p) === 0n && between(p.x, a.x, b.x) && between(p.y, a.y, b.y);
const sign = (n) => (n > 0n ? 1 : n < 0n ? -1 : 0);
function intersect(a, b, c, d) {
  const abC = cross(a, b, c),
    abD = cross(a, b, d),
    cdA = cross(c, d, a),
    cdB = cross(c, d, b);
  if (onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b))
    return true;
  return sign(abC) * sign(abD) < 0 && sign(cdA) * sign(cdB) < 0;
}
function simpleRing(points) {
  const n = points.length;
  const seen = new Set();
  let area2 = 0n;
  for (let i = 0; i < n; i++) {
    const a = points[i],
      b = points[(i + 1) % n],
      c = points[(i + 2) % n];
    const key = a.x + ',' + a.y;
    if (seen.has(key)) return false;
    seen.add(key);
    area2 += a.x * b.y - a.y * b.x;
    // Segmentos consecutivos podem ser colineares em avanço; não podem voltar
    // sobre o segmento anterior nem sobrepor-se.
    const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
    if (cross(a, b, c) === 0n && dot <= 0n) return false;
  }
  if (area2 === 0n) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue; // vizinhos compartilham um vértice
      if (intersect(points[i], points[(i + 1) % n], points[j], points[(j + 1) % n])) return false;
    }
  }
  return true;
}
export function parseFOW(raw) {
  if (typeof raw !== 'string') return rejected('TYPE');
  // A gramática é ASCII; toda entrada não ASCII será recusada, e o teto em
  // code units impede custos excessivos antes de fazer split/regex/BigInt.
  if (raw.length > LIMITS.maxBytes) return rejected('TOO_LONG');
  if (raw === '')
    return { ok: true, kind: 'empty', points: [], bounds: null, renderAuthorized: false };
  if (!raw.endsWith('|')) return rejected('MISSING_TERMINATOR');
  const body = raw.slice(0, -1);
  if (!body) return rejected('EMPTY_PATH');
  if (body.includes('|')) return rejected('MULTIPLE_PATHS');
  const fields = body.split(',');
  if (fields.length % 2 || fields.length < 6) return rejected('PAIR_COUNT');
  if (fields.length / 2 > LIMITS.maxVertices) return rejected('TOO_MANY_VERTICES');
  const exact = [];
  for (let i = 0; i < fields.length; i += 2) {
    const x = coordinate(fields[i]),
      y = coordinate(fields[i + 1]);
    if (x === null || y === null) return rejected('COORDINATE');
    exact.push({ x, y });
  }
  if (!simpleRing(exact)) return rejected('AMBIGUOUS_RING');
  const points = exact.map(({ x, y }) => ({
    x: Number(x) / Number(SCALE),
    y: Number(y) / Number(SCALE),
  }));
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  return {
    ok: true,
    kind: 'single-path-candidate',
    points,
    bounds: {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    },
    renderAuthorized: false,
  };
}
