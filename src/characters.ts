import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DOG, PLAYER } from './tuning';

export const CLIPS = {
  player: { idle: 'Idle_7', walk: 'Walking', run: 'Running', jump: 'Jump_Over_Obstacle_2_inplace', intro: 'Wave_One_Hand', celebration: 'Victory_Fist_Pump' },
  tricks: ['jumping_jacks', 'FunnyDancing_01', 'Victory_Fist_Pump', 'Wave_One_Hand', 'air_squat', 'push_up_to_idle', 'ymca_dance', 'Cardio_Dance'],
  dog: { idle: 'dog_idle', walk: 'dog_walk', run: 'dog_run', investigate: 'dog_chigouliang', react: 'dog_yaoweiba' },
};

const shadowTexture = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 3, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(28,36,23,0.43)');
  gradient.addColorStop(0.45, 'rgba(28,36,23,0.23)');
  gradient.addColorStop(1, 'rgba(28,36,23,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
})();

export class Character {
  readonly root = new T.Group();
  readonly shadow: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private mixer: T.AnimationMixer;
  private actions = new Map<string, T.AnimationAction>();
  private active?: T.AnimationAction;
  private retired = new Map<T.AnimationAction, number>();
  private animationTime = 0;
  clip = '';
  finished = false;

  constructor(gltf: GLTF, isDog: boolean) {
    const model = gltf.scene;
    this.root.add(model);
    const size = new T.Box3().setFromObject(model, true).getSize(new T.Vector3());
    model.scale.setScalar((isDog ? DOG.height : PLAYER.height) / size.y);
    model.traverse((object) => {
      if (object instanceof T.SkinnedMesh) {
        object.frustumCulled = false;
        object.castShadow = true;
        object.material.roughness = Math.max(0.76, object.material.roughness);
        object.material.metalness = 0;
      }
    });

    this.mixer = new T.AnimationMixer(model);
    const base = isDog ? CLIPS.dog : CLIPS.player;
    const required = new Set([...Object.values(base), ...(isDog ? [] : CLIPS.tricks)]);
    for (const name of required) {
      const original = T.AnimationClip.findByName(gltf.animations, name);
      if (!original) throw new Error(`Missing animation “${name}”`);
      const clip = original.clone();
      // Pin exported horizontal hip translation. Authored limb poses and vertical bob remain.
      for (const track of clip.tracks) {
        if (!track.name.endsWith(isDog ? 'spine_01.position' : 'mixamorigHips.position')) continue;
        const joint = model.getObjectByName(track.name.split('.')[0]);
        const anchor = joint?.position ?? new T.Vector3(track.values[0], 0, track.values[2]);
        for (let index = 0; index < track.values.length; index += 3) {
          track.values[index] = anchor.x;
          track.values[index + 2] = anchor.z;
          // The controller provides jump elevation. Use the exported tucked pose and landing.
          if (name === CLIPS.player.jump) track.values[index + 1] = joint?.position.y ?? 0.935;
        }
      }
      this.actions.set(name, this.mixer.clipAction(clip));
    }
    this.mixer.addEventListener('finished', (event) => {
      if (event.action === this.active) this.finished = true;
    });
    this.play(base.idle);
    this.update(0);
    const animated = new T.Box3().setFromObject(model, true);
    // Use the animated idle rather than the exported bind pose to align the soles.
    model.position.y = -animated.min.y + 0.006 + (isDog ? 0 : -0.012);
    this.shadow = new T.Mesh(
      new T.PlaneGeometry(isDog ? DOG.shadowWidth : 1.04, isDog ? DOG.shadowLength : 1.03),
      new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.renderOrder = 1;
  }

  play(name: string, once = false, rate = 1, fade = 0.15, restart = false) {
    const next = this.actions.get(name);
    if (!next) return;
    if (this.active === next && !restart) {
      next.setEffectiveTimeScale(rate);
      return;
    }
    const previous = this.active;
    this.active = next;
    this.clip = name;
    this.finished = false;
    this.retired.delete(next);
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate).setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.play();
    if (previous && previous !== next) {
      previous.fadeOut(fade);
      next.fadeIn(fade);
      this.retired.set(previous, this.animationTime + fade);
    }
  }

  update(dt: number) {
    this.animationTime += dt;
    this.mixer.update(dt);
    for (const [action, end] of this.retired) {
      if (end > this.animationTime) continue;
      action.stop();
      this.retired.delete(action);
    }
  }

  placeShadow(height: number) {
    this.shadow.visible = this.root.visible;
    this.shadow.position.set(this.root.position.x, height + 0.024, this.root.position.z);
    this.shadow.rotation.z = this.root.rotation.y;
    this.shadow.material.opacity = T.MathUtils.clamp(1 - (this.root.position.y - height) * 0.7, 0.16, 1);
  }
}

export async function loadCharacters(onProgress: (fraction: number) => void) {
  const paths = ['josephine/animated-adventurer.glb', 'ramona/animated-ramona.glb'];
  const fractions = [0, 0];
  const loader = new GLTFLoader();
  const [player, dog] = await Promise.all(paths.map(async (path, index) => {
    try {
      const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/characters/${path}`, (event) => {
        const sizes = [17706288, 17825616];
        fractions[index] = Math.min(0.98, event.loaded / (event.total || sizes[index]));
        onProgress((fractions[0] + fractions[1]) * 0.5);
      });
      const character = new Character(gltf, index === 1);
      fractions[index] = 1;
      onProgress((fractions[0] + fractions[1]) * 0.5);
      return character;
    } catch (error) {
      throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }));
  return { player, dog };
}
