const assert = require('node:assert/strict');
const { test } = require('node:test');
const { colors } = require('../src/presentation/theme/colors');

test('shared palette matches the passenger Figma foundations', () => {
  assert.deepEqual(
    { obsidian: colors.obsidian, gold: colors.gold, platinum: colors.platinum, ash: colors.ash, charcoal: colors.charcoal, surface: colors.surface, field: colors.field },
    { obsidian: '#0A090C', gold: '#DFBE6A', platinum: '#F1F2F6', ash: '#9CA1B5', charcoal: '#2E2B38', surface: '#16141C', field: '#211E29' },
  );
});

test('the existing danger state remains available', () => {
  assert.equal(colors.danger, '#F87171');
});
