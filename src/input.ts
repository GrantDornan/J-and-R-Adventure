import * as T from 'three';

export type Device = 'keyboard' | 'controller' | 'touch';
type Action = 'jump' | 'trick' | 'journal' | 'pause' | 'confirm' | 'previous' | 'next' | 'left' | 'right';
export interface Controls {
  x: number; z: number; run: boolean; orbitX: number; orbitY: number; dragX: number; dragY: number;
  actions: Set<Action>; device: Device;
}

const gameKeys: Record<string, Action> = { Space: 'jump', KeyF: 'trick', KeyJ: 'journal', Escape: 'pause' };
const motionKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const gamepadActions: Record<number, Action> = { 0: 'jump', 2: 'trick', 3: 'journal', 9: 'pause', 12: 'previous', 13: 'next', 14: 'left', 15: 'right' };
// Raw reports from Nintendo's direct USB/Bluetooth mode use its printed button order.
const rawNintendoActions: Record<number, Action> = { 1: 'jump', 3: 'trick', 2: 'journal', 9: 'pause', 12: 'previous', 13: 'next', 14: 'left', 15: 'right' };
const nintendoId = /nintendo|switch pro|057e.*2009/i;

function stick(x: number, y: number, deadZone: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return new T.Vector2();
  const raw = Math.hypot(x, y);
  const strength = T.MathUtils.clamp((raw - deadZone) / (1 - deadZone), 0, 1);
  return new T.Vector2(raw ? x * strength / raw : 0, raw ? y * strength / raw : 0);
}

export class Input {
  private keys = new Set<string>();
  private actions = new Set<Action>();
  private touch = new T.Vector2();
  private drag = new T.Vector2();
  private touching?: number;
  private orbiting?: number;
  private heldButtons: boolean[] = [];
  private gamepadId = -1;
  private menuStick = 0;
  private syncGamepadButtons = false;
  device: Device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';

  constructor(scene: HTMLElement, joystick: HTMLElement, knob: HTMLElement, jump: HTMLElement, trick: HTMLElement, private playing: () => boolean) {
    window.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (motionKeys.has(event.code) || gameKeys[event.code] || event.code === 'Enter' || event.code === 'Tab') this.device = 'keyboard';
      const playing = this.playing();
      const movement = motionKeys.has(event.code);
      const action = gameKeys[event.code];
      if (action === 'pause' || (playing && (movement || action))) event.preventDefault();
      if (event.repeat) return;
      if (playing && movement) this.keys.add(event.code);
      if (action && (playing || action === 'pause' || action === 'journal')) this.actions.add(action);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    const loseFocus = () => {
      this.clear();
      this.syncGamepadButtons = true;
    };
    window.addEventListener('blur', loseFocus);
    document.addEventListener('visibilitychange', () => { if (document.hidden) loseFocus(); });
    const nudge = (event: PointerEvent) => {
      const box = joystick.getBoundingClientRect();
      this.touch.copy(stick((event.clientX - box.left - box.width / 2) / (box.width * 0.35),
        (event.clientY - box.top - box.height / 2) / (box.height * 0.35), 0.09));
      knob.style.transform = `translate(${this.touch.x * box.width * 0.32}px, ${this.touch.y * box.height * 0.32}px)`;
    };
    joystick.addEventListener('pointerdown', (event) => {
      if (!this.playing() || this.touching !== undefined) return;
      event.preventDefault();
      this.device = 'touch';
      this.touching = event.pointerId;
      joystick.setPointerCapture(event.pointerId);
      nudge(event);
    });
    joystick.addEventListener('pointermove', (event) => { if (event.pointerId === this.touching) nudge(event); });
    const release = (event: PointerEvent) => {
      if (event.pointerId !== this.touching) return;
      this.touching = undefined;
      this.touch.set(0, 0);
      knob.style.transform = '';
    };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) joystick.addEventListener(name, release as EventListener);
    let lastX = 0, lastY = 0;
    scene.addEventListener('pointerdown', (event: PointerEvent) => {
      if (!this.playing() || this.orbiting !== undefined || event.button !== 0) return;
      if (event.pointerType === 'touch' && event.clientX < innerWidth * 0.43) return;
      this.device = event.pointerType === 'touch' ? 'touch' : 'keyboard';
      this.orbiting = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      scene.setPointerCapture(event.pointerId);
      scene.classList.add('dragging');
    });
    scene.addEventListener('pointermove', (event: PointerEvent) => {
      if (event.pointerId !== this.orbiting) return;
      this.drag.x += event.clientX - lastX;
      this.drag.y += event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      scene.addEventListener(name, (event) => {
        if ((event as PointerEvent).pointerId !== this.orbiting) return;
        this.orbiting = undefined;
        scene.classList.remove('dragging');
      });
    }
    this.resetPointers = () => {
      if (this.touching !== undefined && joystick.hasPointerCapture(this.touching)) joystick.releasePointerCapture(this.touching);
      if (this.orbiting !== undefined && scene.hasPointerCapture(this.orbiting)) scene.releasePointerCapture(this.orbiting);
      knob.style.transform = '';
      scene.classList.remove('dragging');
    };
    for (const [button, action] of [[jump, 'jump'], [trick, 'trick']] as const) {
      button.addEventListener('pointerdown', (event) => {
        if (!this.playing()) return;
        event.preventDefault();
        this.device = 'touch';
        this.actions.add(action);
      });
      button.addEventListener('click', (event) => { if (this.playing() && event.detail === 0) this.actions.add(action); });
    }
  }

  private resetPointers: () => void;

  clear() {
    this.keys.clear();
    this.actions.clear();
    this.touch.set(0, 0);
    this.drag.set(0, 0);
    this.resetPointers();
    this.touching = this.orbiting = undefined;
  }

  private gamepad() {
    try {
      const pads = navigator.getGamepads?.() ?? [];
      const current = pads[this.gamepadId];
      return current?.connected ? current : Array.from(pads).find((pad) => pad?.connected);
    } catch {
      // Some browsers block gamepad access. Keyboard and touch still work.
      this.syncGamepadButtons = true;
      return undefined;
    }
  }

  read(): Controls {
    const keys = this.keys;
    const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const z = Number(keys.has('KeyS')) - Number(keys.has('KeyW'));
    let move = x || z ? new T.Vector2(x, z).normalize() : this.touch.clone();
    let run = x || z ? keys.has('ShiftLeft') || keys.has('ShiftRight') : move.length() > 0.84;
    let orbitX = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
    let orbitY = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
    const pad = this.gamepad();
    if (pad) {
      if (this.gamepadId !== pad.index) {
        this.gamepadId = pad.index;
        this.heldButtons = [];
        this.menuStick = 0;
      }
      const left = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0, 0.17);
      const right = stick(pad.axes[2] ?? 0, pad.axes[3] ?? 0, 0.16);
      const buttons = pad.buttons.map((button) => button.pressed);
      const focused = document.hasFocus();
      const menu = left.y > 0.62 ? 1 : left.y < -0.62 ? -1 : 0;
      if (focused) {
        const movingLocally = move.lengthSq() > 0;
        const lookingLocally = orbitX || orbitY || this.drag.lengthSq();
        if (!movingLocally && !lookingLocally && (left.lengthSq() || right.lengthSq() || buttons.some(Boolean))) this.device = 'controller';
        if (!movingLocally && left.lengthSq()) { move = left; run = left.length() > 0.84; }
        if (!lookingLocally) {
          orbitX = right.x * Math.abs(right.x);
          orbitY = right.y * Math.abs(right.y);
        }
      }
      if (focused && !this.syncGamepadButtons) {
        const mapping = pad.mapping !== 'standard' && nintendoId.test(pad.id) ? rawNintendoActions : gamepadActions;
        for (const [index, action] of Object.entries(mapping)) {
          const button = Number(index);
          if (buttons[button] && !this.heldButtons[button]) this.actions.add(action === 'jump' && !this.playing() ? 'confirm' : action);
        }
        if (menu && menu !== this.menuStick) this.actions.add(menu === 1 ? 'next' : 'previous');
      }
      this.menuStick = menu;
      this.heldButtons = buttons;
      this.syncGamepadButtons = !focused;
    } else if (this.gamepadId !== -1) {
      this.gamepadId = -1;
      this.heldButtons = [];
      this.menuStick = 0;
      if (this.device === 'controller') this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
    }
    const frame = { x: move.x, z: move.y, run, orbitX, orbitY, dragX: this.drag.x, dragY: this.drag.y, actions: new Set(this.actions), device: this.device };
    this.actions.clear();
    this.drag.set(0, 0);
    return frame;
  }
}
