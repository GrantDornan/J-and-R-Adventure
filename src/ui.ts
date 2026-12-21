import type { Controls, Device } from './input';
import type { AdventureAudio, Channel } from './audio';
import { GemJournal, gemScreens } from './gems/journal';
import { MathPages, mathScreens } from './math/screens';
import { defaultMode, gameModes, type GameMode } from './modes';

export type Command = 'play' | 'skip' | 'explore' | 'pause' | 'resume' | 'replay' | 'return' | 'guide' | 'back' | 'sound'
  | 'journal' | 'close-journal' | 'skip-celebration' | 'dismiss-discovery' | 'crystal-menu' | 'play-crystal'
  | 'new-crystal' | 'reset-crystal' | 'main-menu' | 'finish-finale' | 'close-finale'
  | 'math-levels' | 'pick-level' | 'start-math' | 'new-math' | 'reset-math' | 'math-answer' | 'leave-question'
  | 'textbook' | 'close-book' | 'skip-math-cheer' | 'to-summit' | 'skip-fireworks' | 'end-math-show';
export type Screen = 'loading' | 'error' | 'title' | 'intro' | 'playing' | 'paused' | 'guide' | 'sound'
  | 'celebrating' | 'discovery' | 'journal' | 'crystal-menu' | 'reset-crystal' | 'finale' | 'finale-complete'
  | 'math-levels' | 'math-menu' | 'math-reset' | 'math-question' | 'math-cheer' | 'textbook' | 'summit-invite' | 'fireworks' | 'math-complete';

const controls = [
  ['Move', 'W A S D', 'Left stick', 'Thumbstick'],
  ['Run', 'Hold Shift', 'Tilt fully', 'Push fully'],
  ['Look', 'Drag or arrow keys', 'Right stick', 'Drag right side'],
  ['Jump', 'Space', 'Bottom face (B)', 'Jump'],
  ['Trick', 'F', 'Left face (Y)', 'Trick'],
  ['Gem journal', 'J', 'Top face (X)', 'Gem button'],
  ['Math Textbook', 'J', 'Top face (X)', 'Book button'],
  ['Pause', 'Esc', '+ / Start', 'Pause'],
  ['Menus', 'Tab, then Enter', 'D-pad, then bottom face', 'Tap a button'],
];

function $<E extends HTMLElement = HTMLElement>(root: ParentNode, id: string) {
  return root.querySelector<E>(`#${id}`)!;
}

export class Interface {
  readonly stick: HTMLElement;
  readonly knob: HTMLElement;
  readonly jump: HTMLElement;
  readonly trick: HTMLElement;
  readonly gems: GemJournal;
  readonly math: MathPages;
  private current: Screen = 'loading';
  private lastDevice?: Device;
  private lastPlace = '';
  private hintUntil = 0;
  private controllerMenu = false;

  constructor(private root: HTMLElement, private audio: AdventureAudio, onCommand: (command: Command, value?: string) => void) {
    root.innerHTML = `
      <div class="screen title-screen" id="title">
        <header class="title-top">
          <div class="trail-brand"><span class="mountain-mark" aria-hidden="true"><i></i></span><span>Pinecrest Trails</span></div>
          <button class="glass guide-button" data-command="guide"><span class="info-icon" aria-hidden="true">i</span> Controls</button>
        </header>
        <section class="title-content">
          <h1 aria-label="Josephine and Ramona Adventure">Josephine<span><em>and</em> Ramona</span><span class="adventure">Adventure</span></h1>
          <div class="mode-choices" aria-label="Choose a game mode">
            <button class="primary mode-choice" data-command="play" aria-label="${gameModes[defaultMode].title}">
              <i class="play-icon" aria-hidden="true"></i><span><strong>Explore Pinecrest</strong><small>${gameModes[defaultMode].description}</small></span>
            </button>
            <button class="glass mode-choice" data-command="crystal-menu" aria-label="${gameModes.crystal.title}">
              <i class="mode-gem" aria-hidden="true">◆</i><span><strong>Crystal Peaks</strong><small>A Junior Gemologist’s Adventure</small></span>
            </button>
            <button class="glass mode-choice" data-command="math-levels" aria-label="${gameModes.math.title}">
              <i class="mode-gem" aria-hidden="true">±</i><span><strong>${gameModes.math.title}</strong><small>${gameModes.math.description}</small></span>
            </button>
          </div>
        </section>
        <footer class="title-bottom"><span class="location"><i class="pin" aria-hidden="true"></i> Wildflower Meadow</span></footer>
      </div>
      <section class="screen modal-screen" id="crystal-menu" role="dialog" aria-modal="true" aria-labelledby="crystal-heading" hidden>
        <div class="menu-card crystal-menu-card">
          <h2 id="crystal-heading">Crystal Peaks <span>A Junior Gemologist’s Adventure</span></h2>
          <p>${gameModes.crystal.description} Find all 16 to unlock a show at Willow Lake.</p>
          <p class="crystal-save" id="crystal-save"></p>
          <div class="menu-actions">
            <button class="primary" data-command="play-crystal">New game</button>
            <button data-command="new-crystal" hidden>New game</button>
            <button data-command="back">Back</button>
          </div>
        </div>
      </section>
      <section class="screen modal-screen" id="reset-crystal" role="dialog" aria-modal="true" aria-labelledby="reset-heading" hidden>
        <div class="menu-card crystal-menu-card">
          <h2 id="reset-heading">Start a new gem hunt?</h2>
          <p>This clears your Gem Journal and resets the Willow Lake show.</p>
          <div class="menu-actions">
            <button class="primary" data-command="back">Keep my progress</button>
            <button data-command="reset-crystal">Start new game</button>
          </div>
        </div>
      </section>
      <section class="screen load-screen" id="loading" aria-labelledby="loading-title">
        <div class="load-card">
          <span class="mountain-mark" aria-hidden="true"><i></i></span>
          <h2 id="loading-title">Josephine and Ramona Adventure</h2>
          <p id="load-message">Getting Josephine and Ramona ready…</p>
          <progress id="progress" value="0" max="100" aria-label="Loading the character models"></progress>
        </div>
      </section>
      <section class="screen load-screen" id="error" aria-labelledby="error-title" hidden>
        <div class="load-card"><h2 id="error-title">The adventure couldn’t load</h2><p id="error-message"></p><button id="retry" class="primary">Try again</button></div>
      </section>
      <section class="screen intro-screen" id="intro" aria-labelledby="intro-heading" hidden>
        <h2 id="intro-heading" aria-live="polite">Meet Josephine!</h2>
        <div class="intro-actions">
          <button class="primary explore-button" data-command="explore" hidden>Let’s explore! <span aria-hidden="true">→</span></button>
          <button class="light-button" data-command="skip" hidden>Skip introduction</button>
        </div>
      </section>
      <div class="screen playing-screen" id="playing" hidden>
        <span class="glass location" id="place"><i class="pin" aria-hidden="true"></i><span></span></span>
        <div class="playing-actions">
          <button class="glass gem-hud" data-command="journal" aria-label="Gem journal" data-crystal-only hidden><span class="gem-hud-icon" aria-hidden="true">◆</span><span class="gem-hud-label">Gem journal</span><span id="gem-hud-count"></span></button>
          <button class="glass gem-hud" data-command="textbook" data-math-only hidden aria-label="Math Textbook"><span class="gem-hud-icon" aria-hidden="true">±</span><span class="gem-hud-label">Math Textbook</span><span id="math-count"></span></button>
          <button class="glass pause-button" data-command="pause" aria-label="Pause"><i aria-hidden="true"></i><span>Pause</span></button>
        </div>
        <div class="glass pier-guide" id="pier-guide" hidden><span id="pier-arrow" aria-hidden="true">↑</span><div><strong>Willow Lake pier</strong><small id="pier-instruction"></small></div></div>
        <div class="glass pier-guide" id="summit-guide" hidden><span id="summit-arrow" aria-hidden="true">↑</span><div><strong>Mountain peak</strong><small>Follow the arrow to the fireworks.</small></div></div>
        <p class="glass hints" id="hints"></p>
        <div id="touch-controls" hidden>
          <div id="stick" aria-label="Move with thumbstick"><span id="knob"></span></div>
          <div class="touch-actions"><button id="trick"><span aria-hidden="true">✧</span>Trick</button><button id="jump"><span aria-hidden="true">↑</span>Jump</button></div>
        </div>
      </div>
      <section class="screen modal-screen" id="paused" role="dialog" aria-modal="true" aria-labelledby="pause-heading" hidden>
        <div class="menu-card">
          <span class="mountain-mark" aria-hidden="true"><i></i></span>
          <h2 id="pause-heading">Taking a break</h2>
          <div class="menu-actions">
            <button class="primary" data-command="resume">Keep exploring <span aria-hidden="true">→</span></button>
            <button data-command="return">Return to meadow</button>
            <button data-command="replay">Replay introduction</button>
            <button data-command="journal" data-crystal-only hidden>Gem journal</button>
            <button data-command="textbook" data-math-only hidden>Math Textbook</button>
            <button data-command="main-menu">Main menu</button>
            <div class="menu-row"><button data-command="guide">Controls</button><button data-command="sound">Sound</button></div>
          </div>
        </div>
      </section>
      <section class="screen modal-screen" id="guide" role="dialog" aria-modal="true" aria-labelledby="guide-heading" hidden>
        <div class="menu-card guide-card">
          <h2 id="guide-heading">How to explore</h2>
          <table><thead><tr><th>Action</th><th>Keyboard</th><th>Controller</th><th>Touch</th></tr></thead>
          <tbody>${controls.map(([action, key, pad, touch]) => `<tr${action === 'Math Textbook' ? ' data-math-only hidden' : ''}><th scope="row">${action}${action === 'Gem journal' ? ' (Crystal Peaks)' : ''}</th><td>${key}</td><td>${pad}</td><td>${touch}</td></tr>`).join('')}</tbody></table>
          <button class="primary" data-command="back">Back</button>
        </div>
      </section>
      <section class="screen modal-screen" id="sound" role="dialog" aria-modal="true" aria-labelledby="sound-heading" hidden>
        <div class="menu-card">
          <h2 id="sound-heading">Sound</h2>
          ${([['music', 'Music'], ['ambient', 'Nature sounds'], ['effects', 'Footsteps']] as const).map(([channel, name]) => `
            <label class="volume-label"><span>${name}</span><output id="${channel}-value">${Math.round(audio.volume[channel] * 100)}%</output>
            <input type="range" min="0" max="100" value="${Math.round(audio.volume[channel] * 100)}" data-channel="${channel}"></label>`).join('')}
          <button class="primary" data-command="back">Back</button>
        </div>
      </section>
      ${gemScreens}
      ${mathScreens}
      <div class="transition" id="transition" aria-hidden="true"></div>
    `;
    this.gems = new GemJournal(root);
    this.math = new MathPages(root);
    this.stick = $(root, 'stick');
    this.knob = $(root, 'knob');
    this.jump = $(root, 'jump');
    this.trick = $(root, 'trick');
    $(root, 'retry').addEventListener('click', () => location.reload());
    root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-command]');
      if (button) onCommand(button.dataset.command as Command, button.value);
    });
    root.addEventListener('input', (event) => {
      const field = event.target as HTMLInputElement;
      if (!field.dataset.channel) return;
      const channel = field.dataset.channel as Channel;
      audio.setVolume(channel, field.valueAsNumber / 100);
      $(root, `${channel}-value`).textContent = `${field.value}%`;
    });
    root.addEventListener('keydown', (event) => this.menuKeys(event));
    this.show('loading');
  }

  private focusOptions() {
    return Array.from($(this.root, this.current).querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href], [tabindex="0"]'))
      .filter((item) => !item.hidden && item.getClientRects().length > 0 && !item.closest('[inert]'));
  }

  private focusDefault() {
    const items = this.focusOptions();
    const primary = items.find((item) => item.classList.contains('primary'));
    (primary ?? items[0])?.focus({ preventScroll: true });
  }

  show(screen: Screen) {
    this.current = screen;
    const titleBehind = screen === 'guide' && this.root.dataset.guideFrom === 'title';
    const title = $(this.root, 'title');
    for (const element of this.root.querySelectorAll<HTMLElement>('.screen')) element.hidden = element.id !== screen && !(titleBehind && element === title);
    title.inert = titleBehind;
    if (screen === 'playing') {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      this.hintUntil = performance.now() + 13000;
      this.updateHints(this.lastDevice ?? 'keyboard', true);
    } else if (screen !== 'loading') {
      this.focusDefault();
      // A controller needs visible focus even when Chrome last saw a pointer.
      $(this.root, screen).classList.toggle('controller-focus', this.controllerMenu);
    }
  }

  guideFrom(screen: 'title' | 'paused') { this.root.dataset.guideFrom = screen; }

  mode(mode: GameMode) {
    for (const element of this.root.querySelectorAll<HTMLElement>('[data-math-only]')) element.hidden = mode !== 'math';
    for (const element of this.root.querySelectorAll<HTMLElement>('[data-crystal-only]')) element.hidden = mode !== 'crystal';
  }

  crystalProgress(found: number, total: number) {
    $(this.root, 'crystal-save').textContent = `${found} of ${total} gems found`;
    this.root.querySelector('[data-command="play-crystal"]')!.textContent = found ? 'Continue gem hunt' : 'New game';
    this.root.querySelector<HTMLButtonElement>('[data-command="new-crystal"]')!.hidden = found === 0;
  }

  pierGuide(direction?: { bearing: number; onPier: boolean }) {
    $(this.root, 'pier-guide').hidden = !direction;
    if (!direction) return;
    $(this.root, 'pier-arrow').style.transform = `rotate(${direction.bearing}rad)`;
    const instruction = $(this.root, 'pier-instruction');
    const next = direction.onPier ? 'Walk to the end of the pier.' : 'Follow the trail to the lake.';
    if (instruction.textContent !== next) instruction.textContent = next;
  }

  private menuKeys(event: KeyboardEvent) {
    if (this.current === 'loading' || this.current === 'playing') return;
    if (event.key === 'Tab') {
      const options = this.focusOptions();
      if (options.length && event.shiftKey && document.activeElement === options[0]) {
        event.preventDefault();
        options.at(-1)?.focus();
      } else if (options.length && !event.shiftKey && document.activeElement === options.at(-1)) {
        event.preventDefault();
        options[0].focus();
      }
    }
  }

  menuInput(frame: Controls) {
    this.controllerMenu = frame.device === 'controller';
    const screen = $(this.root, this.current);
    screen.classList.toggle('controller-focus', this.controllerMenu);
    if (!this.controllerMenu) return;
    if (this.current === 'textbook' && (frame.actions.has('next') || frame.actions.has('previous'))) {
      const pages = $(this.root, 'math-pages');
      pages.scrollBy({ top: (frame.actions.has('next') ? 1 : -1) * pages.clientHeight * 0.65 });
      return;
    }
    const items = this.focusOptions();
    if (!items.length) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (frame.actions.has('next') || frame.actions.has('previous') || frame.actions.has('left') || frame.actions.has('right')) {
      const direction = frame.actions.has('previous') || frame.actions.has('left') ? -1 : 1;
      if (items[index] instanceof HTMLInputElement && (frame.actions.has('left') || frame.actions.has('right'))) {
        const slider = items[index] as HTMLInputElement;
        slider.value = String(Math.max(0, Math.min(100, slider.valueAsNumber + direction * 8)));
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      } else items[index < 0 ? 0 : (index + direction + items.length) % items.length].focus({ preventScroll: this.current !== 'journal' && this.current !== 'math-levels' });
    }
    if (frame.actions.has('confirm')) {
      const focused = items[index];
      if (focused instanceof HTMLButtonElement || focused instanceof HTMLAnchorElement) focused.click();
      else if (focused instanceof HTMLInputElement) items[(index + 1) % items.length]?.focus();
      else this.focusDefault();
    }
  }

  progress(fraction: number) {
    const percent = Math.floor(fraction * 100);
    $(this.root, 'progress').setAttribute('value', String(percent));
    $(this.root, 'load-message').textContent = percent < 99 ? `Loading Josephine and Ramona · ${percent}%` : 'Setting up the meadow…';
  }

  error(message: string) {
    $(this.root, 'error-message').textContent = message;
    this.show('error');
  }

  intro(stage: 'josephine' | 'ramona' | 'ready', canSkip: boolean) {
    $(this.root, 'intro-heading').textContent = stage === 'josephine' ? 'Meet Josephine!' : stage === 'ramona' ? 'Here comes Ramona!' : 'Josephine and Ramona';
    const skip = this.root.querySelector<HTMLButtonElement>('[data-command="skip"]')!;
    const explore = this.root.querySelector<HTMLButtonElement>('[data-command="explore"]')!;
    skip.hidden = !canSkip || stage === 'ready';
    explore.hidden = stage !== 'ready';
    if (stage === 'ready' && this.current === 'intro') this.focusDefault();
  }

  fade(covered: boolean) { $(this.root, 'transition').classList.toggle('covered', covered); }

  updateHints(device: Device, force = false) {
    const changed = device !== this.lastDevice;
    if (changed) this.hintUntil = performance.now() + 8500;
    if (changed || force) {
      this.lastDevice = device;
      $(this.root, 'touch-controls').hidden = device !== 'touch' && !matchMedia('(pointer: coarse)').matches;
      $(this.root, 'hints').innerHTML = device === 'keyboard'
        ? '<kbd>WASD</kbd> Move <kbd>Space</kbd> Jump <kbd>F</kbd> Trick <kbd>↔</kbd> Look'
        : device === 'controller' ? '<kbd>L stick</kbd> Move <kbd>R stick</kbd> Look <kbd>Bottom</kbd> Jump <kbd>Left</kbd> Trick'
        : 'Drag on the right to look around';
    }
    $(this.root, 'hints').hidden = performance.now() > this.hintUntil;
  }

  place(name: string) {
    if (this.lastPlace === name) return;
    this.lastPlace = name;
    $(this.root, 'place').querySelector('span')!.textContent = name;
  }
}
