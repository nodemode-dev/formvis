const absent = (): never => { throw new Error('The vector editor is in the full app, not in this demo.'); };

export const paintArtwork = (): Promise<never> => Promise.reject(new Error('The vector editor is in the full app, not in this demo.'));
export const editArtwork = absent;
export const artworkFromProject = absent;
export const artworkFromShape = absent;
export const projectFromArtwork = absent;
