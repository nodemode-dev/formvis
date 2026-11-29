export const sameLibraryName = (a: string, b: string): boolean => a.normalize('NFC').toLowerCase() === b.normalize('NFC').toLowerCase();

export const libraryHas = (items: ReadonlyArray<{ name: string }>, name: string, own: string | null = null): boolean =>
  items.some((i) => sameLibraryName(i.name, name) && !(own !== null && sameLibraryName(i.name, own)));
