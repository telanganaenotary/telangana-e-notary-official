import { describe, expect, it } from 'vitest';
import { findBannedWord } from '@/lib/domain/services/banned-words';

describe('findBannedWord', () => {
  it.each(['official channels', 'official website (opens the Government site)'])(
    'allows %j',
    (text) => {
      expect(findBannedWord(text)).toBeNull();
    },
  );

  it.each([
    'official website',
    'Official Portal',
    'govt approved',
    'Govt. approved',
    '100%',
    'best',
  ])('flags %j', (text) => {
    expect(findBannedWord(text)).not.toBeNull();
  });
});
