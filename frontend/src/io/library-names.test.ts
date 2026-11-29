import { describe, expect, it } from 'vitest';
import { libraryHas } from './library-names';

const items = [{ name: 'Poster' }, { name: 'Café' }];

describe('library names', () => {
  it('finds a project whose name differs only in letter case', () => {
    expect(libraryHas(items, 'poster')).toBe(true);
    expect(libraryHas(items, 'POSTER')).toBe(true);
    expect(libraryHas(items, 'Café')).toBe(true);
    expect(libraryHas(items, ' Poster ')).toBe(true);
    expect(libraryHas(items, 'Flyer')).toBe(false);
  });

  it('does not count the document\'s own library project', () => {
    expect(libraryHas(items, 'poster', 'Poster')).toBe(false);
    expect(libraryHas(items, 'café', 'Poster')).toBe(true);
  });
});
