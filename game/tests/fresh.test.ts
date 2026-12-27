import { expect, test } from 'vitest';
import { isHardRefresh, wantsNew } from '../src/farm/fresh';

const key = (code: string, held = '') => ({ code, ctrlKey: held.includes('c'), shiftKey: held.includes('s'), metaKey: held.includes('m') });
test('a hard refresh is told apart from a normal one', () => {
  for (const k of [key('KeyR', 'cs'), key('KeyR', 'ms'), key('F5', 'c'), key('F5', 's')]) expect(isHardRefresh(k)).toBe(true);
  for (const k of [key('KeyR', 'c'), key('KeyR', 's'), key('KeyR'), key('F5'), key('KeyW', 'cs')]) expect(isHardRefresh(k)).toBe(false);
});
test('only a fresh note followed by a refresh starts a new farm', () => {
  expect(wantsNew('1000', 5000, 'reload')).toBe(true);
  expect(wantsNew(null, 5000, 'reload')).toBe(false);
  expect(wantsNew('1000', 90_000, 'reload')).toBe(false);
  expect(wantsNew('1000', 5000, 'navigate')).toBe(false);
});
