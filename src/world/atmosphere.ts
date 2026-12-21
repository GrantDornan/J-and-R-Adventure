import * as T from 'three';
import { FALLS, LAKE, riverZ, WATER } from './landscape';

export function buildAtmosphere(scene: T.Scene) {
  const horizon = new T.Color(0xdbe9d0);
  const sunDirection = new T.Vector3(-0.51, 0.7, 0.47).normalize();
  scene.background = horizon;
  scene.fog = new T.FogExp2(horizon, 0.0038);
  const sky = new T.Mesh(new T.SphereGeometry(620, 32, 18), new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: horizon.clone() }, upper: { value: new T.Color(0x6baec8) },
      sunlight: { value: new T.Color(0xffdfac) }, sunDirection: { value: sunDirection },
    },
    vertexShader: `
      varying vec3 dome;
      void main() {
        dome = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform vec3 horizon, upper, sunlight, sunDirection;
      varying vec3 dome;
      void main() {
        vec3 ray = normalize(dome);
        vec3 color = mix(horizon, upper, pow(smoothstep(-.06, .73, ray.y), .57));
        float towardSun = max(dot(ray, sunDirection), 0.);
        color = mix(color, sunlight, pow(towardSun, 10.) * .42);
        color += vec3(.52,.29,.09) * smoothstep(.9991, .9997, towardSun);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  const hemisphere = new T.HemisphereLight(0xf2f5e4, 0x8b9570, 2.15);
  const sun = new T.DirectionalLight(0xffdfb6, 2.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
  sun.shadow.normalBias = 0.115;
  sun.shadow.bias = -0.00013;
  sun.shadow.radius = 3;
  scene.add(hemisphere, sun, sun.target);

  const cloudGeometry = new T.IcosahedronGeometry(1, 2);
  const cloudTints = [0xf0ebd8, 0xf7efd9, 0xf7f2df, 0xe6eeeb];
  const clouds = [
    [-132, 55, -140, 1.04], [-69, 59, -211, 0.95], [35, 64, -223, 1.18],
    [127, 62, -153, 1.25], [200, 60, -57, 1.2], [-188, 58, -37, 1.2],
    [152, 68, 111, 1.15], [-62, 80, 174, 1.3],
  ].map(([x, y, z, size], index) => {
    const cloud = new T.Group();
    cloud.position.set(x, y, z);
    for (const [dx, dy, dz, sx, sy, sz] of [[-15,-0.6,0,17,2.6,5],[0,0,0,22,3.9,6],[10,3,-1,12,4.7,7],[22,-1,0,15,2.2,4],[-4,3.9,1,12,5,6]]) {
      const puff = new T.Mesh(cloudGeometry, new T.MeshBasicMaterial({color: cloudTints[index % cloudTints.length], fog: false}));
      puff.scale.set(sx * size, sy * size, sz * size);
      puff.position.set(dx * size, dy * size, dz * size);
      cloud.add(puff);
    }
    scene.add(cloud);
    return { cloud, x };
  });

  const peaks = new T.Group();
  let seed = 81;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (const [z, offset, color, count] of [[-256, -13, 0x83a2a0, 11], [-322, 0, 0x7c9ca6, 12], [-215, 41, 0x91a48c, 9]]) {
    for (let i = 0; i < count; i++) {
      const radius = 34 + random() * 40, height = 19 + random() * (z < -220 ? 58 : 26);
      const geo = new T.ConeGeometry(radius, height, 5, 1);
      geo.rotateY(random() * 3);
      const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({color, flatShading: true}));
      mesh.position.set((i - count / 2) * 51 + offset, height * 0.45 - 7, z + random() * 15);
      mesh.scale.z = 0.62 + random() * 0.3;
      peaks.add(mesh);
    }
  }
  for (const [x, z, width, height] of [[-170,-77,32,26],[-179,41,44,23],[-209,110,59,34],[174,-91,35,23],[195,54,56,20],[7,173,55,16],[88,166,46,13]]) {
    const mesh = new T.Mesh(new T.IcosahedronGeometry(1, 2), new T.MeshLambertMaterial({ color: 0x89a27e, flatShading: true }));
    mesh.position.set(x, -1, z);
    mesh.scale.set(width, height, width * 0.8);
    peaks.add(mesh);
  }
  scene.add(peaks);

  const update = (time: number, focus: T.Vector3, camera: T.Camera) => {
    sky.position.copy(camera.position);
    const x = Math.round(focus.x / 0.7) * 0.7;
    const z = Math.round(focus.z / 0.7) * 0.7;
    sun.target.position.set(x, focus.y, z);
    sun.position.copy(sun.target.position).addScaledVector(sunDirection, 63);
    for (const {cloud, x: start} of clouds) cloud.position.x = start + Math.sin(time * 0.019) * 15;
  };
  function dusk(active: boolean) {
    sky.material.uniforms.horizon.value.setHex(active ? 0x424667 : 0xdbe9d0);
    sky.material.uniforms.upper.value.setHex(active ? 0x09152e : 0x6baec8);
    sky.material.uniforms.sunlight.value.setHex(active ? 0x534969 : 0xffdfac);
    (scene.fog as T.FogExp2).color.copy(sky.material.uniforms.horizon.value);
    hemisphere.intensity = active ? 0.66 : 2.15;
    sun.intensity = active ? 0.29 : 2.35;
    for (const {cloud} of clouds) cloud.visible = !active;
  }
  return {update, dusk};
}

export function buildWater(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      lake: { value: new T.Vector4(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz) },
      deep: { value: new T.Color(0x278c98) },
      edge: { value: new T.Color(0x71b9a1) },
      highlight: { value: new T.Color(0xd7ede0) },
      fogColor: { value: new T.Color(0xdbe9d0) },
    },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 world;
      uniform float time;
      uniform vec4 lake;
      uniform vec3 deep, edge, highlight, fogColor;
      void main() {
        vec2 p = world.xz;
        float center = 4.5 + sin((p.x - 2.) / 16.) * 2.8 + sin((p.x - 2.) / 37.) * 1.2;
        float r = abs(p.y - center) / (6.6 + sin(p.x * .11) * .55);
        if (p.x > 109.) r = 3.;
        float l = length((p - lake.xy) / (lake.zw * 1.018));
        float shore = min(r, l);
        if (shore > 1.05 || p.x < -149.) discard;
        float stream = 1. - smoothstep(.77, .97, l);
        float wave = sin(p.y * 2.6 + sin((p.x - time * mix(1.7,.3,stream)) * .91) * .93 + time * 1.56);
        float wave2 = sin(p.y * 5.3 + p.x * .8 - time * .95);
        float line = smoothstep(.94, .997, wave) * smoothstep(.23,.81,sin(p.x * .58 - time * mix(.8,.19,stream) + p.y * .46));
        float shoreLight = smoothstep(.55,.99,shore);
        vec3 color = mix(deep, edge, .23 + shoreLight * .72 + wave2 * .035 + wave * .044);
        color = mix(color, highlight, line * .57 + smoothstep(.94,1.05,shore) * .23);
        float dist = length(cameraPosition - world);
        color = mix(color, fogColor, 1. - exp(-pow(dist * .004, 2.)));
        gl_FragColor = vec4(color, .94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const water = new T.Mesh(new T.PlaneGeometry(335, 117), material);
  water.rotation.x = -Math.PI / 2;
  water.position.set(5, WATER, -1);
  water.renderOrder = 2;
  scene.add(water);

  const falling = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { time: material.uniforms.time },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      void main(){
        float flow = sin(vUv.x * 60. + sin(vUv.y * 17. + time * 3.) * 1.8);
        float foam = smoothstep(.53,.92,flow) * .54 + (1.-vUv.y)*.37;
        vec3 color = mix(vec3(.21,.62,.64), vec3(.91,.98,.91), foam);
        gl_FragColor = vec4(color, .84);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const fall = new T.Mesh(new T.PlaneGeometry(7.1, 8.4, 9, 1), falling);
  fall.rotation.y = Math.PI / 2;
  fall.position.set(FALLS.x - 1.77, 4.16, riverZ(FALLS.x));
  fall.renderOrder = 3;
  scene.add(fall);

  const bubbles = new T.BufferGeometry();
  const positions = new Float32Array(56 * 3);
  bubbles.setAttribute('position', new T.BufferAttribute(positions, 3));
  const spray = new T.Points(bubbles, new T.PointsMaterial({ color: 0xe3f4e5, size: 0.15, transparent: true, opacity: 0.6, depthWrite: false }));
  spray.frustumCulled = false;
  spray.renderOrder = 4;
  scene.add(spray);
  return (time: number) => {
    material.uniforms.time.value = time;
    for (let i = 0; i < 56; i++) {
      const age = (time * (0.31 + i % 5 * 0.06) + i * 0.671) % 1;
      positions[i * 3] = FALLS.x - 1 + age * (4 + i % 3);
      positions[i * 3 + 1] = WATER + Math.sin(age * Math.PI) * (0.6 + i % 4 * 0.28);
      positions[i * 3 + 2] = riverZ(FALLS.x) + Math.sin(i * 67.1) * (1.8 + age);
    }
    bubbles.attributes.position.needsUpdate = true;
  };
}
