import assert from 'node:assert/strict';
import test from 'node:test';
import { optimize } from 'svgo';

test('SVGO inlines a class rule through the pinned selector dependencies', () => {
  const { data } = optimize('<svg xmlns="http://www.w3.org/2000/svg"><style>.kit { fill: red }</style><rect class="kit" width="9" height="8"/></svg>');
  assert.match(data, /fill:red/);
  assert.doesNotMatch(data, /<style|class=/);
});
