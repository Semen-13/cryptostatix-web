import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRetryDelayMs,
  getVisibleTextLength,
  isReviewArticleAcceptable
} from '../netlify/functions/generate-seo.js';

test('review length counts visible text rather than HTML markup', () => {
  assert.equal(getVisibleTextLength(`<p>${'a'.repeat(2400)}</p>`), 2400);
});

test('review generation requires at least 2400 visible characters and a complete response', () => {
  assert.equal(isReviewArticleAcceptable(`<p>${'a'.repeat(2399)}</p>`, 'stop'), false);
  assert.equal(isReviewArticleAcceptable(`<p>${'a'.repeat(2400)}</p>`, 'stop'), true);
  assert.equal(isReviewArticleAcceptable(`<p>${'a'.repeat(2400)}</p>`, 'length'), false);
});

test('retry delays increase to a 10-second cap', () => {
  assert.deepEqual([1, 2, 3, 4].map(getRetryDelayMs), [2000, 5000, 10000, 10000]);
});
