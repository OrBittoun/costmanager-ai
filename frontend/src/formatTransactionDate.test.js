import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatTransactionDate,
  parseTransactionDate,
} from './formatTransactionDate.js';

test('formats and parses dates with fixed two-digit day and month', () => {
  assert.equal(formatTransactionDate('2027-07-06'), '06/07/2027');
  assert.equal(parseTransactionDate('06/07/2027'), '2027-07-06');
});

test('rejects invalid calendar dates while accepting leap days', () => {
  assert.equal(parseTransactionDate('31/06/2027'), null);
  assert.equal(parseTransactionDate('29/02/2023'), null);
  assert.equal(parseTransactionDate('29/02/2024'), '2024-02-29');
});
