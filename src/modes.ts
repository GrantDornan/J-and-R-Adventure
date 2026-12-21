export const gameModes = {
  explore: { title: 'Josephine and Ramona Adventure', description: 'Free exploration with Ramona.' },
  crystal: { title: 'Crystal Peaks: A Junior Gemologist’s Adventure', description: 'Hunt for gems on and off the trail.' },
  math: { title: 'Pinecrest Math Quest', description: 'Follow the beacons and solve puzzles.' },
} as const;

export type GameMode = keyof typeof gameModes;
export const defaultMode: GameMode = 'explore';
