export const sameLibraryName = (a: string, b: string): boolean => a.trim().normalize('NFC').toLowerCase() === b.trim().normalize('NFC').toLowerCase();

export const libraryHas = (items: ReadonlyArray<{ name: string }>, name: string, own: string | null = null): boolean =>
  items.some((i) => sameLibraryName(i.name, name) && !(own !== null && sameLibraryName(i.name, own)));
