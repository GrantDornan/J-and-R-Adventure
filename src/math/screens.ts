import { levels, subjects, type Level } from './problems';
import { loadHunt, type Hunt } from './progress';
import { stations, type MathStation } from './stations';

export const invitation = 'You solved all 16! Head to the mountain peak for your fireworks show.';
const dialog = (id: string, content: string, extra = '') => `
  <section id="${id}" class="screen modal-screen ${extra}" role="dialog" aria-modal="true" aria-labelledby="${id}-heading" hidden>
    <article class="quest-card">${content}</article>
  </section>`;
const heading = (id: string, title: string) => `<h2 id="${id}-heading">${title}</h2>`;
const back = '<button class="light-button" data-command="back">Back</button>';

const details = {
  1: 'Add two single-digit numbers. Choose from three answers.',
  2: 'Add two-digit numbers and subtract numbers under 20.',
  3: 'Subtract to get positive or negative answers. Multiply up to 5 × 5.',
  4: 'Decide whether each number sentence is true or false.',
};

export const mathScreens = [
  dialog('math-levels', `${heading('math-levels', 'Pinecrest Math Quest')}<p>Choose a level to explore.</p>
    <div class="level-list">${levels.map(level => `<button data-command="pick-level" value="${level}">
      <span class="level-number">${level}</span><span><strong>${subjects[level]}</strong><small>${details[level]}</small><small id="math-save-${level}"></small></span>
      <span aria-hidden="true">›</span></button>`).join('')}</div>${back}`),
  dialog('math-menu', `${heading('math-menu', 'Math Quest')}<p id="math-level-description"></p>
    <div class="menu-actions"><button class="primary" data-command="start-math"></button>
      <button data-command="new-math">New hunt</button>${back}</div>`),
  dialog('math-reset', `${heading('math-reset', 'Start a fresh hunt?')}<p id="math-reset-copy"></p>
    <div class="menu-actions"><button class="primary" data-command="back">Keep my hunt</button>
      <button data-command="reset-math">Start new hunt</button></div>`),
  dialog('math-question', `<header class="quest-band"><span id="question-level"></span><span id="question-count"></span></header>
    <div class="question-page"><p id="question-place"></p>${heading('math-question', '')}
    <div id="math-answers"></div><p id="math-feedback" role="status"></p>
    <button class="light-button" data-command="leave-question">Come back later</button></div>`, 'question-screen'),
  dialog('textbook', `<header class="book-header"><div><p id="book-progress"></p>${heading('textbook', 'Math Textbook')}</div>
    <button class="light-button" data-command="close-book">Close</button></header>
    <div id="math-pages" tabindex="0" role="region" aria-label="Solved problems"></div>`),
  `<section class="screen gem-celebration" id="math-cheer" aria-labelledby="math-cheer-heading" hidden>
    <h2 class="glass" id="math-cheer-heading">You solved it!</h2><button class="glass" data-command="skip-math-cheer">Skip celebration</button></section>`,
  dialog('summit-invite', `${heading('summit-invite', 'All 16 solved!')}<p>${invitation}</p>
    <button class="primary" data-command="to-summit">Find the peak</button>`),
  `<section class="screen lake-finale" id="fireworks" aria-label="Summit fireworks" hidden>
    <h2 class="glass">Summit Fireworks</h2><button class="glass" data-command="skip-fireworks">Skip show</button></section>`,
  dialog('math-complete', `${heading('math-complete', 'You did it!')}<p>Sixteen puzzles solved and a summit reached. Your answers are in your Math Textbook.</p>
    <button class="primary" data-command="end-math-show">Keep exploring</button>`),
].join('');

export class MathPages {
  constructor(private readonly root: HTMLElement) {}
  private get(id: string) { return this.root.querySelector<HTMLElement>('#' + id)!; }

  levels() {
    for (const level of levels) this.get('math-save-' + level).textContent = `Level ${level} · ${loadHunt(level)?.solved.size ?? 0} of 16 solved`;
  }

  menu(level: Level) {
    const hunt = loadHunt(level);
    this.get('math-menu-heading').textContent = `Level ${level} · ${subjects[level]}`;
    this.get('math-level-description').textContent = details[level];
    this.root.querySelector('[data-command="start-math"]')!.textContent = hunt ? 'Continue hunt' : 'Start hunt';
    this.root.querySelector<HTMLElement>('[data-command="new-math"]')!.hidden = !hunt;
    this.get('math-reset-copy').textContent = `Replace your Level ${level} textbook with 16 new questions?`;
  }

  question(hunt: Hunt, station: MathStation) {
    const problem = hunt.questions[station.id];
    this.get('question-level').textContent = `Math Quest · Level ${hunt.level}`;
    this.get('question-count').textContent = `${hunt.solved.size} of 16 solved`;
    this.get('question-place').textContent = station.landmark;
    this.get('math-question-heading').textContent = problem.prompt + (hunt.level === 4 ? '' : ' = ?');
    this.get('math-answers').replaceChildren(...problem.choices.map(choice => {
      const button = document.createElement('button');
      button.dataset.command = 'math-answer';
      button.value = button.textContent = choice;
      return button;
    }));
    this.get('math-feedback').textContent = '';
  }

  retry(choice: string) {
    this.get('math-feedback').textContent = 'Try again. Take your time!';
    for (const answer of this.get('math-answers').querySelectorAll('button')) answer.classList.toggle('retry', answer.value === choice);
  }

  count(hunt: Hunt) { this.get('math-count').textContent = `${hunt.solved.size}/16`; }

  book(hunt: Hunt) {
    this.get('book-progress').textContent = `Level ${hunt.level} · ${hunt.solved.size} of 16 solved`;
    const list = document.createElement('ol');
    for (const {id} of stations) {
      if (!hunt.solved.has(id)) continue;
      const problem = hunt.questions[id];
      const row = document.createElement('li');
      const check = document.createElement('b');
      check.textContent = '✓';
      check.setAttribute('aria-label', 'Solved');
      const line = document.createElement('span');
      line.textContent = problem.prompt + (hunt.level === 4 ? '' : ' = ' + problem.answer);
      if (hunt.level === 4) {
        const verdict = document.createElement('small');
        verdict.textContent = 'Correct answer: ' + problem.answer;
        line.append(verdict);
      }
      row.append(check, line);
      list.append(row);
    }
    const pages = this.get('math-pages');
    if (list.children.length) pages.replaceChildren(list);
    else pages.textContent = 'Follow a bright beacon. Your first solved problem goes here.';
    pages.scrollTop = 0;
  }

  guide(bearing?: number) {
    const el = this.get('summit-guide');
    el.hidden = bearing === undefined;
    if (bearing !== undefined) this.get('summit-arrow').style.transform = `rotate(${bearing}rad)`;
  }
}
