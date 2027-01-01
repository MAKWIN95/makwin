import { expect, it } from 'vitest';
import { onlyChanged } from './only-changed';

it('saves only what was changed in the form', () => {
  expect(onlyChanged({ bio: 'a', website: 'x' }, { bio: 'b', website: 'x' })).toEqual({ bio: 'b' });
  expect(onlyChanged({ bio: 'a' }, { bio: '' })).toEqual({ bio: '' });
  expect(onlyChanged({ bio: 'a' }, { bio: 'a' })).toEqual({});
  expect(onlyChanged(null, { bio: 'a' })).toEqual({ bio: 'a' });
});
