import * as T from 'three';
import { AdventureAudio } from './audio';
import { CLIPS, loadCharacters } from './characters';
import { Companion } from './companion';
import { GemCelebration } from './gems/celebration';
import { GemCollection } from './gems/collection';
import { LakeFinale } from './gems/lake-finale';
import { atPierTip, PierGuide } from './gems/pier';
import { specimenIds, type GemPlacement } from './gems/specimens';
import { Input, type Controls } from './input';
import { defaultMode, type GameMode } from './modes';
import { OrbitCamera, Player, turnToward } from './movement';
import { buildStudio } from './studio';
import { Interface, type Command, type Screen } from './ui';
import { createWorld, MEADOW, placeName } from './world';
import { MathMarkers } from './math/markers';
import { stations, type MathStation } from './math/stations';
import { levels, type Level } from './math/problems';
import { newHunt, loadHunt, recordSolution, recordShow, mathSaveChanged, type Hunt } from './math/progress';
import { SummitFireworks } from './math/fireworks';
import { TrailGuide } from './world/trail-guide';
import { SUMMIT, trailDistance } from './world/landscape';
import './style.css';
import './gems/gems.css';
import './math/math.css';

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const audio = new AdventureAudio();
const ui = new Interface(document.querySelector('#interface')!, audio, command);
let screen: Screen = 'loading';
let mode: GameMode = defaultMode;
let guideFrom: 'title' | 'paused' = 'title';
let journalFrom: 'playing' | 'paused' = 'playing';
let transition: { time: number; changed: boolean } | undefined;
let frameFailed = false;
let audioFailed = false;
const noActions: Controls['actions'] = new Set();

const input = new Input(canvas, ui.stick, ui.knob, ui.jump, ui.trick, () => screen === 'playing' && !transition);
const camera = new T.PerspectiveCamera(43, 1, 0.09, 790);
const orbit = new OrbitCamera(camera);
const studio = new T.Scene();
buildStudio(studio);
let world: ReturnType<typeof createWorld>;
let player: Player;
let companion: Companion;
let collection: GemCollection;
let celebration: GemCelebration | undefined;
let pierGuide: PierGuide;
let finale: LakeFinale | undefined;
let level: Level = 1;
let hunt: Hunt | undefined;
let restoreSummitInvitation = false;
let question: MathStation | undefined;
let markers: MathMarkers;
let summitGuide: TrailGuide;
let fireworks: SummitFireworks | undefined;
let introTime = 0;
let introStage: 'josephine' | 'ramona' | 'ready' = 'josephine';
let waved = false;
let visited = false;
let portrait = false;
try { visited = localStorage.getItem('jra-intro-seen') === 'yes'; } catch { /* Storage is optional. */ }

function command(action: Command, value?: string) {
  if (transition) return;
  if (action === 'math-levels' && screen === 'title') return show('math-levels');
  if (action === 'pick-level' && screen === 'math-levels') {
    const selection = levels.find(n => String(n) === value);
    if (selection) { level = selection; show('math-menu'); }
    return;
  }
  if ((action === 'start-math' && screen === 'math-menu') || (action === 'reset-math' && screen === 'math-reset')) {
    hunt = action === 'reset-math' ? newHunt(level) : loadHunt(level) ?? newHunt(level);
    refreshMath();
    return startMode('math');
  }
  if (action === 'new-math' && screen === 'math-menu') return show('math-reset');
  if (action === 'leave-question' && screen === 'math-question') {
    question = undefined;
    return show('playing');
  }
  if (action === 'math-answer' && screen === 'math-question' && hunt && question) {
    const problem = hunt.questions[question.id];
    if (!value || !problem.choices.includes(value)) return;
    if (value !== problem.answer) return ui.math.retry(value);
    recordSolution(hunt, question.id);
    question = undefined;
    refreshMath();
    celebration = new GemCelebration(player, companion, camera, world.ground);
    return show('math-cheer');
  }
  if (action === 'skip-math-cheer' && screen === 'math-cheer') return endMathCheer();
  if (action === 'to-summit' && screen === 'summit-invite') return show('playing');
  if (action === 'skip-fireworks' && screen === 'fireworks') return finishFireworks();
  if (action === 'end-math-show' && screen === 'math-complete') return show('playing');
  if (action === 'textbook' && mode === 'math' && hunt && (screen === 'playing' || screen === 'paused')) {
    journalFrom = screen;
    return show('textbook');
  }
  if (action === 'close-book' && screen === 'textbook') return show(journalFrom);
  if (action === 'back' && screen === 'math-reset') return show('math-menu');
  if (action === 'back' && screen === 'math-menu') return show('math-levels');
  if (action === 'back' && screen === 'math-levels') return show('title');
  if (action === 'play' && screen === 'title') startMode('explore');
  else if (action === 'crystal-menu' && screen === 'title') show('crystal-menu');
  else if (action === 'play-crystal' && screen === 'crystal-menu') startMode('crystal');
  else if (action === 'new-crystal' && screen === 'crystal-menu') show('reset-crystal');
  else if (action === 'reset-crystal' && screen === 'reset-crystal') startMode('crystal', true);
  else if (action === 'main-menu' && screen === 'paused') {
    selectMode(defaultMode);
    setTitlePose();
    show('title');
  } else if (action === 'replay' && screen === 'paused') startIntro();
  else if ((action === 'explore' && screen === 'intro' && introStage === 'ready') || (action === 'skip' && screen === 'intro' && visited)) {
    visited = true;
    try { localStorage.setItem('jra-intro-seen', 'yes'); } catch { /* Storage is optional. */ }
    walkOutside();
  } else if (action === 'return' && screen === 'paused') {
    if (frameFailed) arrive();
    else walkOutside();
  } else if (action === 'pause' && screen === 'playing') show('paused');
  else if (action === 'resume' && screen === 'paused') show('playing');
  else if (action === 'journal' && mode === 'crystal' && (screen === 'playing' || screen === 'paused')) {
    journalFrom = screen;
    ui.gems.open(collection.found, collection.portraits, collection.placements);
    show('journal');
  } else if (action === 'close-journal' && screen === 'journal') show(journalFrom);
  else if (action === 'skip-celebration' && screen === 'celebrating') showDiscovery();
  else if (action === 'dismiss-discovery' && screen === 'discovery') {
    celebration?.close();
    celebration = undefined;
    show('playing');
  } else if (action === 'finish-finale' && screen === 'finale') finishFinale();
  else if (action === 'close-finale' && screen === 'finale-complete') show('playing');
  else if (action === 'guide' && (screen === 'title' || screen === 'paused')) {
    guideFrom = screen;
    ui.guideFrom(guideFrom);
    show('guide');
  } else if (action === 'sound' && screen === 'paused') show('sound');
  else if (action === 'back' && screen === 'guide') show(guideFrom);
  else if (action === 'back' && screen === 'sound') show('paused');
  else if (action === 'back' && screen === 'reset-crystal') show('crystal-menu');
  else if (action === 'back' && screen === 'crystal-menu') show('title');
}

function selectMode(next: GameMode) {
  mode = next;
  restoreSummitInvitation = mode === 'math' && hunt?.solved.size === stations.length && !hunt.watched;
  collection.setActive(mode === 'crystal');
  markers.setActive(mode === 'math');
  ui.mode(mode);
}

function startMode(next: GameMode, reset = false) {
  withAudio(() => audio.unlock());
  if (reset) collection.reset();
  selectMode(next);
  if (next !== 'explore' && visited) walkOutside();
  else startIntro();
}

function show(next: Screen) {
  screen = next;
  if (next === 'math-levels') ui.math.levels();
  if (next === 'math-menu' || next === 'math-reset') ui.math.menu(level);
  if (next === 'textbook' && hunt) ui.math.book(hunt);
  if (next === 'playing' || next === 'intro' || next === 'title') frameFailed = false;
  if (next !== 'playing') {
    summitGuide?.hide();
    ui.math.guide();
    pierGuide?.hide();
    ui.pierGuide();
  }
  input.clear();
  ui.show(next);
  withAudio(() => audio.setActive(next === 'playing' || next === 'finale'));
}

function refreshMath() {
  if (!hunt) return;
  markers.refresh(hunt.solved);
  ui.math.count(hunt);
  if (screen === 'textbook') ui.math.book(hunt);
}

function endMathCheer() {
  celebration?.close();
  celebration = undefined;
  show(hunt?.solved.size === stations.length && !hunt.watched ? 'summit-invite' : 'playing');
}

function closeFireworks() {
  fireworks?.close();
  fireworks = undefined;
  world.dusk(false);
}

function finishFireworks() {
  if (hunt) recordShow(hunt);
  closeFireworks();
  show('math-complete');
}

function updateQuest(position: T.Vector3, time: number) {
  if (!hunt || transition) return;
  question = player.grounded ? markers.approach(position) : undefined;
  if (question) {
    ui.math.question(hunt, question);
    show('math-question');
    return;
  }
  if (hunt.watched || hunt.solved.size !== stations.length) return;
  const y = world.ground.surface(SUMMIT.x, SUMMIT.z);
  if (player.grounded && Math.hypot(position.x - SUMMIT.x, position.z - SUMMIT.z) < 2 && Math.abs(position.y - y) < 0.55) {
    fireworks = new SummitFireworks(world.scene, y);
    world.dusk(true);
    fireworks.update(0, camera.aspect);
    player.reset(position, position.y, player.character.root.rotation.y);
    show('fireworks');
  } else {
    ui.math.guide(summitGuide.direction(position, orbit.yaw, time).bearing);
  }
}

function withAudio(update: () => void) {
  if (audioFailed) return;
  try {
    update();
  } catch (error) {
    audioFailed = true;
    console.warn('Game audio stopped.', error);
  }
}

function celebrateGem(gem: GemPlacement) {
  ui.gems.discover(gem, collection.found.size, collection.portraits);
  celebration = new GemCelebration(player, companion, camera, world.ground);
  show('celebrating');
}

function showDiscovery() {
  celebration?.settle();
  show('discovery');
}

function startFinale() {
  finale = new LakeFinale(world.scene, player, companion, world.ground, camera);
  show('finale');
  withAudio(() => audio.startFinale());
}

function closeFinale() {
  finale?.close();
  finale = undefined;
  withAudio(() => audio.stopFinale());
}

function finishFinale() {
  closeFinale();
  collection.finishFinale();
  show('finale-complete');
}

function attachCharacters(scene: T.Scene) {
  const josephine = player.character, ramona = companion.character;
  scene.add(josephine.root, josephine.shadow, ramona.root, ramona.shadow);
}

function startIntro() {
  attachCharacters(studio);
  introTime = 0;
  introStage = 'josephine';
  waved = false;
  player.reset({ x: -0.51, z: 0.03 }, 0, 0.13);
  const dog = companion.character;
  dog.root.visible = false;
  dog.root.position.set(4.8, 0, 0.20);
  dog.root.rotation.y = -Math.PI / 2;
  dog.play(CLIPS.dog.idle, false, 1, 0.1, true);
  dog.placeShadow(0);
  ui.intro(introStage, visited);
  show('intro');
}

function updateIntro(dt: number) {
  introTime += dt;
  const josephine = player.character, dog = companion.character;
  if (!waved && introTime >= 0.26) {
    waved = true;
    josephine.play(CLIPS.player.intro, true, 1.16, 0.18, true);
  }
  if (josephine.finished) josephine.play(CLIPS.player.idle);
  if (introTime >= 2.03 && introStage === 'josephine') {
    introStage = 'ramona';
    dog.root.visible = true;
    dog.play(CLIPS.dog.walk, false, 0.94);
    ui.intro(introStage, visited);
  }
  if (introStage === 'ramona') {
    const x = dog.root.position.x;
    dog.root.position.x = Math.max(0.91, x - dt * (x > 1.48 ? 1.65 : 1.05));
    dog.root.position.z = 0.18 + Math.sin(T.MathUtils.clamp((4.8 - x) / 3.89, 0, 1) * Math.PI) * 0.19;
    if (x < 1.55) dog.root.rotation.y = turnToward(dog.root.rotation.y, -0.15, 5.8, dt);
    if (dog.root.position.x <= 0.911) dog.play(CLIPS.dog.idle);
    if (introTime >= 5.3) {
      introStage = 'ready';
      ui.intro(introStage, visited);
    }
  } else if (introStage === 'ready') dog.root.rotation.y = turnToward(dog.root.rotation.y, -0.13, 5, dt);
  josephine.update(dt);
  dog.update(dt);
  josephine.placeShadow(0);
  dog.placeShadow(0);
  const widen = T.MathUtils.smoothstep(introTime, 1.6, 4.8);
  camera.position.set(0.10 + widen * 0.09, 1.41 + widen * 0.07, (portrait ? 4.52 : 3.74) + widen * 0.57);
  camera.lookAt(-0.44 + widen * 0.62, 0.75, 0.05);
  changeFov(portrait ? T.MathUtils.lerp(40, portraitFov(40, 30), widen) : 35.5);
}

function walkOutside() {
  transition = { time: 0, changed: false };
  input.clear();
  ui.fade(true);
}

function arrive() {
  attachCharacters(world.scene);
  const ground = world.ground;
  player.reset(MEADOW, ground.surface(MEADOW.x, MEADOW.z), Math.PI);
  player.character.root.visible = true;
  companion.character.root.visible = true;
  companion.reset({ x: MEADOW.x - 0.96, z: MEADOW.z + 1.15 }, Math.PI);
  orbit.reset(player.character.root.position, 0);
  ui.place(placeName(MEADOW.x, MEADOW.z));
  show(restoreSummitInvitation ? 'summit-invite' : 'playing');
  restoreSummitInvitation = false;
}

function changeFov(fov: number) {
  if (camera.fov === fov) return;
  camera.fov = fov;
  camera.updateProjectionMatrix();
}

function portraitFov(vertical: number, minHorizontal: number) {
  const halfHorizontal = T.MathUtils.degToRad(minHorizontal / 2);
  const minVertical = 2 * T.MathUtils.radToDeg(Math.atan(Math.tan(halfHorizontal) / camera.aspect));
  return Math.max(vertical, minVertical);
}

function setTitlePose() {
  attachCharacters(world.scene);
  const ground = world.ground;
  player.reset({ x: 5.5, z: 35.35 }, ground.surface(5.5, 35.35), 0.34);
  companion.reset({ x: 7.05, z: 36.04 }, -0.23);
}

function updateTitle(time: number, dt: number) {
  const side = Math.sin(time * 0.19) * 0.17;
  camera.position.set((portrait ? 5.95 : 4.0) + side, portrait ? 3.6 : 4.22, portrait ? 44 : 45);
  camera.lookAt(portrait ? 5.84 : 3.05, portrait ? 6.8 : 4.59, 0);
  changeFov(portrait ? 51 : 42);
  const josephine = player.character, dog = companion.character;
  josephine.update(dt);
  dog.update(dt);
  josephine.placeShadow(josephine.root.position.y);
  dog.placeShadow(dog.root.position.y);
}

async function start() {
  let renderer: T.WebGLRenderer;
  try {
    const small = matchMedia('(pointer: coarse)').matches;
    renderer = new T.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
  } catch {
    ui.error('This browser couldn’t start 3D graphics. Open the game in a browser with WebGL 2 enabled.');
    return;
  }
  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    const cap = Math.sqrt(2450000 / Math.max(1, width * height));
    renderer.setPixelRatio(Math.min(devicePixelRatio, cap, matchMedia('(pointer: coarse)').matches ? 1.35 : 1.55));
    renderer.setSize(width, height, false);
    portrait = width / height < 0.9;
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    audio.setActive(false);
    ui.error('The browser lost the 3D view. Reload to start the adventure again.');
  });
  resize();
  try {
    const characters = await loadCharacters((progress) => ui.progress(progress));
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    world = createWorld();
    player = new Player(characters.player);
    companion = new Companion(characters.dog, world.ground);
    collection = new GemCollection(world.scene, world.ground, renderer, (found) => {
      ui.gems.count(found.size);
      ui.crystalProgress(found.size, specimenIds.length);
      if (screen === 'journal') ui.gems.open(found, collection.portraits, collection.placements);
    });
    pierGuide = new PierGuide(world.scene, world.ground);
    markers = new MathMarkers(world.scene, world.ground);
    summitGuide = new TrailGuide(world.scene, world.ground, [SUMMIT], SUMMIT, world.ground.surface(SUMMIT.x, SUMMIT.z));
    window.addEventListener('storage', event => {
      if (!mathSaveChanged(event.key)) return;
      if (screen === 'math-levels') ui.math.levels();
      if (screen === 'math-menu') ui.math.menu(level);
      if (!hunt || mode !== 'math') return;
      const latest = loadHunt(level);
      if (latest?.run !== hunt.run) {
        celebration?.close();
        celebration = undefined;
        if (fireworks) closeFireworks();
        question = undefined;
        transition = undefined;
        ui.fade(false);
        selectMode(defaultMode);
        setTitlePose();
        show('math-menu');
      } else if (latest) {
        hunt = latest;
        refreshMath();
        if (question && hunt.solved.has(question.id)) command('leave-question');
        if (hunt.watched) { summitGuide.hide(); ui.math.guide(); }
      }
    });
    selectMode(defaultMode);
    setTitlePose();
    updateTitle(0, 0);
    world.update(0, player.character.root.position, camera);
    renderer.render(world.scene, camera);
    show('title');
  } catch (error) {
    ui.error(error instanceof Error ? error.message : String(error));
    return;
  }
  let previous = performance.now();
  let time = 0;
  function updateFrame(now: number) {
    const frameSeconds = Math.max(0, (now - previous) / 1000);
    const dt = T.MathUtils.clamp(frameSeconds, 0.001, 0.10);
    previous = now;
    time += dt;
    const frame = input.read();
    const initialScreen = screen;

    if (transition) {
      transition.time += dt;
      if (!transition.changed && transition.time > 0.23) {
        transition.changed = true;
        arrive();
      }
      if (transition.time > 0.31) ui.fade(false);
      if (transition.time > 0.55) { transition = undefined; input.clear(); }
    } else {
      if (frame.actions.has('pause')) {
        if (screen === 'playing' || screen === 'paused') command(screen === 'playing' ? 'pause' : 'resume');
        else if (screen === 'guide' || screen === 'sound' || screen === 'crystal-menu' || screen === 'reset-crystal') command('back');
        else if (screen === 'math-levels' || screen === 'math-menu' || screen === 'math-reset') command('back');
        else if (screen === 'textbook') command('close-book');
        else if (screen === 'math-question') command('leave-question');
        else if (screen === 'math-cheer') command('skip-math-cheer');
        else if (screen === 'summit-invite') command('to-summit');
        else if (screen === 'fireworks') command('skip-fireworks');
        else if (screen === 'math-complete') command('end-math-show');
        else if (screen === 'journal') command('close-journal');
        else if (screen === 'celebrating') command('skip-celebration');
        else if (screen === 'discovery') command('dismiss-discovery');
        else if (screen === 'finale') command('finish-finale');
        else if (screen === 'finale-complete') command('close-finale');
        frame.actions.clear();
      } else if (mode === 'math' && frame.actions.has('journal') && (screen === 'playing' || screen === 'paused' || screen === 'textbook')) {
        command(screen === 'textbook' ? 'close-book' : 'textbook');
      } else if (mode === 'crystal' && frame.actions.has('journal') && (screen === 'playing' || screen === 'paused' || screen === 'journal')) {
        command(screen === 'journal' ? 'close-journal' : 'journal');
      } else if (screen !== 'playing') ui.menuInput(frame);
    }

    if (frameFailed) return;
    if (screen === 'title' || screen === 'math-menu' || screen === 'math-levels' || screen === 'math-reset' || screen === 'crystal-menu' || screen === 'reset-crystal' || (screen === 'guide' && guideFrom === 'title')) {
      updateTitle(time, dt);
    } else if (screen === 'intro') {
      updateIntro(dt);
      renderer.render(studio, camera);
      return;
    } else if (screen === 'playing') {
      changeFov(portrait ? portraitFov(58, 36) : 52);
      const controls = transition || initialScreen !== 'playing'
        ? { ...frame, x: 0, z: 0, orbitX: 0, orbitY: 0, dragX: 0, dragY: 0, actions: noActions } : frame;
      orbit.input(controls, dt);
      const steps = Math.ceil(dt / 0.025);
      const step = dt / steps;
      const held = { ...controls, actions: noActions };
      let footstep = false;
      for (let i = 0; i < steps; i++) {
        player.update(i === 0 ? controls : held, orbit.yaw, step, world.ground);
        companion.update(player, step, camera);
        footstep ||= player.footstep;
      }
      const position = player.character.root.position;
      orbit.update(position, dt, world.ground, player.doingTrick);
      ui.updateHints(frame.device);
      ui.place(placeName(position.x, position.z));
      withAudio(() => audio.update(position.x, position.z, player.speed, footstep, trailDistance(position.x, position.z) < 1.8, dt));
      const gem = player.grounded && !transition ? collection.pickup(position) : undefined;
      if (mode === 'math') updateQuest(position, time);
      else if (gem) celebrateGem(gem);
      else if (mode === 'crystal' && collection.finaleReady && !transition) {
        if (player.grounded && atPierTip(position)) startFinale();
        else ui.pierGuide(pierGuide.direction(position, orbit.yaw, time));
      } else {
        pierGuide.hide();
        ui.pierGuide();
      }
    } else if (fireworks && screen === 'fireworks') {
      const done = fireworks.update(frameSeconds, camera.aspect);
      player.character.update(dt);
      companion.update(player, dt, fireworks.camera);
      if (done) finishFireworks();
    } else if (celebration && screen === 'math-cheer') {
      celebration.update(dt);
      if (celebration.finished) endMathCheer();
    } else if (celebration && (screen === 'celebrating' || screen === 'discovery')) {
      celebration.update(dt);
      if (screen === 'celebrating' && celebration.finished) showDiscovery();
    } else if (finale && screen === 'finale') {
      if (collection.complete) {
        finale.update(dt);
        const elapsed = finale.elapsed;
        withAudio(() => audio.updateFinale(elapsed));
        if (finale.finished) finishFinale();
      } else {
        closeFinale();
        show('playing');
      }
    }
    const view = fireworks?.camera ?? finale?.camera ?? celebration?.camera ?? camera;
    collection.update(time, player.character.root.position);
    world.update(time, player.character.root.position, view);
    renderer.render(world.scene, view);
  }
  renderer.setAnimationLoop((now) => {
    try {
      updateFrame(now);
    } catch (error) {
      // Three.js schedules the next frame only when this callback returns.
      if (frameFailed) return;
      console.error('The game paused after a frame failed.', error);
      frameFailed = true;
      transition = undefined;
      ui.fade(false);
      celebration?.close();
      celebration = undefined;
      closeFinale();
      if (fireworks) closeFireworks();
      show('paused');
    }
  });
}
void start();
