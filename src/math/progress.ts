import { generateProblems, type Level, type Problem } from './problems';
import { stations } from './stations';

interface Assignment { run: string; questions: Record<string, Problem> }
export interface Hunt extends Assignment { level: Level; solved: Set<string>; watched: boolean }
const prefix = 'jra-math-v1:';
const memory = new Map<string, string>();

function read(key: string) {
  const fallback = memory.get(key);
  if (fallback !== undefined) return fallback;
  try { return localStorage.getItem(key); } catch { return undefined; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value); memory.delete(key); } catch { memory.set(key, value); }
}
function remove(key: string) {
  memory.delete(key);
  try { localStorage.removeItem(key); } catch { /* Session-only progress. */ }
}

const slot = (level: Level) => prefix + level;
const flag = (hunt: Hunt, name: string) => `${slot(hunt.level)}:${hunt.run}:${name}`;
export const mathSaveChanged = (key: string | null) => !key || key.startsWith(prefix);

export function loadHunt(level: Level): Hunt | undefined {
  try {
    const assignment: Assignment = JSON.parse(read(slot(level)) ?? 'null');
    if (!assignment || typeof assignment.run !== 'string' || !stations.every(({ id }) => {
      const q = assignment.questions?.[id];
      return typeof q?.prompt === 'string' && typeof q.answer === 'string' && Array.isArray(q.choices)
        && q.choices.includes(q.answer) && q.choices.every(choice => typeof choice === 'string');
    })) return;
    const hunt: Hunt = { ...assignment, level, solved: new Set(), watched: false };
    for (const { id } of stations) if (read(flag(hunt, id))) hunt.solved.add(id);
    hunt.watched = read(flag(hunt, 'show')) === '1';
    return hunt;
  } catch { return; }
}

export function newHunt(level: Level) {
  const previous = loadHunt(level);
  const assignment = { run: crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2), questions: generateProblems(level) };
  write(slot(level), JSON.stringify(assignment));
  if (previous) for (const key of [...stations.map(s => s.id), 'show']) remove(flag(previous, key));
  return { ...assignment, level, solved: new Set<string>(), watched: false };
}

export function recordSolution(hunt: Hunt, id: string) {
  if (hunt.solved.has(id)) return;
  hunt.solved.add(id);
  write(flag(hunt, id), '1');
}

export function recordShow(hunt: Hunt) {
  hunt.watched = true;
  write(flag(hunt, 'show'), '1');
}
