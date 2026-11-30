const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

test('the measured map picker sheet stays out of normal layout flow', () => {
  const screen = readFileSync(join(__dirname, '../src/presentation/screens/MapDestinationScreen.tsx'), 'utf8');
  const sheet = screen.match(/<(View|GlassSurface)\b([^<]*?)onLayout=\{\(event\) => setCardHeight\(/);
  assert.ok(sheet, 'Find the element that measures the sheet height');
  if (sheet[1] === 'View') assert.match(sheet[2], /className="[^"]*\babsolute\b/);
  else assert.match(sheet[2], /\bposition:\s*['"]absolute['"]/);
});
