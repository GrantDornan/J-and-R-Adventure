import { stations } from './stations';

export const levels = [1, 2, 3, 4] as const;
export type Level = typeof levels[number];
export const subjects = { 1: 'Single-digit addition', 2: 'Add and subtract', 3: 'Subtract and multiply', 4: 'True or false' };
export interface Problem { prompt: string; choices: string[]; answer: string }
export const mathNumber = (value: number) => String(value).replace('-', '−');

function randomInt(min: number, max: number) { return min + Math.floor(Math.random() * (max - min + 1)); }
function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function arithmetic(count: number, op: '+' | '−' | '×', low: number, high: number, options: number, negative = false) {
  const pairs: [number, number][] = [];
  for (let a = low; a <= high; a++) {
    for (let b = low; b <= high; b++) {
      // For commutative operations a reversed pair is the same question.
      if (op === '−' ? (negative ? a >= b : a <= b) : b < a) continue;
      pairs.push([a, b]);
    }
  }
  return shuffle(pairs).slice(0, count).map(([a, b]): Problem => {
    if (op !== '−' && Math.random() < 0.5) [a, b] = [b, a];
    const value = op === '+' ? a + b : op === '×' ? a * b : a - b;
    const errors = shuffle([-2, -1, 1, 2, op === '+' && low === 10 ? 10 : 3, op === '×' ? a : 4]);
    const nearby = new Set(errors.map(delta => value + delta).filter(n => negative || n >= 0));
    nearby.delete(value);
    const wrong = [...nearby];
    if (negative) wrong.unshift(-value);
    const choices = [value, ...new Set(wrong)].slice(0, options).map(mathNumber);
    return { prompt: `${a} ${op} ${b}`, answer: mathNumber(value), choices: shuffle(choices) };
  });
}

function expression(value: number, expand: boolean) {
  if (!expand) return { text: String(value), result: value };
  const add = value > 0 && Math.random() < 0.5;
  const part = add ? randomInt(1, value) : randomInt(1, 4);
  const first = add ? value - part : value + part;
  return { text: `${first} ${add ? '+' : '−'} ${part}`, result: add ? first + part : first - part };
}

function comparisons(): Problem[] {
  const used = new Set<string>();
  const truthValues = shuffle(Array.from({ length: 16 }, (_, i) => i < 8));
  return truthValues.map((wantTrue, i) => {
    const relation = ['=', '<', '>'][i % 3];
    let prompt: string, verdict: boolean;
    do {
      const left = randomInt(4, 12);
      const delta = randomInt(1, 4);
      let right = left;
      if (relation === '=' && !wantTrue) right += Math.random() < 0.5 ? delta : -delta;
      if (relation !== '=') right += (relation === '<') === wantTrue ? delta : -delta;
      const a = expression(left, i % 4 >= 2);
      const b = expression(right, i % 4 === 1 || i % 4 === 3);
      verdict = relation === '=' ? a.result === b.result : relation === '<' ? a.result < b.result : a.result > b.result;
      prompt = `${a.text} ${relation} ${b.text}`;
    } while (used.has(prompt));
    used.add(prompt);
    return { prompt, answer: verdict ? 'True' : 'False', choices: ['True', 'False'] };
  });
}

export function generateProblems(level: Level): Record<string, Problem> {
  let problems: Problem[];
  switch (level) {
    case 1: problems = arithmetic(16, '+', 0, 9, 3); break;
    case 2: problems = [...arithmetic(8, '+', 10, 99, 4), ...arithmetic(8, '−', 0, 19, 4)]; break;
    case 3: problems = [...arithmetic(4, '−', 0, 19, 4), ...arithmetic(4, '−', 0, 19, 4, true), ...arithmetic(8, '×', 1, 5, 4)]; break;
    case 4: problems = comparisons(); break;
  }
  shuffle(problems);
  return Object.fromEntries(stations.map(({ id }, i) => [id, problems[i]]));
}
