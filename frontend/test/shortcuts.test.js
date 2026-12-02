// Purpose: checks the global shortcuts (CON-79): "[" folds the sidebar, "?" lists all shortcuts, and neither fires while typing.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('"[" collapses or expands the sidebar and "?" opens the list', () => {
  assert.match(html, /e\.key==='\['\)\{e\.preventDefault\(\);store\.setCollapsed\(!store\.state\.collapsed\)/);
  assert.match(html, /e\.key==='\?'\)\{e\.preventDefault\(\);window\.Product\.open\('Keyboard shortcuts'/);
});
test('shortcuts stay quiet in text fields, with modifier keys and while a dialog is open', () => {
  assert.match(html, /e\.ctrlKey\|\|e\.metaKey\|\|e\.altKey\|\|e\.isComposing\|\|e\.target\.closest\('input,textarea,select,\[contenteditable\]'\)\|\|document\.querySelector\('dialog\[open\]'\)\)return;\s*if\(e\.key==='\['\)/);
});
test('the list names the calendar and report letters', () => {
  assert.match(html, /\['D W M','Calendar: day, week, month'\]/);
  assert.match(html, /\['D W Q S Y','Report: day, week, quarter, semester, year'\]/);
});
