// ═══════════════════════════════════════════════════════════════
//  3D World Explorer — world.js
//  Features: Procedural terrain, collision detection, trees,
//            water, dynamic sky, day/night cycle, first-person controls
// ═══════════════════════════════════════════════════════════════

/* globals THREE */

// ── CONFIG ───────────────────────────────────────────────────────
const CFG = {
  TERRAIN: {
    SIZE: 512,           // world-space size
    SEGMENTS: 128,       // mesh grid resolution
    HEIGHT_SCALE: 52,    // max terrain height
    OCTAVES: 7,          // noise octaves
  },
  PLAYER: {
    HEIGHT: 3.2,         // eye height
    SPEED: 18,
    SPRINT: 38,
    JUMP_VEL: 22,
    GRAVITY: -55,
    STEP_SIZE: 0.42,     // max vertical step the player can climb
    RADIUS: 1.2,         // collision capsule radius
  },
  TREES: {
    COUNT: 700,
    MIN_HEIGHT: 8,
    MAX_HEIGHT: 22,
    COLLISION_RADIUS: 2.8,
  },
  ROCKS: {
    COUNT: 300,
  },
  WATER: {
    LEVEL: 2.5,
  },
  DAY_CYCLE: 200,        // seconds for full day/night cycle (0 = disabled)
};

// ── NOISE (Value Noise) ──────────────────────────────────────────
class ValueNoise {
  constructor(seed = 42) {
    this.p = new Uint8Array(512);
    for (let i = 0; i < 256; i++) this.p[i] = i;
    // deterministic shuffle
    let s = seed;
    for (let i = 255; i > 0; i--) {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      const j = (Math.abs(s) % (i + 1));
      [this.p[i], this.p[j]] = [this.p[j], this.p[i]];
    }
    for (let i = 0; i < 256; i++) this.p[256 + i] = this.p[i];
  }
  fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  lerp(a, b, t) { return a + t * (b - a); }
  noise2(x, z) {
    const xi = Math.floor(x) & 255, zi = Math.floor(z) & 255;
    const xf = x - Math.floor(x), zf = z - Math.floor(z);
    const u = this.fade(xf), v = this.fade(zf);
    const aa = this.p[this.p[xi] + zi];
    const ab = this.p[this.p[xi] + zi + 1];
    const ba = this.p[this.p[xi + 1] + zi];
    const bb = this.p[this.p[xi + 1] + zi + 1];
    return this.lerp(
      this.lerp(((aa * 127.1 + 311.7) % 1 + 1) % 1,
                ((ba * 127.1 + 311.7) % 1 + 1) % 1, u),
      this.lerp(((ab * 127.1 + 311.7) % 1 + 1) % 1,
                ((bb * 127.1 + 311.7) % 1 + 1) % 1, u), v) * 2 - 1;
  }
  octave(x, z, octs, lacunarity = 2, gain = 0.5) {
    let v = 0, amp = 1, freq = 1, max = 0;
    for (let i = 0; i < octs; i++) {
      v += this.noise2(x * freq, z * freq) * amp;
      max += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return v / max;
  }
}

// ── MAIN CLASS ───────────────────────────────────────────────────
class World3D {
  constructor() {
    this.canvas = document.getElementById('world-canvas');
    this.keys = {};
    this.velocity = new THREE.Vector3();
    this.onGround = false;
    this.noise = new ValueNoise(137);
    this.trees = [];          // { mesh, position, radius }
    this.rocks = [];          // { mesh, position, radius }
    this.collidables = [];    // combined list
    this.clock = new THREE.Clock();
    this.frameCount = 0;
    this.fpsTime = 0;
    this.dayTime = 0;         // 0..1
    this.prevSpeed = 0;

    // DOM refs
    this.posDisplay  = document.getElementById('pos-display');
    this.altDisplay  = document.getElementById('alt-display');
    this.speedDisplay= document.getElementById('speed-display');
    this.fpsDisplay  = document.getElementById('fps-display');
    this.biomeBadge  = document.getElementById('biome-badge');

    this.init();
  }

  // ── INIT ─────────────────────────────────────────────────────
  init() {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x6fa8dc, 0.006);

    // Camera
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);

    // Controls (PointerLock)
    this.controls = new THREE.PointerLockControls(this.camera, document.body);
    this.scene.add(this.controls.getObject());

    // Build world
    this.buildSky();
    this.buildLighting();
    this.buildTerrain();
    this.buildWater();
    this.buildVegetation();
    this.buildRocks();
    this.buildDistantMountains();

    // Spawn player
    this.spawnPlayer();

    // Events
    this.bindEvents();

    // Start loop
    this.renderer.setAnimationLoop(this.loop.bind(this));
  }

  // ── SKY ───────────────────────────────────────────────────────
  buildSky() {
    // Procedural sky sphere
    const skyGeo = new THREE.SphereGeometry(1800, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3).normalize() },
        uDayFactor: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main(){
          vWorldPos = (modelMatrix * vec4(position,1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        }`,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uDayFactor;
        varying vec3 vWorldPos;
        void main(){
          vec3 dir = normalize(vWorldPos);
          float y = clamp(dir.y, 0.0, 1.0);
          // Day sky gradient
          vec3 zenith  = mix(vec3(0.07,0.13,0.28), vec3(0.02,0.05,0.22), uDayFactor);
          vec3 horizon = mix(vec3(0.28,0.14,0.08), vec3(0.55,0.75,0.95), uDayFactor);
          vec3 sky = mix(horizon, zenith, pow(y, 0.5));
          // Sun
          float sun = max(dot(dir, uSunDir), 0.0);
          vec3 sunColor = mix(vec3(1.0,0.6,0.2), vec3(1.0,0.98,0.9), uDayFactor);
          sky += sunColor * pow(sun, 120.0) * 3.0;
          sky += sunColor * pow(sun, 8.0) * 0.4;
          // Night stars
          float starField = fract(sin(dot(dir, vec3(127.1,311.7,74.7)))*43758.5);
          float stars = smoothstep(0.998, 1.0, starField) * (1.0 - uDayFactor);
          sky += stars;
          gl_FragColor = vec4(sky, 1.0);
        }`,
      side: THREE.BackSide,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);
    this.skyMat = skyMat;
  }

  // ── LIGHTING ─────────────────────────────────────────────────
  buildLighting() {
    // Ambient
    this.ambientLight = new THREE.AmbientLight(0x334466, 0.9);
    this.scene.add(this.ambientLight);

    // Sun / directional
    this.sunLight = new THREE.DirectionalLight(0xfff7e0, 2.2);
    this.sunLight.position.set(200, 280, 100);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 900;
    this.sunLight.shadow.camera.left = -350;
    this.sunLight.shadow.camera.right = 350;
    this.sunLight.shadow.camera.top = 350;
    this.sunLight.shadow.camera.bottom = -350;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Hemisphere sky/ground fill
    this.hemiLight = new THREE.HemisphereLight(0x80b0e0, 0x405028, 0.7);
    this.scene.add(this.hemiLight);
  }

  // ── TERRAIN ──────────────────────────────────────────────────
  buildTerrain() {
    const { SIZE, SEGMENTS, HEIGHT_SCALE, OCTAVES } = CFG.TERRAIN;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const color = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nx = x / SIZE * 3.5;
      const nz = z / SIZE * 3.5;

      // Multi-octave noise for natural terrain
      let h = this.noise.octave(nx, nz, OCTAVES, 2.0, 0.52);
      // Ridge-like mountains
      const ridge = 1.0 - Math.abs(this.noise.octave(nx * 0.5, nz * 0.5, 4));
      h = h * 0.7 + ridge * ridge * 0.4;
      // Flatten near centre for player spawn
      const d = Math.sqrt(x * x + z * z) / (SIZE * 0.5);
      const flatten = 1.0 - Math.exp(-d * d * 6.0);
      const finalH = h * HEIGHT_SCALE * flatten;
      pos.setY(i, finalH);

      // Vertex colour based on height
      const rel = finalH / HEIGHT_SCALE;
      let r, g, b;
      if (finalH < CFG.WATER.LEVEL + 0.5) {
        // Sandy shore
        r = 0.80; g = 0.73; b = 0.52;
      } else if (rel < 0.18) {
        // Lush grass
        r = 0.24 + Math.random() * 0.04; g = 0.48 + Math.random() * 0.05; b = 0.18;
      } else if (rel < 0.42) {
        // Forest green
        r = 0.20; g = 0.38; b = 0.15;
      } else if (rel < 0.65) {
        // Rocky slope
        r = 0.48 + Math.random() * 0.08; g = 0.44; b = 0.38;
      } else {
        // Snow cap
        const t = (rel - 0.65) / 0.35;
        r = 0.55 + t * 0.45; g = 0.55 + t * 0.45; b = 0.55 + t * 0.45;
      }
      color[i * 3]     = r;
      color[i * 3 + 1] = g;
      color[i * 3 + 2] = b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    });

    this.terrain = new THREE.Mesh(geo, mat);
    this.terrain.receiveShadow = true;
    this.terrain.castShadow = false;
    this.scene.add(this.terrain);

    // Store heightmap for efficient height lookup
    this.terrainPos = pos;
    this.terrainSegments = SEGMENTS;
    this.terrainSize = SIZE;
    this.terrainHeightScale = HEIGHT_SCALE;
  }

  // Get terrain height at world (x, z) using bilinear interpolation
  getTerrainHeight(wx, wz) {
    const S = this.terrainSize;
    const N = this.terrainSegments;
    const hx = (wx / S + 0.5) * N;
    const hz = (wz / S + 0.5) * N;
    const ix = Math.floor(hx), iz = Math.floor(hz);
    const fx = hx - ix, fz = hz - iz;

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const idx = (r, c) => clamp(r, 0, N) * (N + 1) + clamp(c, 0, N);

    const y00 = this.terrainPos.getY(idx(iz    , ix    ));
    const y10 = this.terrainPos.getY(idx(iz    , ix + 1));
    const y01 = this.terrainPos.getY(idx(iz + 1, ix    ));
    const y11 = this.terrainPos.getY(idx(iz + 1, ix + 1));

    return y00 * (1-fx)*(1-fz) + y10 * fx*(1-fz) + y01 * (1-fx)*fz + y11 * fx*fz;
  }

  // ── WATER ────────────────────────────────────────────────────
  buildWater() {
    const geo = new THREE.PlaneGeometry(CFG.TERRAIN.SIZE, CFG.TERRAIN.SIZE, 64, 64);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime:  { value: 0 },
        uDeep:  { value: new THREE.Color(0x0a3a5c) },
        uShallow:{ value: new THREE.Color(0x1a8fb0) },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vHeight;
        void main(){
          vUv = uv;
          vec3 pos = position;
          float wave =
            sin(pos.x * 0.04 + uTime * 1.2) * 0.35 +
            sin(pos.z * 0.05 + uTime * 0.9 + 1.3) * 0.25 +
            sin((pos.x + pos.z) * 0.03 + uTime * 1.5) * 0.2;
          pos.y += wave;
          vHeight = wave;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        varying vec2 vUv;
        varying float vHeight;
        void main(){
          float t = clamp((vHeight + 0.8) / 1.6, 0.0, 1.0);
          vec3 col = mix(uDeep, uShallow, t);
          // Fresnel-like rim
          float edge = abs(vUv.x - 0.5) * 2.0;
          col += 0.15 * edge * edge;
          gl_FragColor = vec4(col, 0.82);
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.waterMesh = new THREE.Mesh(geo, mat);
    this.waterMesh.position.y = CFG.WATER.LEVEL;
    this.waterMesh.renderOrder = 1;
    this.scene.add(this.waterMesh);
    this.waterMat = mat;
  }

  // ── VEGETATION ───────────────────────────────────────────────
  buildVegetation() {
    const { SIZE } = CFG.TERRAIN;
    const { COUNT, MIN_HEIGHT, MAX_HEIGHT, COLLISION_RADIUS } = CFG.TREES;

    // Shared geometries / materials for trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d1e, roughness: 0.95 });
    const leaf1Mat = new THREE.MeshStandardMaterial({ color: 0x2d6a2a, roughness: 0.9 });
    const leaf2Mat = new THREE.MeshStandardMaterial({ color: 0x1f4d1b, roughness: 0.9 });
    const palmMat  = new THREE.MeshStandardMaterial({ color: 0x9ab850, roughness: 0.85 });

    for (let i = 0; i < COUNT; i++) {
      const x = (Math.random() - 0.5) * (SIZE - 30);
      const z = (Math.random() - 0.5) * (SIZE - 30);
      const h = this.getTerrainHeight(x, z);

      // Only place trees in valid height range
      if (h < CFG.WATER.LEVEL + 1.5 || h > CFG.TERRAIN.HEIGHT_SCALE * 0.62) continue;

      const treeGroup = new THREE.Group();
      const treeH = MIN_HEIGHT + Math.random() * (MAX_HEIGHT - MIN_HEIGHT);

      // Decide tree type by height zone
      const rel = h / CFG.TERRAIN.HEIGHT_SCALE;
      let treeType = rel < 0.18 ? 'palm' : rel < 0.5 ? 'pine' : 'fir';

      if (treeType === 'palm') {
        // Palm trunk
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, treeH, 7), trunkMat);
        trunk.position.y = treeH / 2;
        treeGroup.add(trunk);
        // Palm leaves (fans)
        for (let l = 0; l < 6; l++) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3.5, 5), palmMat);
          leaf.position.set(
            Math.cos(l / 6 * Math.PI * 2) * 1.8,
            treeH,
            Math.sin(l / 6 * Math.PI * 2) * 1.8
          );
          leaf.rotation.z = 0.8;
          leaf.rotation.y = l / 6 * Math.PI * 2;
          treeGroup.add(leaf);
        }
      } else if (treeType === 'pine') {
        // Pine trunk
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, treeH * 0.55, 8), trunkMat);
        trunk.position.y = treeH * 0.275;
        treeGroup.add(trunk);
        // Layered cones
        for (let l = 0; l < 4; l++) {
          const r = (4 - l) * 1.3;
          const ly = treeH * 0.35 + l * treeH * 0.17;
          const cone = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.4, 8), l % 2 === 0 ? leaf1Mat : leaf2Mat);
          cone.position.y = ly;
          treeGroup.add(cone);
        }
      } else {
        // Fir / alpine
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, treeH * 0.6, 7), trunkMat);
        trunk.position.y = treeH * 0.3;
        treeGroup.add(trunk);
        for (let l = 0; l < 5; l++) {
          const r = (5 - l) * 0.85;
          const cone = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 7), l % 2 === 0 ? leaf1Mat : leaf2Mat);
          cone.position.y = treeH * 0.38 + l * treeH * 0.14;
          treeGroup.add(cone);
        }
      }

      treeGroup.position.set(x, h, z);
      treeGroup.rotation.y = Math.random() * Math.PI * 2;
      treeGroup.castShadow = true;
      treeGroup.receiveShadow = true;
      this.scene.add(treeGroup);

      const entry = { position: new THREE.Vector3(x, h, z), radius: COLLISION_RADIUS * (treeH / MAX_HEIGHT) };
      this.trees.push(entry);
      this.collidables.push(entry);
    }
  }

  // ── ROCKS ────────────────────────────────────────────────────
  buildRocks() {
    const { SIZE } = CFG.TERRAIN;
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6055, roughness: 0.95 });

    for (let i = 0; i < CFG.ROCKS.COUNT; i++) {
      const x = (Math.random() - 0.5) * (SIZE - 20);
      const z = (Math.random() - 0.5) * (SIZE - 20);
      const h = this.getTerrainHeight(x, z);
      if (h < CFG.WATER.LEVEL) continue;

      const s = 0.8 + Math.random() * 3.2;
      const geo = new THREE.DodecahedronGeometry(s, 0);
      // randomise vertex positions for craggy look
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        pos.setXYZ(v,
          pos.getX(v) * (0.8 + Math.random() * 0.4),
          pos.getY(v) * (0.7 + Math.random() * 0.6),
          pos.getZ(v) * (0.8 + Math.random() * 0.4)
        );
      }
      geo.computeVertexNormals();

      const rock = new THREE.Mesh(geo, rockMat);
      rock.position.set(x, h + s * 0.35, z);
      rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);

      const entry = { position: new THREE.Vector3(x, h, z), radius: s * 1.05 };
      this.rocks.push(entry);
      this.collidables.push(entry);
    }
  }

  // ── DISTANT MOUNTAINS (billboard ranges) ────────────────────
  buildDistantMountains() {
    const colors = [0x2a3a4a, 0x1e2d3d, 0x354555];
    for (let ring = 0; ring < 3; ring++) {
      const r = 380 + ring * 120;
      const count = 18 + ring * 6;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + ring * 0.4;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const h = 60 + Math.random() * 140 - ring * 10;
        const w = 60 + Math.random() * 80;
        const geo = new THREE.ConeGeometry(w, h, 5 + Math.floor(Math.random() * 3));
        const mat = new THREE.MeshStandardMaterial({ color: colors[ring], roughness: 1, fog: true });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, h / 2 - 5, z);
        m.rotation.y = Math.random() * Math.PI;
        this.scene.add(m);
      }
    }
  }

  // ── PLAYER SPAWN ─────────────────────────────────────────────
  spawnPlayer() {
    const spawnH = this.getTerrainHeight(0, 0);
    this.controls.getObject().position.set(0, Math.max(spawnH, CFG.WATER.LEVEL) + CFG.PLAYER.HEIGHT, 0);
  }

  // ── COLLISION ────────────────────────────────────────────────
  resolveCollision(pos) {
    const RADIUS = CFG.PLAYER.RADIUS;
    for (const obj of this.collidables) {
      const dx = pos.x - obj.position.x;
      const dz = pos.z - obj.position.z;
      const dist2 = dx * dx + dz * dz;
      const minD = RADIUS + obj.radius;
      if (dist2 < minD * minD && dist2 > 0.0001) {
        const dist = Math.sqrt(dist2);
        const pen = (minD - dist) / dist;
        pos.x += dx * pen;
        pos.z += dz * pen;
      }
    }
  }

  // ── BIOME DETECTION ──────────────────────────────────────────
  getBiome(h, wx, wz) {
    if (h < CFG.WATER.LEVEL + 0.3) return { label: '🏖 Sandy Shore', color: '#f59e0b' };
    const rel = h / CFG.TERRAIN.HEIGHT_SCALE;
    if (rel < 0.18) return { label: '🌴 Tropical Plains', color: '#22c55e' };
    if (rel < 0.35) return { label: '🌲 Dense Forest', color: '#16a34a' };
    if (rel < 0.55) return { label: '🌿 Highland Meadow', color: '#4ade80' };
    if (rel < 0.70) return { label: '🪨 Rocky Highlands', color: '#9ca3af' };
    return { label: '❄ Snow Peaks', color: '#e0f2fe' };
  }

  // ── EVENTS ───────────────────────────────────────────────────
  bindEvents() {
    // Keyboard
    window.addEventListener('keydown', e => { this.keys[e.code] = true; });
    window.addEventListener('keyup',   e => { this.keys[e.code] = false; });

    // Pointer lock
    const startScreen = document.getElementById('start-screen');
    const startBtn    = document.getElementById('start-btn');

    startBtn.addEventListener('click', () => {
      this.controls.lock();
    });

    this.controls.addEventListener('lock', () => {
      startScreen.classList.add('hidden');
      setTimeout(() => startScreen.style.display = 'none', 900);
    });

    this.controls.addEventListener('unlock', () => {
      let msg = document.getElementById('pointer-msg');
      if (!msg) {
        msg = document.createElement('div');
        msg.id = 'pointer-msg';
        msg.textContent = 'Click to re-lock mouse • ESC to unlock';
        document.body.appendChild(msg);
      }
      msg.classList.remove('hidden');
    });

    document.addEventListener('click', () => {
      const msg = document.getElementById('pointer-msg');
      if (msg) msg.classList.add('hidden');
      if (!this.controls.isLocked) this.controls.lock();
    });

    // Resize
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ── GAME LOOP ─────────────────────────────────────────────────
  loop() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.frameCount++;

    // FPS
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      this.fpsDisplay.textContent = Math.round(this.frameCount / this.fpsTime);
      this.frameCount = 0;
      this.fpsTime = 0;
    }

    // Day/Night cycle
    if (CFG.DAY_CYCLE > 0) {
      this.dayTime = (this.dayTime + dt / CFG.DAY_CYCLE) % 1;
      this.updateDayNight();
    }

    // Water animation
    this.waterMat.uniforms.uTime.value += dt;

    // Player movement
    if (this.controls.isLocked) {
      this.updatePlayer(dt);
    }

    // HUD
    this.updateHUD();

    this.renderer.render(this.scene, this.camera);
  }

  // ── PLAYER UPDATE ─────────────────────────────────────────────
  updatePlayer(dt) {
    const { SPEED, SPRINT, JUMP_VEL, GRAVITY, HEIGHT, STEP_SIZE } = CFG.PLAYER;
    const playerObj = this.controls.getObject();
    const pos = playerObj.position;

    // Input vector
    const forward = new THREE.Vector3();
    const right   = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0));

    const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    const speed  = sprint ? SPRINT : SPEED;
    const moveVec = new THREE.Vector3();

    if (this.keys['KeyW'] || this.keys['ArrowUp'])    moveVec.addScaledVector(forward,  1);
    if (this.keys['KeyS'] || this.keys['ArrowDown'])  moveVec.addScaledVector(forward, -1);
    if (this.keys['KeyA'] || this.keys['ArrowLeft'])  moveVec.addScaledVector(right,   -1);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveVec.addScaledVector(right,    1);

    if (moveVec.lengthSq() > 0) moveVec.normalize();
    this.velocity.x = moveVec.x * speed;
    this.velocity.z = moveVec.z * speed;

    // Track horizontal speed for HUD
    this.prevSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);

    // Gravity
    this.velocity.y += GRAVITY * dt;

    // Move
    pos.x += this.velocity.x * dt;
    pos.z += this.velocity.z * dt;

    // World boundary clamp
    const half = CFG.TERRAIN.SIZE * 0.48;
    pos.x = Math.max(-half, Math.min(half, pos.x));
    pos.z = Math.max(-half, Math.min(half, pos.z));

    // Resolve tree/rock collisions (horizontal)
    this.resolveCollision(pos);

    // Terrain height & vertical collision
    const groundH = this.getTerrainHeight(pos.x, pos.z);
    const waterH  = CFG.WATER.LEVEL;
    const floorH  = Math.max(groundH, waterH) + HEIGHT;

    // Step-up assist (walk up gentle slopes)
    if (pos.y < floorH + STEP_SIZE && pos.y > floorH - 0.5) {
      pos.y = floorH;
      this.velocity.y = 0;
      this.onGround = true;
    } else if (pos.y < floorH) {
      pos.y = floorH;
      this.velocity.y = 0;
      this.onGround = true;
    } else {
      this.onGround = pos.y <= floorH + 0.05;
    }

    // Jump
    if ((this.keys['Space']) && this.onGround) {
      this.velocity.y = JUMP_VEL;
      this.onGround = false;
    }

    // Sync sky to player (follow)
    this.skyMesh.position.copy(pos);
  }

  // ── DAY/NIGHT ─────────────────────────────────────────────────
  updateDayNight() {
    const t = this.dayTime;
    // Sun angle: 0 = noon, 0.5 = midnight
    const angle = t * Math.PI * 2 - Math.PI / 2;
    const sunDir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.4).normalize();
    this.skyMat.uniforms.uSunDir.value.copy(sunDir);

    const dayFactor = Math.max(0, Math.sin(angle));
    this.skyMat.uniforms.uDayFactor.value = dayFactor;

    // Adjust lights
    this.sunLight.position.set(sunDir.x * 400, sunDir.y * 400, sunDir.z * 400);
    this.sunLight.intensity = Math.max(0, dayFactor) * 2.5;
    this.ambientLight.intensity = 0.25 + dayFactor * 0.85;

    const fogColor = new THREE.Color().lerpColors(
      new THREE.Color(0x090c14),
      new THREE.Color(0x6fa8dc),
      dayFactor
    );
    this.scene.fog.color.copy(fogColor);
    this.renderer.setClearColor(fogColor);
  }

  // ── HUD UPDATE ────────────────────────────────────────────────
  updateHUD() {
    const pos = this.controls.getObject().position;
    const h = this.getTerrainHeight(pos.x, pos.z);

    this.posDisplay.textContent = `${pos.x.toFixed(1)}, ${pos.z.toFixed(1)}`;
    this.altDisplay.textContent = `${Math.max(h, CFG.WATER.LEVEL).toFixed(1)}m`;
    this.speedDisplay.textContent = `${this.prevSpeed.toFixed(1)} m/s`;

    const biome = this.getBiome(h, pos.x, pos.z);
    this.biomeBadge.textContent = biome.label;
    this.biomeBadge.style.color = biome.color;
    this.biomeBadge.style.borderColor = biome.color + '40';
  }
}

// ── BOOT ─────────────────────────────────────────────────────────
window.__world = new World3D();
