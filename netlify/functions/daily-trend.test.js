import assert from 'node:assert/strict';
import test from 'node:test';
import { calculatePriceLevels, normalizeOhlcCandles } from './daily-trend.js';

test('normalizes CoinGecko candles and calculates nearby observed levels', () => {
  const candles = normalizeOhlcCandles([
    [3000, 9, 11, 8, 10],
    [1000, 8, 10, 7, 9],
    [2000, 9, 13, 8, 12],
    [4000, 11, 12, 9, 10],
    [5000, 10, 11, 8, 9]
  ]);
  const levels = calculatePriceLevels(candles, 10);

  assert.deepEqual(candles.map((candle) => candle.timestamp), [1000, 2000, 3000, 4000, 5000]);
  assert.equal(levels.high24h, 13);
  assert.equal(levels.low24h, 7);
  assert.deepEqual(levels.support, [8, 7]);
  assert.deepEqual(levels.resistance, [12, 13]);
});

test('rejects malformed or insufficient OHLC data instead of publishing with guessed levels', () => {
  assert.throws(() => normalizeOhlcCandles([[1000, 10, 9, 8, 10]]), /invalid OHLC values/i);
  assert.throws(() => normalizeOhlcCandles([[1000, 10, 11, 9, 10]]), /too few candles/i);
});
