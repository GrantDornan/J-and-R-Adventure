import { type GemId, type GemPlacement, specimenIds, specimens } from './specimens';

export const gemScreens = `
  <section id="celebrating" class="screen gem-celebration" role="dialog" aria-modal="true" aria-labelledby="gem-celebrating-title" hidden>
    <h2 id="gem-celebrating-title" class="glass"></h2>
    <button class="glass" data-command="skip-celebration">Skip celebration</button>
  </section>
  <section id="discovery" class="screen modal-screen" role="dialog" aria-modal="true" aria-labelledby="discovery-title" hidden>
    <article class="discovery-card">
      <div class="gem-mat discovery-mat"><img id="discovery-image" alt="" width="192" height="192"></div>
      <div class="discovery-copy">
        <p id="discovery-progress" class="gem-kicker"></p>
        <h2 id="discovery-title"></h2>
        <p id="discovery-fact"></p>
        <p class="pier-invitation" id="last-gem-invitation" hidden>All gems found! Follow the trail to the wooden pier at Willow Lake for your show.</p>
        <button class="primary" data-command="dismiss-discovery">Keep exploring <span aria-hidden="true">→</span></button>
      </div>
    </article>
  </section>
  <section id="journal" class="screen modal-screen" role="dialog" aria-modal="true" aria-labelledby="journal-heading" hidden>
    <article class="journal-card">
      <header class="journal-header">
        <div><h2 id="journal-heading">Gem Journal</h2>
          <div class="journal-progress"><progress id="gem-progress" max="${specimenIds.length}" value="0" aria-label="Gems found"></progress><span id="journal-count"></span></div>
          <p class="hunt-breakdown" id="hunt-breakdown"></p>
        </div>
        <button class="light-button" data-command="close-journal">Close</button>
      </header>
      <div class="journal-pages">
        <div class="specimen-list" id="specimen-list" aria-label="Collected specimens"></div>
        <div class="journal-entry" id="journal-entry"></div>
      </div>
    </article>
  </section>
  <section id="finale" class="screen lake-finale" role="dialog" aria-modal="true" aria-labelledby="finale-title" hidden>
    <h2 id="finale-title" class="glass">Willow Lake Celebration</h2>
    <button class="glass" data-command="finish-finale">Skip show</button>
  </section>
  <section id="finale-complete" class="screen modal-screen" role="dialog" aria-modal="true" aria-labelledby="finale-complete-title" hidden>
    <article class="menu-card crystal-menu-card">
      <h2 id="finale-complete-title">Junior Gemologist!</h2>
      <p>You and Ramona found all ${specimenIds.length} gems. Your discoveries are waiting in your Gem Journal.</p>
      <button class="primary" data-command="close-finale">Keep exploring <span aria-hidden="true">→</span></button>
    </article>
  </section>
`;

function element<E extends HTMLElement = HTMLElement>(root: HTMLElement, id: string) {
  return root.querySelector<E>(`#${id}`)!;
}

const tint = (id: GemId) => `#${specimens[id].color.toString(16).padStart(6, '0')}`;

export class GemJournal {
  private selected?: GemId;
  private portraits: ReadonlyMap<GemId, string> = new Map();
  private found: ReadonlySet<GemId> = new Set();
  private landmarks = new Map<GemId, string>();

  constructor(private readonly root: HTMLElement) {
    element(root, 'specimen-list').addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-specimen]');
      if (!button) return;
      const id = button.dataset.specimen as GemId;
      if (this.found.has(id)) this.select(id);
    });
  }

  count(found: number) {
    element(this.root, 'gem-hud-count').textContent = `${found}/${specimenIds.length}`;
    element<HTMLProgressElement>(this.root, 'gem-progress').value = found;
    element(this.root, 'journal-count').textContent = `${found} of ${specimenIds.length} found`;
  }

  discover(gem: GemPlacement, found: number, portraits: ReadonlyMap<GemId, string>) {
    const id = gem.id;
    const specimen = specimens[id];
    this.selected = id;
    element(this.root, 'gem-celebrating-title').textContent = `Found ${specimen.name}!`;
    element(this.root, 'discovery-progress').textContent = `${found} of ${specimenIds.length} gems found`;
    element(this.root, 'discovery-title').textContent = specimen.name;
    element(this.root, 'discovery-fact').textContent = specimen.description;
    element(this.root, 'last-gem-invitation').hidden = found !== specimenIds.length;
    element<HTMLImageElement>(this.root, 'discovery-image').src = portraits.get(id)!;
    element(this.root, 'discovery').style.setProperty('--specimen', tint(id));
  }

  open(found: ReadonlySet<GemId>, portraits: ReadonlyMap<GemId, string>, placements: readonly GemPlacement[]) {
    this.found = found;
    this.portraits = portraits;
    this.landmarks = new Map(placements.map(({ id, landmark }) => [id, landmark]));
    this.count(found.size);
    const trail = placements.filter(({ hunt }) => hunt === 'trail');
    const hidden = placements.filter(({ hunt }) => hunt === 'hidden');
    element(this.root, 'hunt-breakdown').textContent = `${trail.filter(({ id }) => found.has(id)).length}/${trail.length} on the trail · ${hidden.filter(({ id }) => found.has(id)).length}/${hidden.length} off the trail`;
    if (!this.selected || !found.has(this.selected)) this.selected = [...found].at(-1);
    element(this.root, 'specimen-list').innerHTML = placements.map(({ id }) => {
      if (!found.has(id)) return '<div class="specimen-tile specimen-locked" aria-label="Gem still to find"><span aria-hidden="true">◇</span><span>To find</span></div>';
      return `<button class="specimen-tile" type="button" data-specimen="${id}" aria-pressed="false">
        <img src="${portraits.get(id)}" alt="" width="48" height="48"><span>${specimens[id].name}</span>
      </button>`;
    }).join('');
    if (this.selected) this.select(this.selected);
    else element(this.root, 'journal-entry').innerHTML = '<div class="journal-empty"><span aria-hidden="true">◇</span><p>Follow the meadow trail and look for a sparkle.</p></div>';
  }

  private select(id: GemId) {
    this.selected = id;
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('[data-specimen]')) {
      button.setAttribute('aria-pressed', String(button.dataset.specimen === id));
    }
    const spec = specimens[id];
    const landmark = this.landmarks.get(id);
    const entry = element(this.root, 'journal-entry');
    entry.style.setProperty('--specimen', tint(id));
    entry.innerHTML = `
      <div class="journal-feature">
        <div class="gem-mat journal-mat"><img src="${this.portraits.get(id)}" alt="" width="192" height="192"></div>
        <div class="journal-summary">
          <h3>${spec.name}</h3>
          <p>${spec.description}</p>
          ${landmark ? `<p class="gem-found-at"><span aria-hidden="true">◆</span> ${landmark}</p>` : ''}
        </div>
      </div>
      <dl class="gem-facts">
        <div><dt>Color</dt><dd>${spec.colors}</dd></div>
        <div><dt>Shape</dt><dd>${spec.shape}</dd></div>
        <div><dt>What it’s made of</dt><dd>${spec.material}</dd><dd class="gem-formula">${spec.formula}</dd></div>
        <div><dt>Found in nature</dt><dd>${spec.locations.join(' · ')}</dd></div>
        <div class="gem-property"><dt>Look closer</dt><dd>${spec.property}</dd></div>
      </dl>
      <div class="gem-sources"><span>Sources</span>${spec.sources.map(({ label, url }) =>
        `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('')}</div>`;
  }
}
