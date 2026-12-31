import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFOW, LIMITS } from './fow-parser.mjs';

// Strings literais do mapa descartável de 700x500, centrado na origem (FG 5.1.20).
const samples = [
  '-2.1,-249,-2.1,247,0.3,250.9,-350.9,250.9,-350.9,-250.9,-.7,-250.9|',
  '-2.1,-249,-2.1,247,-1.8,247.2,7.1,250.9,-350.9,250.9,-350.9,-250.9,-.7,-250.9|',
  '350.9,250.9,-12.5,250.9,-1.9,247.1,-1.9,-249,-2.8,-250.9,350.9,-250.9|',
  '-2.1,-249,-2.1,247,0.7,250.9,-350.9,250.9,-350.9,-250.9,-1.3,-250.9|',
];
test('aceita as quatro formas da prova física: coordenadas centradas e -.7', () => {
  const got = samples.map(parseFOW);
  assert.ok(got.every((r) => r.ok));
  assert.deepEqual(
    got.map((r) => r.points.length),
    [6, 7, 6, 6],
  );
  assert.deepEqual(got[0].points.at(-1), { x: -0.7, y: -250.9 });
  assert.deepEqual(got[0].bounds, { minX: -350.9, maxX: 0.3, minY: -250.9, maxY: 250.9 });
  assert.deepEqual(got[2].bounds, { minX: -12.5, maxX: 350.9, minY: -250.9, maxY: 250.9 });
  assert.ok(got.every((r) => r.renderAuthorized === false));
});
test('vazio é ausência de paths, nunca visão liberada', () => {
  const r = parseFOW('');
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'empty');
  assert.deepEqual(r.points, []);
  assert.equal(r.bounds, null);
  assert.equal(r.renderAuthorized, false);
});
test('fim | obrigatório, sem separador duplicado nem paths múltiplos', () => {
  for (const input of [
    samples[0].slice(0, -1),
    '|',
    '||',
    samples[0] + samples[1],
    samples[0] + '|',
    samples[0] + 'garbage',
    '|' + samples[0],
  ])
    assert.equal(parseFOW(input).ok, false, input);
  assert.equal(parseFOW(samples[0] + samples[1]).code, 'MULTIPLE_PATHS');
});
test('números estritamente decimais, sem parseFloat parcial ou coerção', () => {
  for (const bad of [
    '',
    '1x',
    '+1',
    '1e2',
    'Infinity',
    'NaN',
    '1.',
    '-',
    ' 1',
    '1 ',
    '0x10',
    '1\n',
    '1.2.3',
    '−1',
  ])
    assert.equal(parseFOW('0,0,2,0,2,' + bad + '|').ok, false, bad);
  for (const input of [null, 1, undefined, {}, [], new String(samples[0])])
    assert.equal(parseFOW(input).ok, false);
  const r = parseFOW('0,0,2,0,0,.7|');
  assert.ok(r.ok);
  assert.equal(r.points[2].y, 0.7);
});
test('par inválido ou polígono impossível falha fechado', () => {
  for (const input of [
    '1,2,3,4,5|',
    '1,2,3,4|',
    '0,0,1,1,2,2|',
    '0,0,1,0,1,0|',
    '0,0,2,2,0,2,2,0|',
    '0,0,2,0,2,2,0,0|',
    '0,0,2,0,1,0,2,2,0,2|',
  ])
    assert.equal(parseFOW(input).ok, false, input);
});
test('limites evitam números extremos, entradas gigantes e custo quadrático sem teto', () => {
  for (const v of ['1000001', '-1000001', '1000000.000001', '0.1234567', '9999999999999999'])
    assert.equal(parseFOW('0,0,1,1,' + v + ',0|').ok, false, v);
  assert.ok(parseFOW('0,0,1000000,0,0,0.000001|').ok);
  assert.equal(parseFOW('1'.repeat(LIMITS.maxBytes + 1) + '|').code, 'TOO_LONG');
  const large =
    Array.from({ length: LIMITS.maxVertices + 1 }, (_, i) => i + ',' + i * i).join(',') + '|';
  assert.equal(parseFOW(large).code, 'TOO_MANY_VERTICES');
});
test('o retorno de uma rejeição nunca carrega pontos parciais ou autoriza renderização', () => {
  for (const bad of [samples[0].slice(0, -2), samples[0] + '|', '0,0,3,0,0,oops|']) {
    const r = parseFOW(bad);
    assert.equal(r.ok, false);
    assert.equal(Object.hasOwn(r, 'points'), false);
    assert.equal(r.renderAuthorized, false);
  }
});
