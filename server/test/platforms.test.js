'use strict';
// Run: node --test server/test/platforms.test.js
// Checks the platform list: every entry has a purpose and cost text, "set up" follows the settings, and no secret value leaks.
const test = require('node:test');
const assert = require('node:assert/strict');
const { platforms } = require('../platforms');

test('every platform says what it is for and where to look at the bill', () => {
  for (const p of platforms({})) {
    assert.ok(p.name && p.what && p.billing.startsWith('https://'), p.name);
  }
});
test('"set up" follows the server settings and never shows their values', () => {
  const list = platforms({ ANTHROPIC_API_KEY: 'sk-secret-value' });
  assert.equal(list.find((p) => p.name.startsWith('Anthropic')).configured, true);
  assert.equal(list.find((p) => p.name === 'Cartesia').configured, false);
  assert.doesNotMatch(JSON.stringify(list), /sk-secret-value/);
});
test('an unknown cost is null, never a made-up number', () => {
  assert.equal(platforms({}).find((p) => p.name === 'Telnyx').cost, null);
});
