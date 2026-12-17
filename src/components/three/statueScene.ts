// La estatua en 3D real: busto de mármol escaneado (Poly Haven, CC0) con kintsugi o grietas en tiempo real.
import {
  ACESFilmicToneMapping,
  Clock,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { HeroLook } from '../../lib/hero';

/** Cómo se ve cada estado del juego sobre el mármol. */
const LOOKS: Record<HeroLook, { vein: number; width: number; color: [number, number, number]; metal: number; rough: number; glow: number; marbleRough: number; dull: number }> = {
  raw: { vein: 0, width: 0.03, color: [1, 0.75, 0.35], metal: 1, rough: 0.25, glow: 0, marbleRough: 0.78, dull: 0.12 },
  plain: { vein: 0, width: 0.03, color: [1, 0.75, 0.35], metal: 1, rough: 0.25, glow: 0, marbleRough: 0.38, dull: 0 },
  gold1: { vein: 0.55, width: 0.042, color: [1, 0.74, 0.32], metal: 1, rough: 0.2, glow: 0.18, marbleRough: 0.34, dull: 0 },
  gold2: { vein: 1.0, width: 0.085, color: [1, 0.72, 0.3], metal: 1, rough: 0.18, glow: 0.28, marbleRough: 0.32, dull: 0 },
  cracked: { vein: 0.45, width: 0.022, color: [0.1, 0.085, 0.07], metal: 0, rough: 0.9, glow: 0, marbleRough: 0.5, dull: 0.1 },
  broken: { vein: 0.95, width: 0.04, color: [0.06, 0.05, 0.045], metal: 0, rough: 0.95, glow: 0, marbleRough: 0.6, dull: 0.3 },
};

const VEIN_GLSL = /* glsl */ `
uniform float uVein;
uniform float uWidth;
uniform vec3 uVeinColor;
uniform float uVeinMetal;
uniform float uVeinRough;
uniform float uGlow;
uniform float uTime;
uniform float uMarbleRough;
uniform float uDull;
varying vec3 vObjPos;
vec3 kHash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453123);
}
// Distancia al borde entre celdas de Voronoi (F2 - F1) y un azar por celda para revelar de a poco.
vec2 kVoro(vec3 x) {
  vec3 p = floor(x);
  vec3 f = fract(x);
  float f1 = 8.0;
  float f2 = 8.0;
  float id = 0.0;
  for (int k = -1; k <= 1; k++)
  for (int j = -1; j <= 1; j++)
  for (int i = -1; i <= 1; i++) {
    vec3 b = vec3(float(i), float(j), float(k));
    vec3 r = b - f + kHash3(p + b);
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; id = kHash3(p + b + 17.0).x; }
    else if (d < f2) { f2 = d; }
  }
  return vec2(sqrt(f2) - sqrt(f1), id);
}
float kintsugi() {
  if (uVein <= 0.0) return 0.0;
  vec3 q = vObjPos * 7.0;
  q += 0.35 * sin(q.yzx * 2.3 + q.zxy * 1.7);  // grietas orgánicas
  vec2 v = kVoro(q);
  float line = 1.0 - smoothstep(uWidth * 0.5, uWidth, v.x);
  float reveal = step(v.y, uVein);
  return line * reveal;
}
`;

export class StatueScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(24, 1, 0.05, 50);
  private pivot = new Group();
  private mats: MeshStandardMaterial[] = [];
  private uniforms = {
    uVein: { value: 0 },
    uWidth: { value: 0.03 },
    uVeinColor: { value: new Color(1, 0.75, 0.35) },
    uVeinMetal: { value: 1 },
    uVeinRough: { value: 0.25 },
    uGlow: { value: 0 },
    uTime: { value: 0 },
    uMarbleRough: { value: 0.38 },
    uDull: { value: 0 },
  };
  private target = { ...LOOKS.plain };
  private clock = new Clock();
  private raf = 0;
  private running = false;
  private yaw = -0.35;
  private yawVel = 0;
  private dragging = false;
  private lastX = 0;
  private idle = 0;
  private reduce = false;
  private key: DirectionalLight;
  private rim: DirectionalLight;
  private hemi: HemisphereLight;
  ready: Promise<void>;

  constructor(private canvas: HTMLCanvasElement, modelUrl: string, look: HeroLook, dark: boolean) {
    this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x000000, 0);

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Luz de estudio: clave cálida, contra dorada que recorta la silueta y relleno suave.
    this.key = new DirectionalLight(new Color(1.0, 0.9, 0.78), 2.4);
    this.key.position.set(-1.2, 1.6, 1.8);
    this.rim = new DirectionalLight(new Color(1.0, 0.78, 0.45), 2.2);
    this.rim.position.set(1.6, 1.2, -1.6);
    this.hemi = new HemisphereLight(0xfff4e0, 0x2a2218, 0.5);
    this.scene.add(this.key, this.rim, this.hemi, this.pivot);
    this.setDark(dark);

    this.camera.position.set(0, 0.62, 2.75);
    this.camera.lookAt(new Vector3(0, 0.5, 0));
    this.setLook(look, true);

    this.ready = new Promise((resolve, reject) => {
      new GLTFLoader().load(
        modelUrl,
        (gltf) => {
          gltf.scene.traverse((o) => {
            const m = o as Mesh;
            if (!m.isMesh) return;
            const mat = m.material as MeshStandardMaterial;
            mat.envMapIntensity = 1.0;
            mat.onBeforeCompile = (shader) => {
              Object.assign(shader.uniforms, this.uniforms);
              shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;')
                .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;');
              shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', '#include <common>\n' + VEIN_GLSL)
                .replace(
                  '#include <metalnessmap_fragment>',
                  `#include <metalnessmap_fragment>
                  roughnessFactor = clamp(roughnessFactor * 0.35 + uMarbleRough, 0.04, 1.0);
                  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))) * 0.82, uDull);
                  float kv = kintsugi();
                  diffuseColor.rgb = mix(diffuseColor.rgb, uVeinColor, kv);
                  metalnessFactor = mix(metalnessFactor, uVeinMetal, kv);
                  roughnessFactor = mix(roughnessFactor, uVeinRough, kv);`,
                )
                .replace(
                  '#include <emissivemap_fragment>',
                  `#include <emissivemap_fragment>
                  totalEmissiveRadiance += uVeinColor * kintsugi() * uGlow * (0.75 + 0.25 * sin(uTime * 1.6 + vObjPos.y * 9.0));`,
                );
            };
            mat.needsUpdate = true;
            this.mats.push(mat);
          });
          this.pivot.add(gltf.scene);
          this.resize();
          this.renderOnce();
          resolve();
        },
        undefined,
        (e) => reject(e),
      );
    });
  }

  setDark(dark: boolean) {
    this.key.intensity = dark ? 2.6 : 2.4;
    this.rim.intensity = dark ? 3.2 : 2.0;
    this.hemi.intensity = dark ? 0.25 : 0.55;
    this.renderer.toneMappingExposure = dark ? 1.0 : 1.08;
  }

  setLook(look: HeroLook, instant = false) {
    this.target = { ...LOOKS[look] };
    if (instant) {
      const u = this.uniforms;
      u.uVein.value = this.target.vein;
      u.uWidth.value = this.target.width;
      u.uVeinColor.value.setRGB(...this.target.color);
      u.uVeinMetal.value = this.target.metal;
      u.uVeinRough.value = this.target.rough;
      u.uGlow.value = this.target.glow;
      u.uMarbleRough.value = this.target.marbleRough;
      u.uDull.value = this.target.dull;
    }
  }

  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Arrastrar con el dedo gira el busto; al soltar sigue con inercia y vuelve a su vaivén.
  pointerDown(x: number) {
    this.dragging = true;
    this.lastX = x;
    this.yawVel = 0;
  }
  pointerMove(x: number) {
    if (!this.dragging) return;
    const dx = x - this.lastX;
    this.lastX = x;
    const d = (dx / Math.max(1, this.canvas.clientWidth)) * Math.PI * 1.6;
    this.yaw += d;
    this.yawVel = d * 60;
    this.idle = 0;
  }
  pointerUp() {
    this.dragging = false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    // Hasta 30 cuadros por segundo: igual de suave para una estatua que respira, la mitad de batería.
    let last = 0;
    const loop = (now: number) => {
      if (!this.running) return;
      if (now - last >= 32 || this.dragging) {
        last = now;
        this.tick();
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private tick() {
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    const u = this.uniforms;
    const k = 1 - Math.exp(-dt * 2.2); // transición suave entre estados
    u.uVein.value += (this.target.vein - u.uVein.value) * k;
    u.uWidth.value += (this.target.width - u.uWidth.value) * k;
    u.uVeinColor.value.lerp(new Color(...this.target.color), k);
    u.uVeinMetal.value += (this.target.metal - u.uVeinMetal.value) * k;
    u.uVeinRough.value += (this.target.rough - u.uVeinRough.value) * k;
    u.uGlow.value += (this.target.glow - u.uGlow.value) * k;
    u.uMarbleRough.value += (this.target.marbleRough - u.uMarbleRough.value) * k;
    u.uDull.value += (this.target.dull - u.uDull.value) * k;
    u.uTime.value = t;
    if (!this.dragging) {
      this.idle += dt;
      this.yaw += this.yawVel * dt;
      this.yawVel *= Math.exp(-dt * 3);
      if (!this.reduce && this.idle > 1.2) {
        const rest = -0.35 + Math.sin(t * 0.35) * 0.45; // vaivén lento para mostrar el perfil
        this.yaw += (rest - this.yaw) * (1 - Math.exp(-dt * 0.6));
      }
    }
    this.pivot.rotation.y = this.yaw;
    this.pivot.position.y = this.reduce ? 0 : Math.sin(t * 0.9) * 0.012;
    this.renderer.render(this.scene, this.camera);
  }

  renderOnce() {
    this.pivot.rotation.y = this.yaw;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.mats.forEach((m) => m.dispose());
    this.renderer.dispose();
  }
}
