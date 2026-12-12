// 3D Low-poly Toon Diorama courtroom built from Three.js primitives (no external 3D model files).
import * as THREE from 'three';

export const W = 1440;
export const H = 900;

export function createCourt(stage) {
  const software = (() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name) && new URLSearchParams(location.search).get('quality') !== 'full';
  })();

  const lod = (segments) => (software ? Math.max(4, Math.round(segments * 0.4)) : segments);

  const renderer = new THREE.WebGLRenderer({ antialias: !software, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (software) renderer.debug.checkShaderErrors = false;
  stage.prepend(renderer.domElement);
  let shadowTick = 0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f7ebd4');

  const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
  const LANDSCAPE = { cam: new THREE.Vector3(5.2, 20.2, 21.8), look: new THREE.Vector3(-0.7, 0.2, -1.0), fov: 30 };
  const PORTRAIT = { cam: new THREE.Vector3(1.5, 24.5, 16.5), look: new THREE.Vector3(-0.4, 0.1, 1.2), fov: 31 };
  const CAM = new THREE.Vector3();
  const LOOK = new THREE.Vector3();
  let baseFov = 30;

  function view(width, height, pixelRatio, portrait) {
    const shot = portrait ? PORTRAIT : LANDSCAPE;
    CAM.copy(shot.cam);
    LOOK.copy(shot.look);
    const aspect = width / height;
    const target = portrait ? 0.9 : W / H;
    const tan = Math.tan(THREE.MathUtils.degToRad(shot.fov / 2));
    baseFov = aspect < target ? THREE.MathUtils.radToDeg(2 * Math.atan((tan * target) / aspect)) : shot.fov;
    camera.aspect = aspect;
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
    camera.position.copy(CAM);
    camera.lookAt(LOOK);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(Math.round(width), Math.round(height), false);
    renderer.shadowMap.needsUpdate = true;
  }
  camera.position.copy(CAM.copy(LANDSCAPE.cam));
  camera.lookAt(LOOK.copy(LANDSCAPE.look));

  const C = {
    ink: '#1b2645',
    wood: '#b8743c',
    woodDark: '#874f25',
    woodLight: '#dc9d60',
    wall: '#f7ebd4',
    wainscot: '#4b9c8e',
    tileA: '#f8ebd4',
    tileB: '#eed3a6',
    brass: '#f4be37',
    paper: '#fffcf5',
    glass: '#bfe3f2',
    skinA: '#ffd8b8',
    skinB: '#ebb68d',
    skinC: '#bd7d55',
    crimson: '#df3f34',
    navy: '#2e4172',
    mustard: '#f4be37',
    plant: '#56a35a',
  };

  // Three-step toon gradient ramp + navy BackSide ink outlines.
  const ramp = new THREE.DataTexture(
    new Uint8Array([115, 115, 115, 255, 202, 202, 202, 255, 255, 255, 255, 255]),
    3,
    1,
  );
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;

  const matCache = new Map();
  const toon = (color) => {
    if (!matCache.has(color)) matCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }));
    return matCache.get(color);
  };
  const outlineMat = new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide });

  function mesh(geo, color, { outline = 0.042, cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(geo, toon(color));
    m.castShadow = cast;
    m.receiveShadow = receive;
    if (outline) {
      const o = new THREE.Mesh(geo, outlineMat);
      if (geo.type === 'BoxGeometry') {
        const p = geo.parameters;
        const t = 0.045;
        o.scale.set(1 + (t / p.width) * 2, 1 + (t / p.height) * 2, 1 + (t / p.depth) * 2);
      } else {
        o.scale.setScalar(1 + outline);
      }
      m.add(o);
    }
    return m;
  }

  function box(w, h, d, color, x, y, z, opt) {
    const m = mesh(new THREE.BoxGeometry(w, h, d), color, opt);
    m.position.set(x, y + h / 2, z);
    scene.add(m);
    return m;
  }

  // Merge static primitives per root to minimize draw calls while preserving toon lighting & ink outlines.
  const bakedToon = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: ramp });
  const rel = new THREE.Matrix4();
  const inv = new THREE.Matrix4();

  function merged(parts, colored) {
    let vertices = 0;
    let indices = 0;
    for (const { geo } of parts) {
      vertices += geo.attributes.position.count;
      indices += geo.index ? geo.index.count : geo.attributes.position.count;
    }
    const position = new Float32Array(vertices * 3);
    const normal = new Float32Array(vertices * 3);
    const index = new Uint32Array(indices);
    const color = colored ? new Float32Array(vertices * 3) : null;
    let v = 0;
    let i = 0;
    for (const { geo, rgb } of parts) {
      const n = geo.attributes.position.count;
      position.set(geo.attributes.position.array, v * 3);
      normal.set(geo.attributes.normal.array, v * 3);
      if (color) for (let k = 0; k < n; k++) color.set(rgb, (v + k) * 3);
      if (geo.index) for (const x of geo.index.array) index[i++] = x + v;
      else for (let k = 0; k < n; k++) index[i++] = v + k;
      v += n;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(position, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    if (color) out.setAttribute('color', new THREE.BufferAttribute(color, 3));
    out.setIndex(new THREE.BufferAttribute(index, 1));
    out.computeBoundingSphere();
    return out;
  }

  function bake(root, skip = new Set()) {
    root.updateMatrixWorld(true);
    inv.copy(root.matrixWorld).invert();
    const lit = { cast: [], still: [] };
    const ink = [];
    const used = [];
    (function walk(node) {
      if (skip.has(node)) return;
      if (
        node.isMesh &&
        node.visible &&
        (node.material === outlineMat ||
          (node.material.isMeshToonMaterial && !node.material.map && node.material !== bakedToon))
      ) {
        rel.multiplyMatrices(inv, node.matrixWorld);
        const geo = node.geometry.clone().applyMatrix4(rel);
        if (node.material === outlineMat) ink.push({ geo });
        else {
          (node.castShadow ? lit.cast : lit.still).push({
            geo,
            rgb: [node.material.color.r, node.material.color.g, node.material.color.b],
          });
        }
        used.push(node);
      }
      for (const child of node.children) walk(child);
    })(root);
    for (const node of used) node.removeFromParent();
    for (const [key, parts] of Object.entries(lit)) {
      if (!parts.length) continue;
      const m = new THREE.Mesh(merged(parts, true), bakedToon);
      m.castShadow = key === 'cast';
      m.receiveShadow = true;
      root.add(m);
    }
    if (ink.length) root.add(new THREE.Mesh(merged(ink, false), outlineMat));
  }

  // Lighting
  const hemi = new THREE.HemisphereLight('#fff5de', '#c9a37d', 1.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff2d9', 2.35);
  sun.position.set(-6, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 4;
  scene.add(sun);

  // Checkered courtroom floor + wainscoting + walls
  const ROOM_W = 17;
  const ROOM_D = 15;
  const BACK = -7;
  const LEFT = -8.5;
  {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const g = cv.getContext('2d');
    const n = 8;
    const s = 512 / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? C.tileA : C.tileB;
        g.fillRect(i * s, j * s, s, s);
      }
    }
    g.strokeStyle = 'rgba(135, 79, 37, 0.22)';
    g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath();
      g.moveTo(i * s, 0);
      g.lineTo(i * s, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * s);
      g.lineTo(512, i * s);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(ROOM_W / 4, ROOM_D / 4);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_W + 6, ROOM_D + 6),
      new THREE.MeshToonMaterial({ map: tex, gradientMap: ramp }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0.5, 0, 0);
    floor.receiveShadow = true;
    scene.add(floor);
  }

  box(ROOM_W + 4, 6.5, 0.4, C.wall, 0.5, 0, BACK - 0.2, { outline: 0, cast: false });
  box(0.4, 6.5, ROOM_D + 4, C.wall, LEFT - 0.2, 0, 0.5, { outline: 0, cast: false });
  box(ROOM_W + 4, 1.65, 0.2, C.wainscot, 0.5, 0, BACK + 0.02, { outline: 0 });
  box(0.2, 1.65, ROOM_D + 4, C.wainscot, LEFT + 0.02, 0, 0.5, { outline: 0 });
  box(ROOM_W + 4, 0.16, 0.3, C.woodDark, 0.5, 1.65, BACK + 0.05, { outline: 0 });
  box(0.3, 0.16, ROOM_D + 4, C.woodDark, LEFT + 0.05, 1.65, 0.5, { outline: 0 });

  // Tall courtroom windows + sunbeams
  const windowGlass = [];
  const sunShafts = [];
  for (const x of [-5.2, 5.6]) {
    box(2.2, 3.0, 0.12, C.woodDark, x, 2.3, BACK + 0.1, { outline: 0.03 });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.7), new THREE.MeshBasicMaterial({ color: C.glass }));
    glass.position.set(x, 3.8, BACK + 0.18);
    scene.add(glass);
    windowGlass.push(glass);
    const cloud = new THREE.Mesh(new THREE.CircleGeometry(0.35, lod(18)), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    cloud.position.set(x - 0.3, 4.4, BACK + 0.19);
    cloud.scale.x = 1.8;
    scene.add(cloud);
    box(0.08, 2.7, 0.06, C.woodDark, x, 2.45, BACK + 0.2, { outline: 0 });
    box(1.9, 0.08, 0.06, C.woodDark, x, 3.75, BACK + 0.2, { outline: 0 });
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 4.5),
      new THREE.MeshBasicMaterial({ color: '#fff7da', transparent: true, opacity: 0.34 }),
    );
    shaft.rotation.x = -Math.PI / 2;
    shaft.rotation.z = 0.35;
    shaft.position.set(x + 0.9, 0.012, BACK + 3.2);
    scene.add(shaft);
    sunShafts.push(shaft);
  }

  // Scales of Justice wall emblem
  {
    const disc = mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.12, lod(36)), C.brass, { outline: 0.05 });
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 4.78, BACK + 0.15);
    scene.add(disc);
    const inner = mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.14, lod(36)), C.navy, { outline: 0 });
    inner.rotation.x = Math.PI / 2;
    inner.position.set(0, 4.78, BACK + 0.18);
    scene.add(inner);
    box(0.06, 0.72, 0.06, C.brass, 0, 4.44, BACK + 0.27, { outline: 0 });
    box(0.82, 0.05, 0.06, C.brass, 0, 5.0, BACK + 0.27, { outline: 0 });
    for (const sx of [-0.38, 0.38]) {
      const pan = mesh(new THREE.CylinderGeometry(0.17, 0.08, 0.06, lod(16)), C.brass, { outline: 0 });
      pan.position.set(sx, 4.74, BACK + 0.3);
      scene.add(pan);
    }
  }

  // Wall clock
  {
    const face = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, lod(32)), C.paper, { outline: 0.08 });
    face.rotation.z = Math.PI / 2;
    face.position.set(LEFT + 0.1, 4.2, -3.2);
    scene.add(face);
    box(0.06, 0.4, 0.06, C.ink, LEFT + 0.18, 4.15, -3.2, { outline: 0 });
    box(0.06, 0.06, 0.48, C.ink, LEFT + 0.18, 4.17, -3.0, { outline: 0 });
  }

  // Law bookcases
  const bookCols = ['#df3f34', '#2a8c86', '#f4be37', '#2e4172', '#f08c7e', '#4b9c8e', '#fffcf5'];
  for (const x of [-2.9, 3.1]) {
    box(2.0, 3.2, 0.6, C.woodDark, x, 0, BACK + 0.35);
    for (let r = 0; r < 3; r++) {
      let cx = x - 0.85;
      while (cx < x + 0.8) {
        const w = 0.12 + ((((cx * 13.7 + r * 3) % 1) + 1) % 1) * 0.12;
        const h = 0.55 + ((((cx * 7.1 + r) % 1) + 1) % 1) * 0.25;
        box(
          w,
          h,
          0.42,
          bookCols[Math.floor((((cx * 31 + r * 5) % 7) + 7) % 7)],
          cx + w / 2,
          0.25 + r * 1.0,
          BACK + 0.4,
          { outline: 0.02, cast: false },
        );
        cx += w + 0.02;
      }
    }
  }

  // Judge bench + animated gavel
  box(6.2, 0.36, 2.4, C.woodDark, 0, 0, -5.3);
  box(5.4, 1.85, 0.9, C.wood, 0, 0.36, -4.45);
  box(5.6, 0.18, 1.1, C.woodLight, 0, 2.21, -4.45);
  box(1.6, 0.92, 0.08, C.navy, 0, 0.9, -3.97, { outline: 0.03 });
  box(1.15, 0.22, 0.12, C.brass, 0, 2.39, -4.0);
  box(0.9, 0.08, 0.5, C.woodDark, -1.4, 2.39, -4.4);
  const gavel = new THREE.Group();
  {
    const head = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.44, lod(16)), C.woodDark);
    head.rotation.z = Math.PI / 2;
    const handle = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.62, lod(8)), C.woodLight);
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.31;
    gavel.add(head, handle);
    gavel.position.set(-1.4, 2.62, -4.45);
    scene.add(gavel);
  }
  box(0.6, 0.04, 0.45, C.paper, 1.3, 2.39, -4.5, { outline: 0.03 });
  box(0.55, 0.04, 0.4, '#fff3c8', 1.4, 2.43, -4.45, { outline: 0.03 });
  {
    const stem = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6, lod(8)), C.brass);
    stem.position.set(2.3, 2.69, -4.6);
    scene.add(stem);
    const shade = mesh(new THREE.ConeGeometry(0.28, 0.3, lod(16), 1, true), '#2a8c86');
    shade.position.set(2.3, 3.01, -4.6);
    scene.add(shade);
  }

  // Witness stand
  const WX = 3.9;
  const WZ = -3.2;
  box(2.2, 0.3, 1.9, C.woodDark, WX, 0, WZ);
  box(2.1, 1.15, 0.18, C.wood, WX, 0.3, WZ + 0.85);
  box(0.18, 1.15, 1.7, C.wood, WX - 1.0, 0.3, WZ);
  box(0.18, 1.15, 1.7, C.wood, WX + 1.0, 0.3, WZ);
  box(2.3, 0.12, 0.3, C.woodLight, WX, 1.45, WZ + 0.85);
  {
    const s = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, lod(6)), C.ink, { outline: 0 });
    s.position.set(WX - 0.5, 1.8, WZ + 0.8);
    s.rotation.x = -0.4;
    scene.add(s);
    const h = mesh(new THREE.SphereGeometry(0.08, lod(10), lod(8)), '#3a3a3a');
    h.position.set(WX - 0.5, 2.02, WZ + 0.9);
    scene.add(h);
  }

  // Exhibit display pedestal (between the bench and witness stand, angled toward camera)
  const EX = 1.95;
  const EZ = -2.45;
  box(0.95, 0.16, 0.8, C.woodDark, EX, 0, EZ);
  box(0.42, 1.05, 0.42, C.wood, EX, 0.16, EZ);
  box(1.12, 0.1, 0.78, C.woodLight, EX, 1.21, EZ);
  const exhibitScreenCanvas = document.createElement('canvas');
  exhibitScreenCanvas.width = 256;
  exhibitScreenCanvas.height = 192;
  const exhibitTex = new THREE.CanvasTexture(exhibitScreenCanvas);
  exhibitTex.colorSpace = THREE.SRGBColorSpace;
  const exhibitBoard = new THREE.Group();
  exhibitBoard.position.set(EX, 1.72, EZ);
  exhibitBoard.rotation.set(-0.35, -0.35, 0);
  {
    const frame = mesh(new THREE.BoxGeometry(1.18, 0.88, 0.08), C.brass, { outline: 0.04 });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.04, 0.74),
      new THREE.MeshBasicMaterial({ map: exhibitTex }),
    );
    face.position.z = 0.045;
    exhibitBoard.add(frame, face);
    scene.add(exhibitBoard);
  }
  function paintExhibitBoard(mode) {
    const g = exhibitScreenCanvas.getContext('2d');
    g.fillStyle = '#fffcf5';
    g.fillRect(0, 0, 256, 192);
    g.lineWidth = 8;
    if (mode === 'crop') {
      g.strokeStyle = '#df3f34';
      g.strokeRect(6, 6, 244, 180);
      g.fillStyle = '#8b96a0';
      g.fillRect(16, 16, 224, 108);
      g.fillStyle = '#48545c';
      g.fillRect(16, 124, 224, 52);
      g.strokeStyle = '#1b2645';
      g.lineWidth = 10;
      g.strokeRect(110, 86, 86, 70);
      g.fillStyle = '#df3f34';
      g.font = 'bold 28px sans-serif';
      g.fillText('18A', 26, 52);
    } else if (mode === 'full') {
      g.strokeStyle = '#4b9c8e';
      g.strokeRect(6, 6, 244, 180);
      g.fillStyle = '#a2b2ad';
      g.fillRect(16, 16, 224, 108);
      g.fillStyle = '#4b5960';
      g.fillRect(16, 124, 224, 52);
      g.fillStyle = '#d7b37e';
      g.fillRect(168, 86, 56, 44);
      g.strokeStyle = '#1b2645';
      g.lineWidth = 7;
      g.strokeRect(62, 66, 64, 72);
      g.fillStyle = '#1b2645';
      g.font = 'bold 28px sans-serif';
      g.fillText('18B ✓', 26, 52);
    } else if (mode === 'harbor') {
      g.strokeStyle = '#2e4172';
      g.strokeRect(6, 6, 244, 180);
      g.fillStyle = '#e3f0f6';
      g.fillRect(16, 16, 224, 160);
      g.strokeStyle = '#2e4172';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(48, 152);
      g.lineTo(48, 42);
      g.lineTo(192, 42);
      g.moveTo(155, 42);
      g.lineTo(155, 116);
      g.stroke();
      g.fillStyle = '#f4be37';
      g.fillRect(136, 116, 38, 30);
    } else {
      g.strokeStyle = '#4b9c8e';
      g.strokeRect(6, 6, 244, 180);
      g.fillStyle = '#2e4172';
      g.fillRect(28, 32, 200, 18);
      g.fillStyle = '#d8efe9';
      for (let r = 0; r < 4; r++) g.fillRect(28, 66 + r * 26, 180 - (r % 2) * 35, 14);
      g.fillStyle = '#df3f34';
      g.fillRect(184, 118, 36, 36);
    }
    exhibitTex.needsUpdate = true;
  }
  paintExhibitBoard('pharmacy');

  // Stenographer desk
  box(1.6, 0.95, 0.8, C.wood, -2.2, 0, -3.1);
  box(0.6, 0.16, 0.4, '#3b4466', -2.2, 0.95, -3.1);

  // Counsel tables, chairs, props, lectern
  function table(x, z, w = 3.2) {
    box(w, 0.12, 1.3, C.woodLight, x, 1.05, z);
    for (const dx of [-w / 2 + 0.2, w / 2 - 0.2]) {
      for (const dz of [-0.5, 0.5]) box(0.14, 1.05, 0.14, C.woodDark, x + dx, 0, z + dz, { outline: 0.02 });
    }
  }
  table(-3.4, -0.1);
  table(2.6, -0.1);

  function chair(x, z) {
    box(0.7, 0.1, 0.65, C.woodDark, x, 0.6, z);
    box(0.7, 0.8, 0.1, C.wood, x, 0.7, z + 0.32);
    for (const dx of [-0.28, 0.28]) box(0.08, 0.6, 0.08, C.woodDark, x + dx, 0, z, { outline: 0.02 });
  }
  for (const x of [-4.3, -2.6, 1.7, 3.5]) chair(x, 0.95);

  function fileStack(x, z, n, cols = ['#f4be37', '#df3f34', '#4b9c8e']) {
    for (let i = 0; i < n; i++) {
      box(0.62, 0.09, 0.46, cols[i % cols.length], x + (i % 2) * 0.04, 1.17 + i * 0.1, z + (i % 3) * 0.02, { outline: 0.03 });
    }
  }
  fileStack(-4.5, -0.2, 4, ['#2e4172', '#fffcf5', '#2a8c86']);
  fileStack(1.4, -0.1, 3);
  box(0.5, 0.03, 0.36, C.paper, 2.4, 1.17, 0.1, { outline: 0.03 });
  box(0.5, 0.03, 0.36, '#fff3c8', 2.9, 1.17, -0.2, { outline: 0.03 });
  for (const x of [-2.4, 3.7]) {
    const c = mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.4, lod(14)), '#cfeaf5', { outline: 0.06 });
    c.position.set(x, 1.37, -0.3);
    scene.add(c);
  }

  // Lectern
  {
    const lec = new THREE.Group();
    const col = mesh(new THREE.BoxGeometry(0.8, 1.25, 0.55), C.wood);
    col.position.y = 0.62;
    const top = mesh(new THREE.BoxGeometry(0.95, 0.08, 0.7), C.woodLight);
    top.position.set(0, 1.32, 0);
    top.rotation.x = 0.25;
    const pad = mesh(new THREE.BoxGeometry(0.5, 0.03, 0.4), C.paper, { outline: 0.03 });
    pad.position.set(0, 1.38, 0);
    pad.rotation.x = 0.25;
    lec.add(col, top, pad);
    lec.position.set(-0.6, 0, -1.75);
    lec.rotation.y = Math.atan2(WX + 0.6, WZ + 1.75) + Math.PI;
    scene.add(lec);
  }

  // Jury box + bar + gallery benches
  box(2.6, 0.3, 5.0, C.woodDark, -7.0, 0, -0.2);
  box(0.18, 1.1, 5.0, C.wood, -5.65, 0.3, -0.2);
  box(2.6, 1.1, 0.18, C.wood, -7.0, 0.3, 2.3);
  box(0.3, 0.1, 5.2, C.woodLight, -5.65, 1.4, -0.2);
  box(12.5, 0.14, 0.18, C.woodLight, 1.4, 1.15, 2.4);
  for (let x = -4.6; x <= 7.6; x += 0.6) {
    if (Math.abs(x - 0.4) < 0.7) continue;
    const b = mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.15, lod(8)), C.woodDark, { outline: 0.06 });
    b.position.set(x, 0.58, 2.4);
    scene.add(b);
  }
  for (const z of [3.8, 5.5]) {
    for (const x of [-2.2, 3.6]) {
      box(4.2, 0.12, 0.7, C.woodDark, x, 0.55, z);
      box(4.2, 0.7, 0.12, C.wood, x, 0.6, z + 0.38);
      for (const dx of [-1.9, 1.9]) box(0.14, 0.55, 0.6, C.woodDark, x + dx, 0, z, { outline: 0.02 });
    }
  }

  function plant(x, z, s = 1) {
    const pot = mesh(new THREE.CylinderGeometry(0.32 * s, 0.24 * s, 0.55 * s, lod(14)), C.crimson);
    pot.position.set(x, 0.28 * s, z);
    scene.add(pot);
    for (let i = 0; i < 5; i++) {
      const leaf = mesh(new THREE.SphereGeometry(0.32 * s, lod(12), lod(10)), i % 2 ? C.plant : '#79bf5e', { outline: 0.05 });
      leaf.position.set(
        x + Math.sin(i * 1.3) * 0.22 * s,
        (0.75 + (i % 3) * 0.25) * s,
        z + Math.cos(i * 1.3) * 0.22 * s,
      );
      leaf.scale.y = 1.2;
      scene.add(leaf);
    }
  }
  plant(-7.6, -6.2, 1.2);
  plant(7.9, -6.2, 1.2);
  plant(-7.6, 2.9, 1.0);

  // Press bench + camera + archive cabinets
  box(2.6, 0.12, 0.7, C.woodDark, 7.3, 0.55, 3.8);
  box(2.6, 0.7, 0.12, C.wood, 7.3, 0.6, 4.18);
  for (const dx of [-1.1, 1.1]) box(0.14, 0.55, 0.6, C.woodDark, 7.3 + dx, 0, 3.8, { outline: 0.02 });
  const recLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, lod(10), lod(8)),
    new THREE.MeshBasicMaterial({ color: '#ff3b30' }),
  );
  {
    const cam = new THREE.Group();
    for (const a of [0, 2.1, 4.2]) {
      const leg = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, lod(6)), C.ink, { outline: 0 });
      leg.position.set(Math.sin(a) * 0.3, 0.8, Math.cos(a) * 0.3);
      leg.rotation.set(Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18);
      cam.add(leg);
    }
    const bodyC = mesh(new THREE.BoxGeometry(0.45, 0.4, 0.75), '#2b2b3a', { outline: 0.08 });
    bodyC.position.y = 1.85;
    const lens = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.3, lod(14)), '#3b4466', { outline: 0.08 });
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.85, -0.5);
    recLight.position.set(0.15, 2.1, 0.1);
    cam.add(bodyC, lens, recLight);
    cam.position.set(8.2, 0, 5.6);
    cam.rotation.y = 0.35;
    scene.add(cam);
  }
  for (let i = 0; i < 3; i++) box(0.9, 2.2, 0.7, i % 2 ? '#4b9c8e' : '#3a7d72', 6.3 + i * 0.95, 0, -6.4);
  for (let i = 0; i < 3; i++) {
    for (let r = 0; r < 3; r++) box(0.5, 0.08, 0.05, C.brass, 6.3 + i * 0.95, 0.5 + r * 0.6, -6.03, { outline: 0 });
  }

  // Player & Prosecutor floor rings
  const PX = 1.6;
  const PZ = 0.85;
  const playerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.95, lod(36)),
    new THREE.MeshBasicMaterial({ color: C.mustard }),
  );
  {
    playerRing.rotation.x = -Math.PI / 2;
    playerRing.position.set(PX, 0.02, PZ);
    scene.add(playerRing);
    const ringO = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.02, lod(36)),
      new THREE.MeshBasicMaterial({ color: C.ink }),
    );
    ringO.rotation.x = -Math.PI / 2;
    ringO.position.set(PX, 0.021, PZ);
    scene.add(ringO);
  }
  const prosecutorRingGroup = new THREE.Group();
  {
    const pRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.95, lod(36)),
      new THREE.MeshBasicMaterial({ color: C.crimson }),
    );
    pRing.rotation.x = -Math.PI / 2;
    pRing.position.set(-1.4, 0.02, -1.3);
    const pRingO = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.02, lod(36)),
      new THREE.MeshBasicMaterial({ color: C.ink }),
    );
    pRingO.rotation.x = -Math.PI / 2;
    pRingO.position.set(-1.4, 0.021, -1.3);
    prosecutorRingGroup.add(pRing, pRingO);
    prosecutorRingGroup.visible = false;
    scene.add(prosecutorRingGroup);
  }

  bake(scene, new Set([gavel, exhibitBoard, playerRing, prosecutorRingGroup]));

  // ---------- Stylized Chunky Courtroom Cast ----------
  const people = {};
  const all = [];

  function person(
    id,
    {
      x,
      z,
      ry = 0,
      skin = C.skinA,
      outfit = C.navy,
      hair = '#3b2a20',
      hairStyle = 'short',
      scale = 1,
      seated = 0,
      glasses = false,
      sweat = false,
      tie = null,
      robe = false,
      face = {},
      tagY = 2.95,
      accessory = null,
      bakeStatic = false,
    },
  ) {
    const g = new THREE.Group();
    const body = mesh(new THREE.CapsuleGeometry(0.42, robe ? 0.75 : 0.55, lod(6), lod(14)), outfit);
    body.position.y = 0.95;
    g.add(body);
    if (tie) {
      const t = mesh(new THREE.BoxGeometry(0.12, 0.42, 0.05), tie, { outline: 0.06 });
      t.position.set(0, 1.12, 0.41);
      const col = mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), '#ffffff', { outline: 0.05 });
      col.position.set(0, 1.38, 0.33);
      g.add(t, col);
    }
    if (!seated) {
      for (const sx of [-0.18, 0.18]) {
        const leg = mesh(new THREE.CapsuleGeometry(0.13, 0.28, lod(4), lod(8)), C.ink, { outline: 0 });
        leg.position.set(sx, 0.3, 0);
        g.add(leg);
      }
    }
    const head = mesh(new THREE.SphereGeometry(0.62, lod(26), lod(20)), skin, { outline: 0.045 });
    head.position.y = 2.0;
    g.add(head);

    const hg = new THREE.Group();
    hg.position.y = 2.0;
    g.add(hg);
    const cap = (th, rx, col = hair) => {
      const h = mesh(new THREE.SphereGeometry(0.66, lod(22), lod(16), 0, Math.PI * 2, 0, Math.PI * th), col, { outline: 0.04 });
      h.rotation.x = rx;
      hg.add(h);
    };
    if (hairStyle === 'short') cap(0.45, -0.25);
    if (hairStyle === 'bun') {
      cap(0.42, -0.12);
      const b = mesh(new THREE.SphereGeometry(0.27, lod(14), lod(12)), hair);
      b.position.set(0, 0.55, -0.35);
      hg.add(b);
    }
    if (hairStyle === 'bob') {
      const h = mesh(new THREE.SphereGeometry(0.7, lod(22), lod(16), 0, Math.PI * 2, 0, Math.PI * 0.55), hair, { outline: 0.04 });
      h.rotation.x = -0.4;
      hg.add(h);
    }
    if (hairStyle === 'bald') {
      const h = mesh(new THREE.TorusGeometry(0.5, 0.13, lod(8), lod(20), Math.PI * 1.3), '#e8e8e8', { outline: 0.05 });
      h.rotation.set(Math.PI / 2, 0, Math.PI * 0.85);
      h.position.y = 0.05;
      hg.add(h);
    }
    if (hairStyle === 'cap') {
      cap(0.45, -0.2, C.crimson);
      const v = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, lod(18), 1, false, 0, Math.PI), C.crimson);
      v.position.set(0, 0.2, 0.42);
      v.rotation.y = Math.PI / 2;
      hg.add(v);
    }
    if (hairStyle === 'hardhat') {
      cap(0.48, -0.18, '#f4be37');
      const brim = mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.07, lod(20)), '#f4be37', { outline: 0.04 });
      brim.position.y = 0.14;
      hg.add(brim);
    }
    if (hairStyle === 'curls') {
      cap(0.53, -0.15);
      for (let i = 0; i < 7; i++) {
        const curl = mesh(new THREE.SphereGeometry(0.25, lod(12), lod(10)), hair);
        curl.position.set(
          Math.cos((i * Math.PI * 2) / 7) * 0.41,
          0.43 + (i % 2) * 0.11,
          Math.sin((i * Math.PI * 2) / 7) * 0.39,
        );
        hg.add(curl);
      }
    }

    if (accessory === 'scarf') {
      const collar = mesh(new THREE.TorusGeometry(0.35, 0.11, lod(8), lod(18)), '#df9862');
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.46;
      const fold = mesh(new THREE.BoxGeometry(0.23, 0.34, 0.08), '#df9862', { outline: 0 });
      fold.rotation.z = -0.25;
      fold.position.set(0.17, 1.27, 0.36);
      g.add(collar, fold);
    }
    if (accessory === 'radio') {
      const radio = mesh(new THREE.BoxGeometry(0.14, 0.21, 0.08), C.ink, { outline: 0 });
      radio.position.set(-0.29, 1.37, 0.37);
      const aerial = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, lod(6)), C.ink, { outline: 0 });
      aerial.position.set(-0.32, 1.55, 0.37);
      g.add(radio, aerial);
    }
    if (accessory === 'badge') {
      const badge = mesh(new THREE.BoxGeometry(0.19, 0.24, 0.06), C.glass, { outline: 0 });
      badge.position.set(0.19, 1.22, 0.38);
      g.add(badge);
    }
    if (accessory === 'vest') {
      const vest = mesh(new THREE.CylinderGeometry(0.45, 0.46, 0.56, lod(14)), C.mustard, { outline: 0.03 });
      vest.position.y = 1.02;
      g.add(vest);
    }

    const fg = new THREE.Group();
    fg.position.set(0, 2.0, 0.56);
    g.add(fg);
    const brows = [];
    for (const sx of [-0.2, 0.2]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, lod(10), lod(8)), toon(C.ink));
      e.position.set(sx, 0.05, 0.03);
      e.scale.y = 1.35;
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.04), toon(C.ink));
      br.position.set(sx, 0.25, 0.0);
      br.userData.side = Math.sign(sx);
      fg.add(e, br);
      brows.push(br);
    }
    const mouths = {
      flat: new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), toon(C.ink)),
      smile: new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, lod(6), lod(12), Math.PI), toon(C.ink)),
      open: new THREE.Mesh(new THREE.SphereGeometry(0.1, lod(10), lod(8)), toon('#8c2f2a')),
    };
    mouths.smile.rotation.z = Math.PI;
    mouths.open.scale.set(1.3, 0.9, 0.5);
    for (const m of Object.values(mouths)) {
      m.position.set(0, -0.2, 0);
      fg.add(m);
    }
    for (const sx of [-0.33, 0.33]) {
      const ch = new THREE.Mesh(
        new THREE.CircleGeometry(0.08, lod(12)),
        new THREE.MeshBasicMaterial({ color: '#f59a8a', transparent: true, opacity: 0.58 }),
      );
      ch.position.set(sx, -0.08, 0.02);
      fg.add(ch);
    }
    if (glasses) {
      for (const sx of [-0.2, 0.2]) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, lod(6), lod(18)), toon(C.ink));
        r.position.set(sx, 0.05, 0.06);
        fg.add(r);
      }
    }
    let drop = null;
    if (sweat) {
      drop = mesh(new THREE.SphereGeometry(0.1, lod(10), lod(8)), '#9fd8f2', { outline: 0.1 });
      drop.scale.y = 1.5;
      drop.position.set(0.55, 2.35, 0.3);
      g.add(drop);
    }

    const arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.48, 1.42, 0.05);
      const a = mesh(new THREE.CapsuleGeometry(0.12, 0.42, lod(4), lod(8)), outfit, { outline: 0.06 });
      a.position.y = -0.3;
      const hand = mesh(new THREE.SphereGeometry(0.12, lod(10), lod(8)), skin, { outline: 0.06 });
      hand.position.y = -0.6;
      arm.add(a, hand);
      arm.rotation.z = side * 0.3;
      g.add(arm);
      arms.push(arm);
    }
    const applyFace = ({ brows: b = 0, mouth = 'flat' } = {}) => {
      for (const br of brows) br.rotation.z = -br.userData.side * b;
      for (const [k, m] of Object.entries(mouths)) m.visible = k === mouth;
    };
    applyFace(face);
    if (bakeStatic) {
      bake(g);
    } else {
      for (const arm of arms) bake(arm);
      bake(g, new Set([...arms, ...brows, ...Object.values(mouths), drop].filter(Boolean)));
    }
    g.position.set(x, seated, z);
    g.rotation.y = ry;
    g.scale.setScalar(scale);
    scene.add(g);

    const p = {
      id,
      g,
      base: seated,
      phase: (all.length * 2.399) % (Math.PI * 2),
      brows,
      mouths,
      arms,
      drop,
      bakeStatic,
      tagY: tagY * scale + seated,
      top: 2.66 * scale,
      pose: 'idle',
      bounce: 0,
      sweatOn: Boolean(sweat),
      talk: 0,
      mouth: face.mouth ?? 'flat',
      look: { skin, outfit, hair, hairStyle, glasses },
    };
    p.setFace = ({ brows: b = 0, mouth = 'flat' } = {}) => {
      p.mouth = mouth;
      if (!bakeStatic) applyFace({ brows: b, mouth });
    };
    p.setPose = (pose) => {
      p.pose = pose;
    };
    people[id] = p;
    all.push(p);
    return p;
  }

  const stand = { x: WX, z: WZ - 0.2, ry: -0.75, seated: 0.3, scale: 1.25 };
  person('judge', {
    x: 0,
    z: -5.0,
    outfit: '#262b3d',
    skin: C.skinB,
    hairStyle: 'bald',
    robe: true,
    glasses: true,
    seated: 0.35,
    scale: 1.12,
    face: { brows: 0.1 },
    tagY: 3.05,
  });

  // Case 1 witnesses
  person('pharmacist', {
    ...stand,
    outfit: '#e6f2ef',
    skin: C.skinA,
    hair: '#221b18',
    hairStyle: 'short',
    sweat: true,
    accessory: 'badge',
    face: { brows: -0.25, mouth: 'flat' },
  });
  person('courier', {
    ...stand,
    outfit: '#f08c7e',
    skin: C.skinC,
    hair: '#2a1a12',
    hairStyle: 'cap',
    face: { brows: -0.1 },
  });
  person('auditor', {
    ...stand,
    outfit: '#53777e',
    skin: C.skinA,
    hair: '#3b2a20',
    hairStyle: 'bun',
    glasses: true,
    accessory: 'scarf',
    face: { brows: 0.1 },
  });

  // Case 2 witnesses
  person('foreman', {
    ...stand,
    outfit: '#4a5c78',
    skin: C.skinB,
    hair: '#2b2420',
    hairStyle: 'hardhat',
    accessory: 'vest',
    face: { brows: 0.15 },
  });
  person('signaler', {
    ...stand,
    outfit: '#ba643e',
    skin: C.skinC,
    hair: '#201d2c',
    hairStyle: 'curls',
    accessory: 'radio',
  });
  person('archivist', {
    ...stand,
    outfit: '#79715b',
    skin: C.skinB,
    hairStyle: 'bald',
    glasses: true,
    tie: '#a13e46',
  });
  person('analyst', {
    ...stand,
    outfit: '#6d5890',
    skin: C.skinA,
    hair: '#302537',
    hairStyle: 'bob',
    glasses: true,
    accessory: 'badge',
  });

  // Main counsel & defendants
  person('prosecutor', {
    x: -1.4,
    z: -1.3,
    ry: 1.9,
    outfit: '#c0392b',
    skin: C.skinA,
    hair: '#1b1b2a',
    hairStyle: 'bun',
    tie: C.ink,
    face: { brows: 0.2, mouth: 'smile' },
  });
  person('player', {
    x: PX,
    z: PZ,
    ry: 2.75,
    outfit: C.navy,
    skin: C.skinB,
    hair: '#4a2c1c',
    hairStyle: 'short',
    tie: C.mustard,
    face: { brows: -0.1 },
  });
  person('defendant', {
    x: 3.5,
    z: 0.95,
    ry: 2.9,
    seated: 0.3,
    outfit: '#d9c7a3',
    skin: C.skinC,
    hair: '#20140c',
    hairStyle: 'short',
    scale: 0.92,
    face: { brows: -0.3 },
  });
  person('han', {
    x: 3.5,
    z: 0.95,
    ry: 2.9,
    seated: 0.3,
    outfit: '#3e9381',
    skin: C.skinB,
    hair: '#2a2224',
    hairStyle: 'short',
    scale: 0.92,
    face: { brows: -0.25 },
  });

  person('stenographer', {
    x: -2.2,
    z: -3.75,
    ry: 0.5,
    outfit: '#5a6aa8',
    skin: C.skinA,
    hair: '#5a3a28',
    hairStyle: 'bob',
    glasses: true,
    seated: 0.1,
    scale: 0.85,
    bakeStatic: true,
  });
  person('bailiff', {
    x: 6.4,
    z: -4.3,
    ry: -0.6,
    outfit: C.navy,
    skin: C.skinB,
    hairStyle: 'cap',
    scale: 0.98,
    bakeStatic: true,
  });
  person('reporter1', {
    x: 6.7,
    z: 3.75,
    ry: Math.PI,
    outfit: '#f08c7e',
    skin: C.skinA,
    hair: '#3b2a20',
    hairStyle: 'bob',
    seated: 0.15,
    scale: 0.9,
    face: { mouth: 'smile' },
    bakeStatic: true,
  });
  person('reporter2', {
    x: 7.9,
    z: 3.75,
    ry: Math.PI,
    outfit: '#5a6aa8',
    skin: C.skinC,
    hair: '#1b1b2a',
    hairStyle: 'short',
    glasses: true,
    seated: 0.15,
    scale: 0.9,
    bakeStatic: true,
  });

  const jurorLooks = [
    ['#f4be37', C.skinA, '#3b2a20', 'short'],
    ['#df3f34', C.skinB, '#1b1b2a', 'bob'],
    ['#4b9c8e', C.skinC, '#20140c', 'short'],
    ['#f08c7e', C.skinA, '#8a5a3a', 'bun'],
    ['#2e4172', C.skinB, '#e8e8e8', 'bald'],
    ['#79bf5e', C.skinA, '#3b2a20', 'cap'],
  ];
  const jurors = jurorLooks.map(([o, s, h, hs], i) =>
    person('juror' + i, {
      x: -7.6 + Math.floor(i / 3) * 1.25,
      z: -1.8 + (i % 3) * 1.45,
      ry: Math.PI / 2 - 0.3,
      outfit: o,
      skin: s,
      hair: h,
      hairStyle: hs,
      seated: 0.3 + Math.floor(i / 3) * 0.25,
      scale: 0.82,
      bakeStatic: true,
    }),
  );

  const spec = [
    [-3.4, 3.75, '#f4be37', 'bob'],
    [-2.0, 3.75, '#2a8c86', 'short'],
    [-0.8, 3.75, '#df3f34', 'cap'],
    [2.6, 3.75, '#7a6bb0', 'bun'],
    [4.0, 3.75, '#f08c7e', 'short'],
    [5.3, 3.75, '#2e4172', 'bob'],
    [-2.8, 5.45, '#79bf5e', 'short'],
    [3.2, 5.45, '#f4be37', 'bald'],
    [4.6, 5.45, '#df3f34', 'bob'],
  ];
  const gallery = spec.map(([x, z, o, hs], i) =>
    person('spec' + i, {
      x,
      z,
      ry: Math.PI + (x > 1 ? 0.25 : -0.15),
      outfit: o,
      skin: [C.skinA, C.skinB, C.skinC][i % 3],
      hair: ['#3b2a20', '#1b1b2a', '#8a5a3a'][i % 3],
      hairStyle: hs,
      seated: 0.15,
      scale: 0.88,
      bakeStatic: true,
    }),
  );

  const witnesses = ['pharmacist', 'courier', 'auditor', 'foreman', 'signaler', 'archivist', 'analyst'];
  for (const id of witnesses.slice(1)) people[id].g.visible = false;
  people.han.g.visible = false;

  // Sparkles on sustained objection / acquittal
  const sparkles = [];
  for (let i = 0; i < 14; i++) {
    const s = mesh(new THREE.OctahedronGeometry(0.16), i % 2 ? C.mustard : '#ffffff', { outline: 0.15 });
    s.visible = false;
    scene.add(s);
    sparkles.push(s);
  }

  // Confetti + verdict lighting
  const confetti = [];
  {
    const geo = new THREE.PlaneGeometry(0.3, 0.18);
    const colours = [C.mustard, C.crimson, '#4b9c8e', '#ffffff', '#6fb7e8', '#f08c7e'];
    for (let i = 0; i < 120; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colours[i % colours.length], side: THREE.DoubleSide }));
      const seedX = Math.sin(i * 12.9898) * 43758.5453;
      const seedZ = Math.sin(i * 78.233) * 12345.678;
      m.userData = {
        x: -6 + (seedX - Math.floor(seedX)) * 14,
        z: -5 + (seedZ - Math.floor(seedZ)) * 10,
        off: i * 0.37,
        spin: 1 + (i % 5) * 0.6,
      };
      m.visible = false;
      scene.add(m);
      confetti.push(m);
    }
  }
  const spotDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, lod(24)),
    new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.26 }),
  );
  spotDisc.rotation.x = -Math.PI / 2;
  spotDisc.position.set(3.5, 0.03, 0.95);
  spotDisc.visible = false;
  scene.add(spotDisc);

  const light = {
    hemi: hemi.intensity,
    sun: sun.intensity,
    sky: hemi.color.clone(),
    ground: hemi.groundColor.clone(),
    sunColor: sun.color.clone(),
    bg: scene.background.clone(),
  };
  const dusk = {
    sky: new THREE.Color('#5d6b8f'),
    ground: new THREE.Color('#3c3550'),
    sun: new THREE.Color('#8fa3d6'),
    bg: new THREE.Color('#2b3350'),
  };
  const gold = {
    sky: new THREE.Color('#fff0c2'),
    sun: new THREE.Color('#ffe2a0'),
  };

  let verdictMode = null;
  let verdictT = 0;
  const bailiffHome = new THREE.Vector3();

  function stageVerdict(mode) {
    verdictMode = mode;
    verdictT = 0;
    const bailiff = people.bailiff.g;
    if (!bailiffHome.lengthSq()) bailiffHome.copy(bailiff.position);
    hemi.intensity = light.hemi;
    sun.intensity = light.sun;
    hemi.color.copy(light.sky);
    hemi.groundColor.copy(light.ground);
    sun.color.copy(light.sunColor);
    scene.background.copy(light.bg);
    spotDisc.visible = false;
    for (const g of windowGlass) g.material.color.set(mode === 'loss' ? '#45507a' : C.glass);
    for (const sh of sunShafts) sh.material.opacity = mode === 'loss' ? 0 : mode === 'acquit' ? 0.62 : 0.34;
    bailiff.position.copy(bailiffHome);
    bailiff.rotation.y = -0.6;
    if (mode === 'acquit') {
      hemi.intensity = 2.1;
      sun.intensity = 2.8;
      hemi.color.copy(gold.sky);
      sun.color.copy(gold.sun);
    } else if (mode === 'loss') {
      hemi.intensity = 0.78;
      sun.intensity = 0.62;
      hemi.color.copy(dusk.sky);
      hemi.groundColor.copy(dusk.ground);
      sun.color.copy(dusk.sun);
      scene.background.copy(dusk.bg);
      spotDisc.visible = true;
    }
    for (const c of confetti) c.visible = mode === 'acquit';
  }

  function updateVerdict(t, dt, reducedMotion) {
    if (!verdictMode) return;
    verdictT += dt;
    if (verdictMode === 'acquit') {
      for (const c of confetti) {
        const { x, z, off, spin } = c.userData;
        const fall = reducedMotion ? off % 5 : (t * 1.6 + off) % 5;
        c.position.set(x + (reducedMotion ? 0 : Math.sin(t * spin + off) * 0.3), 6.2 - fall * 1.2, z);
        c.rotation.set(reducedMotion ? off : t * spin * 2 + off, reducedMotion ? off * 2 : t * spin + off, 0);
      }
      if (!reducedMotion) {
        for (const p of [...gallery, ...jurors]) {
          if (p.bounce <= 0 && Math.random() < dt * 1.2) p.bounce = 1;
        }
      }
    } else if (verdictMode === 'loss') {
      const bailiff = people.bailiff.g;
      const goal = new THREE.Vector3(4.6, bailiffHome.y, 1.5);
      const k = reducedMotion ? 1 : Math.min(1, verdictT / 1.4);
      bailiff.position.lerpVectors(bailiffHome, goal, k * k * (3 - 2 * k));
      bailiff.rotation.y = -0.6 + k * (Math.PI - 0.2);
    }
  }

  let punch = 0;
  let shake = 0;
  let gavelT = 0;
  let sparkleT = 0;
  let closeT = 0;
  const v = new THREE.Vector3();

  function anchor(p, extra = 0) {
    p.g.getWorldPosition(v);
    v.y = p.tagY + extra + (p.g.position.y - p.base);
    v.project(camera);
    return [v.x * 0.5 + 0.5, -v.y * 0.5 + 0.5];
  }

  const project = (x, y, z) => {
    v.set(x, y, z).project(camera);
    return [v.x * 0.5 + 0.5, -v.y * 0.5 + 0.5];
  };

  function figure(p) {
    p.g.getWorldPosition(v);
    const { x, z } = v;
    const y = p.g.position.y;
    const [hx, top] = project(x, y + p.top, z);
    const [, feet] = project(x, y, z);
    return { x: hx, top, feet };
  }

  function stance(p) {
    p.g.getWorldPosition(v);
    const { x, z } = v;
    const y = p.g.position.y;
    const s = p.g.scale.y;
    return {
      head: project(x, y + p.top, z),
      feet: project(x, y + 0.03 * s, z),
      floor: project(x, 0, z),
      standing: p.base === 0,
    };
  }

  const depth = () => ({
    origin: project(0, 0, 0),
    across: project(3, 0, 0),
    away: project(0, 0, -3),
    raised: project(0, 3, 0),
  });

  function update(t, dt, reducedMotion = false) {
    for (const p of all) {
      p.bounce = Math.max(0, p.bounce - dt * 3);
      p.g.position.y =
        p.base +
        (reducedMotion
          ? 0
          : Math.abs(Math.sin(t * 2.2 + p.phase)) * 0.04 + Math.sin(p.bounce * Math.PI) * 0.35);
      if (p.bakeStatic) continue;
      const [l, r] = p.arms;
      const wave = reducedMotion ? 0 : Math.sin(t * 12) * 0.2;
      if (!reducedMotion) p.talk = Math.max(0, p.talk - dt);
      if (p.pose === 'point') {
        r.rotation.set(-1.5, 0, -0.1);
        l.rotation.set(0, 0, -0.3);
      } else if (p.pose === 'cheer') {
        r.rotation.set(0, 0, 2.6 + wave);
        l.rotation.set(0, 0, -2.6 - wave);
      } else if (p.pose === 'slump') {
        r.rotation.set(0.3, 0, 0.1);
        l.rotation.set(0.3, 0, -0.1);
      } else {
        r.rotation.set(0, 0, 0.3);
        l.rotation.set(0, 0, -0.3);
      }
      if (p.talk > 0) {
        const open = reducedMotion || Math.floor(t * 9) % 2 === 0;
        for (const [k, m] of Object.entries(p.mouths)) m.visible = k === (open ? 'open' : 'flat');
        const hand = p.pose === 'point' ? l : r;
        hand.rotation.set(
          -0.9 - (reducedMotion ? 0.3 : Math.abs(Math.sin(t * 7)) * 0.6),
          0,
          hand === r ? -0.2 : 0.2,
        );
        if (!reducedMotion) p.g.position.y += Math.abs(Math.sin(t * 9)) * 0.06;
      } else if (p.talked) {
        for (const [k, m] of Object.entries(p.mouths)) m.visible = k === p.mouth;
      }
      p.talked = p.talk > 0;
      if (p.drop) {
        p.drop.visible = p.sweatOn;
        p.drop.position.y = reducedMotion ? 2.35 : 2.35 - ((t * 0.6) % 1) * 0.4;
      }
    }

    recLight.visible = reducedMotion ? true : Math.floor(t * 2) % 2 === 0;
    exhibitBoard.position.y = 1.72 + (reducedMotion ? 0 : Math.sin(t * 1.8) * 0.03);
    updateVerdict(t, dt, reducedMotion);

    gavelT = reducedMotion ? 0 : Math.max(0, gavelT - dt * 3);
    gavel.rotation.x = -Math.sin(gavelT * Math.PI) * 1.05;
    sparkleT = reducedMotion ? 0 : Math.max(0, sparkleT - dt * 0.8);
    sparkles.forEach((s, i) => {
      s.visible = sparkleT > 0;
      const a = (i / 14) * Math.PI * 2 + t;
      const r = 1.2 + (1 - sparkleT) * 1.2;
      s.position.set(PX + Math.cos(a) * r, 2.4 + Math.sin(a) * r * 0.7, PZ);
      s.rotation.y = t * 4;
    });

    punch = Math.max(0, punch - dt * 2.5);
    shake = Math.max(0, shake - dt * 3);
    const k = reducedMotion ? 0 : punch * punch;
    closeT = Math.max(0, closeT - dt);
    if (closeT > 0) {
      camera.fov = 40;
      camera.updateProjectionMatrix();
      camera.position.set(1.2, 4.2, -4.1);
      camera.lookAt(PX + 0.4, 1.5, PZ);
      if (shadowTick++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
      return;
    }

    camera.position.copy(CAM).lerp(new THREE.Vector3(PX + 2, 9, PZ + 8), k * 0.25);
    if (!reducedMotion && shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake * 0.5;
      camera.position.y += (Math.random() - 0.5) * shake * 0.5;
    }
    camera.lookAt(LOOK);
    if (shadowTick++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  return {
    software,
    people,
    jurors,
    gallery,
    update,
    anchor,
    figure,
    stance,
    depth,
    renderer,
    view,
    verdict: stageVerdict,
    talk(p, sec = 1.4) {
      for (const other of all) other.talk = 0;
      p.talk = sec;
    },
    punch() {
      punch = 1;
    },
    closeup(sec = 1.1) {
      closeT = sec;
    },
    isClose() {
      return closeT > 0;
    },
    shake(a = 1) {
      shake = a;
    },
    gavel() {
      gavelT = 1;
    },
    sparkle() {
      sparkleT = 1;
    },
    setWitness(id) {
      for (const w of witnesses) people[w].g.visible = id === w;
    },
    setDefendant(index) {
      people.defendant.g.visible = index === 0;
      people.han.g.visible = index === 1;
    },
    setExhibit(mode) {
      paintExhibitBoard(mode);
    },
    focusSide(side) {
      prosecutorRingGroup.visible = side === 'prosecutor';
      playerRing.visible = side !== 'prosecutor';
    },
    setRingColor(hex = C.mustard) {
      playerRing.material.color.set(hex);
    },
  };
}
