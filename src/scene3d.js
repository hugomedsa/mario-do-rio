// Fase 1 em 3D: renderizador Three.js que consome o estado da simulação 2D.
// Contrato: createScene3D() -> null (sem WebGL) ou { build, sync, setTile, render, dispose, canvas }.
// Unidades: 1 px do jogo = 1 unidade de mundo; y do jogo (cresce p/ baixo) = -y do mundo.
// A simulação (engine/player/enemies) NÃO é tocada aqui: só leitura do estado.
// Visual nível Metal Slug IV: luz dramática + sombras reais, céu gradiente com
// nuvens e sol, texturas procedurais (areia/tijolo/madeira) com relevo, explosões
// com flash de luz, moedas brilhantes, modelos com volume. Tudo determinístico
// (seeded), nada aleatório por frame.
import * as THREE from 'three';
import { TILE, seeded } from './engine.js';

const SKY = '#8fd4f2';
const SEA = '#0874b8';
const SAND = '#d4b978';
const SAND_TOP = '#e8d4a0';
const BRICK = '#c0653a';
const USED = '#a8884a';
const WOOD = '#8a5a30';
const SPIKE = '#d04030';
const GOLD = '#ffd23f';

const VIEW_HALF = 240; // metade de VIEW_W (480): centro do viewport 2D
const key = (tx, ty) => ty * 4096 + tx;

// ---------- texturas procedurais (baked uma vez; nada por frame) ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;   // pixelado, coerente com a estética do jogo
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Relevo neutro de tijolo: bisel + granulação (multiplica a cor da instância).
function tileTexture() {
  return canvasTex(32, 32, (g) => {
    g.fillStyle = '#d2d2d2';
    g.fillRect(0, 0, 32, 32);
    const rnd = seeded(9);
    for (let i = 0; i < 260; i++) {
      const v = 150 + Math.floor(rnd() * 100);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(Math.floor(rnd() * 32), Math.floor(rnd() * 32), 1, 1);
    }
    g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 30, 30);
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.beginPath();
    g.moveTo(2, 3);
    g.lineTo(30, 3);
    g.stroke();
  });
}

// Areia com granulação + ondulação suave (topo de tile).
function sandTexture() {
  return canvasTex(32, 32, (g) => {
    g.fillStyle = '#e8d4a0';
    g.fillRect(0, 0, 32, 32);
    const rnd = seeded(21);
    for (let i = 0; i < 320; i++) {
      const v = 190 + Math.floor(rnd() * 60);
      g.fillStyle = `rgb(${v},${Math.floor(v * 0.9)},${Math.floor(v * 0.66)})`;
      g.fillRect(Math.floor(rnd() * 32), Math.floor(rnd() * 32), 1, 1);
    }
    g.strokeStyle = 'rgba(120,90,40,0.25)';
    for (let y = 4; y < 32; y += 7) {
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= 32; x += 4) g.lineTo(x, y + Math.sin(x * 0.5) * 1.5);
      g.stroke();
    }
  });
}

// Tijolo brasileiro (fiada) com junta clara.
function brickTexture() {
  return canvasTex(32, 32, (g) => {
    g.fillStyle = '#c0653a';
    g.fillRect(0, 0, 32, 32);
    const rnd = seeded(33);
    for (let i = 0; i < 200; i++) {
      const v = 150 + Math.floor(rnd() * 70);
      g.fillStyle = `rgb(${v},${Math.floor(v * 0.6)},${Math.floor(v * 0.42)})`;
      g.fillRect(Math.floor(rnd() * 32), Math.floor(rnd() * 32), 1, 1);
    }
    g.strokeStyle = 'rgba(240,230,210,0.5)';
    g.lineWidth = 1;
    for (let y = 0; y <= 32; y += 8) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(32, y);
      g.stroke();
    }
    for (let x = 0; x <= 32; x += 16) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 16);
      g.moveTo(x + 8, 16);
      g.lineTo(x + 8, 32);
      g.stroke();
    }
  });
}

// Madeira (passarelas/plataformas) com veios.
function woodTexture() {
  return canvasTex(32, 32, (g) => {
    g.fillStyle = '#8a5a30';
    g.fillRect(0, 0, 32, 32);
    const rnd = seeded(44);
    g.strokeStyle = 'rgba(60,38,18,0.5)';
    for (let i = 0; i < 10; i++) {
      const y = Math.floor(rnd() * 32);
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= 32; x += 4) g.lineTo(x, y + Math.sin(x * 0.4 + i) * 1.2);
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,220,160,0.25)';
    g.beginPath();
    g.moveTo(0, 2);
    g.lineTo(32, 2);
    g.stroke();
  });
}

// Calçadão de Copacabana: ondas preto/branco (período 32px = seam entre faixas).
function wavePaveTexture() {
  return canvasTex(64, 16, (g) => {
    g.fillStyle = '#e8e4d8';
    g.fillRect(0, 0, 64, 16);
    g.strokeStyle = '#2a2a32';
    g.lineWidth = 2;
    for (let row = 0; row < 2; row++) {
      g.beginPath();
      const y0 = 4 + row * 8;
      for (let x = 0; x <= 64; x += 2) {
        const y = y0 + Math.sin(x * 0.196 + row * 1.7) * 2.5;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

// Mar com faixas de ondas (animado via offset no sync).
function seaTexture() {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = '#0874b8'; // mar do banner (#007bb9 amostrado)
    g.fillRect(0, 0, 64, 64);
    const rnd = seeded(66);
    g.strokeStyle = 'rgba(220,240,255,0.45)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      const y = rnd() * 64;
      const x = rnd() * 64;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k <= 20; k += 4) g.lineTo(x + k, y + Math.sin(k * 0.6 + i) * 1.2);
      g.stroke();
    }
  });
}

// Céu gradiente (fundo): azul profundo no topo -> quente no horizonte.
function skyTexture() {
  return canvasTex(8, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    // tons amostrados do banner: topo #0085fc, horizonte claro
    grad.addColorStop(0, '#0a84f5');
    grad.addColorStop(0.45, '#37a2fb');
    grad.addColorStop(0.72, '#8ccdf2');
    grad.addColorStop(1, '#ffe9c0');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

// Nuvem macia (billboard).
function cloudTexture() {
  return canvasTex(64, 32, (g) => {
    const rnd = seeded(55);
    g.clearRect(0, 0, 64, 32);
    for (let i = 0; i < 26; i++) {
      const x = 8 + rnd() * 48;
      const y = 10 + rnd() * 14;
      const r = 5 + rnd() * 9;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.85)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  });
}

// Brilho radial (sol / explosão / moeda).
function glowTexture(color = '#fff6c8') {
  return canvasTex(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, color);
    grad.addColorStop(0.4, color);
    grad.addColorStop(1, 'rgba(255,246,200,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
}

export function createScene3D() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    return null; // WebGL indisponível: main.js cai no caminho 2D
  }
  renderer.setSize(1280, 720);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog('#a8d8f0', 600, 1400);

  // Enquadra o playfield (mundo y -480..-140): chão embaixo, céu em cima.
  const CAM_Y = -310;
  const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 10, 1500);
  camera.position.set(240, CAM_Y, 410);
  camera.lookAt(240, CAM_Y, 0);

  // ---------- iluminação dramática (Metal Slug) ----------
  scene.add(new THREE.AmbientLight('#bcd8f0', 0.5));
  const hemi = new THREE.HemisphereLight('#bfe6ff', '#c8a860', 0.55); // céu+solo
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe6a8', 1.7); // sol quente, projeta sombra
  sun.position.set(440, 420, 320);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 1600;
  sun.shadow.camera.left = -700;
  sun.shadow.camera.right = 700;
  sun.shadow.camera.top = 500;
  sun.shadow.camera.bottom = -500;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  scene.add(sun.target);
  const rim = new THREE.DirectionalLight('#7fb2ff', 0.5); // contre-jour frio (contorno MS)
  rim.position.set(-300, 200, -400);
  scene.add(rim);
  // flash de explosão (compartilhado, salta para a explosão ativa)
  const explLight = new THREE.PointLight('#ff9a3d', 0, 260, 2);
  scene.add(explLight);

  // ---------- recursos compartilhados ----------
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  const G = (g) => (geos.add(g), g);
  const M = (m) => (mats.add(m), m);
  const T = (t) => (texs.add(t), t);

  const tileTex = T(tileTexture());
  const sandTex = T(sandTexture());
  const brickTex = T(brickTexture());
  const woodTex = T(woodTexture());
  const cloudTex = T(cloudTexture());
  const glowTex = T(glowTexture());

  const boxGeo = G(new THREE.BoxGeometry(TILE, TILE, TILE));
  const thinGeo = G(new THREE.BoxGeometry(TILE, 3, TILE));
  const spikeGeo = G(new THREE.ConeGeometry(5, 12, 4));
  const coinGeo = G(new THREE.CylinderGeometry(5, 5, 2, 14));
  coinGeo.rotateX(Math.PI / 2);

  const solidMat = M(new THREE.MeshLambertMaterial({ map: tileTex }));
  const thinMat = M(new THREE.MeshLambertMaterial({ map: woodTex }));
  const spikeMat = M(new THREE.MeshLambertMaterial({ color: SPIKE }));
  const coinMat = M(new THREE.MeshLambertMaterial({ color: GOLD, emissive: '#7a5a00' }));

  // ---------- estado da cena ----------
  let grid = null;
  let solidMesh = null;
  const solidIdx = new Map();
  const coins = new Map();
  let flagGroup = null;
  const clouds = [];
  const gulls = [];

  const playerGroup = new THREE.Group();
  let playerRig = null;   // pivôs do boneco articulado (animados no sync)
  let seaTexRef = null;   // textura do mar (offset animado)
  let goalFlag = null;    // bandeira do objetivo (ondula)
  const dustPool = [];    // poeira de pouso (pool fixo)
  let dustCursor = 0;
  let prevOnGround = true, landSquash = 0; // squash de pouso (detecta transição)
  const enemyMeshes = new Map();
  const itemMeshes = new Map();
  const bulletMeshes = new Map();
  const explosionMeshes = [];
  const bulletGeo = G(new THREE.SphereGeometry(2.5, 8, 6));
  const bulletMat = M(new THREE.MeshBasicMaterial({ color: GOLD }));
  const explGeo = G(new THREE.SphereGeometry(1, 12, 10));

  // ---------- cenário de fundo ----------
  function buildBackdrop(pxWidth) {
    // Mar com relevo (plano texturizado) abaixo do horizonte ~y=-350.
    const seaGeo = G(new THREE.PlaneGeometry(8000, 500, 40, 4));
    seaTexRef = T(seaTexture());
    seaTexRef.repeat.set(48, 3);
    // cor branca: o map já é colorido; multiplicar escurecia o mar
    const sea = new THREE.Mesh(seaGeo, M(new THREE.MeshLambertMaterial({ color: '#ffffff', map: seaTexRef })));
    sea.position.set(pxWidth / 2, -600, -130);
    scene.add(sea);

    // Sol com brilho (billboard aditivo).
    const sunGeo = G(new THREE.PlaneGeometry(90, 90));
    const sunGlow = new THREE.Mesh(sunGeo, M(new THREE.MeshBasicMaterial({
      map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    })));
    sunGlow.position.set(220, -100, -120);
    scene.add(sunGlow);
    const sunCore = new THREE.Mesh(G(new THREE.CircleGeometry(20, 24)), M(new THREE.MeshBasicMaterial({ color: '#fff6c8' })));
    sunCore.position.set(220, -100, -119);
    scene.add(sunCore);

    // Nuvens (billboards, derivam devagar com o tempo).
    const rnd = seeded(1234);
    for (let i = 0; i < 7; i++) {
      const cg = G(new THREE.PlaneGeometry(120 + rnd() * 90, 40 + rnd() * 24));
      const cm = new THREE.Mesh(cg, M(new THREE.MeshBasicMaterial({
        map: cloudTex, transparent: true, depthWrite: false, opacity: 0.9,
      })));
      cm.position.set(rnd() * pxWidth, -140 - rnd() * 160, -110);
      cm.userData.baseX = cm.position.x;
      cm.userData.speed = 0.4 + rnd() * 0.5;
      clouds.push(cm);
      scene.add(cm);
    }

    // Gaivotas: "m" escuro sobre o mar, deriva como as nuvens.
    const gullTex = T(canvasTex(16, 8, (g) => {
      g.strokeStyle = '#40506a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(1, 5); g.quadraticCurveTo(4, 1, 8, 4);
      g.moveTo(8, 4); g.quadraticCurveTo(12, 1, 15, 5);
      g.stroke();
    }));
    for (let i = 0; i < 3; i++) {
      const gm = new THREE.Mesh(G(new THREE.PlaneGeometry(12, 6)), M(new THREE.MeshBasicMaterial({
        map: gullTex, transparent: true, depthWrite: false,
      })));
      gm.position.set(pxWidth * (0.2 + i * 0.3), -150 - i * 14, -115);
      gm.userData.baseX = gm.position.x;
      gm.userData.baseY = gm.position.y;
      gm.userData.speed = 0.6 + i * 0.25;
      gulls.push(gm);
      scene.add(gm);
    }

    // Morros distantes: esferas achatadas que emergem acima do horizonte (atrás do mar).
    const hillGeo = G(new THREE.SphereGeometry(1, 14, 10));
    const hillMat = M(new THREE.MeshBasicMaterial({ color: '#2e8f42' }));
    const hills = new THREE.InstancedMesh(hillGeo, hillMat, 6);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 6; i++) {
      // i=0: morro discreto visível no spawn (sem dominar o horizonte)
      const w = i === 0 ? 64 : 70 + rnd() * 120;
      const h = i === 0 ? 26 : 35 + rnd() * 50;
      m.makeScale(w, h, 6);
      // base no horizonte (-350): morao assenta na linha do mar, sem "ovo" flutuando
      m.setPosition(i === 0 ? 360 : rnd() * pxWidth, -350 + h * 0.5, -140);
      hills.setMatrixAt(i, m);
    }
    scene.add(hills);

    // Marcos do Rio: Pão de Açúcar (dois domos), Cristo Redentor e morro da favela.
    const rockMat = M(new THREE.MeshBasicMaterial({ color: '#3a8a48' }));
    const domeGeo = G(new THREE.SphereGeometry(1, 16, 12));
    const loaf1 = new THREE.Mesh(domeGeo, rockMat);
    loaf1.scale.set(60, 80, 40);
    loaf1.position.set(pxWidth * 0.12, -350 + 80, -150);
    scene.add(loaf1);
    const loaf2 = new THREE.Mesh(domeGeo, rockMat); // pico segundo
    loaf2.scale.set(36, 52, 28);
    loaf2.position.set(pxWidth * 0.12 + 72, -350 + 52, -158);
    scene.add(loaf2);

    // Corcovado + Cristo: colina + estela branca de braços abertos.
    const corcovado = new THREE.Mesh(domeGeo, rockMat);
    corcovado.scale.set(95, 72, 45);
    corcovado.position.set(pxWidth * 0.35, -350 + 72, -156);
    scene.add(corcovado);
    const cristoMat = M(new THREE.MeshLambertMaterial({ color: '#ecece4' }));
    const cristo = new THREE.Group();
    const cBody = new THREE.Mesh(G(new THREE.BoxGeometry(4, 22, 3)), cristoMat);
    cBody.position.y = 11;
    const cArms = new THREE.Mesh(G(new THREE.BoxGeometry(20, 3.4, 3)), cristoMat);
    cArms.position.y = 18;
    const cHead = new THREE.Mesh(G(new THREE.SphereGeometry(2.8, 8, 6)), cristoMat);
    cHead.position.y = 24;
    cristo.add(cBody, cArms, cHead);
    cristo.position.set(pxWidth * 0.35, -206, -112); // topo do Corcovado, legível
    cristo.scale.setScalar(2.2); // marco legível a distância, como no banner
    scene.add(cristo);

    // Quiosques de praia com toldo listrado (procedural, referência do banner).
    const stripeTex = T(canvasTex(32, 8, (g) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#e8483a' : '#f6f2e8';
        g.fillRect(i * 4, 0, 4, 8);
      }
    }));
    const canopyMat = M(new THREE.MeshBasicMaterial({ map: stripeTex }));
    const kioskWood = M(new THREE.MeshLambertMaterial({ color: '#8a5a30' }));
    const kiosk = (x) => {
      const grp = new THREE.Group();
      const canopy = new THREE.Mesh(G(new THREE.BoxGeometry(46, 5, 26)), canopyMat);
      canopy.position.y = 34;
      const counter = new THREE.Mesh(G(new THREE.BoxGeometry(40, 14, 18)), kioskWood);
      counter.position.y = 7;
      grp.add(canopy, counter);
      for (const sx of [-20, 20]) {
        const post = new THREE.Mesh(G(new THREE.BoxGeometry(2.5, 34, 2.5)), kioskWood);
        post.position.set(sx, 17, 10);
        grp.add(post);
      }
      grp.position.set(x, -448, -20);
      scene.add(grp);
    };
    kiosk(pxWidth * 0.18);
    kiosk(pxWidth * 0.52);
    kiosk(pxWidth * 0.83);

    // Veleiro no horizonte (casco + mastro + vela triangular procedural).
    const sailTex = T(canvasTex(32, 32, (g) => {
      g.fillStyle = '#f8f4ea';
      g.beginPath();
      g.moveTo(2, 30);
      g.lineTo(2, 2);
      g.lineTo(30, 30);
      g.closePath();
      g.fill();
    }));
    const boat = (x) => {
      const grp = new THREE.Group();
      const hull = new THREE.Mesh(G(new THREE.BoxGeometry(56, 9, 16)), M(new THREE.MeshLambertMaterial({ color: '#7a4a28' })));
      hull.position.y = 4;
      const mast = new THREE.Mesh(G(new THREE.CylinderGeometry(1, 1, 40, 6)), M(new THREE.MeshLambertMaterial({ color: '#5a3a20' })));
      mast.position.y = 24;
      const sail = new THREE.Mesh(G(new THREE.PlaneGeometry(34, 34)), M(new THREE.MeshBasicMaterial({ map: sailTex, transparent: true, side: THREE.DoubleSide })));
      sail.position.set(-10, 26, 0);
      grp.add(hull, mast, sail);
      grp.position.set(x, -356, -124);
      scene.add(grp);
    };
    boat(pxWidth * 0.45);
    boat(pxWidth * 0.72);

    // Morro da favela: casa colorida empilhada na face (instanced, determinístico).
    const morro = new THREE.Mesh(G(new THREE.BoxGeometry(230, 96, 60)), M(new THREE.MeshLambertMaterial({ color: '#6f8f5f' })));
    morro.position.set(pxWidth * 0.86, -354 + 48, -148); // topo ~ -258
    scene.add(morro);
    const favRnd = seeded(4242);
    const fav = new THREE.InstancedMesh(
      G(new THREE.BoxGeometry(1, 1, 1)),
      M(new THREE.MeshLambertMaterial({ color: '#ffffff' })),
      40,
    );
    const favPal = ['#e8a0a0', '#a0c8e8', '#e8d8a0', '#b8e0b8', '#d8b0e0', '#e8c090'];
    const fm4 = new THREE.Matrix4();
    const fcol = new THREE.Color();
    for (let i = 0; i < 40; i++) {
      const row = i % 4; // 4 fileiras subindo o morro
      const w = 10 + favRnd() * 10, h = 8 + favRnd() * 7;
      fm4.makeScale(w, h, 6);
      fm4.setPosition(
        morro.position.x + (favRnd() * 2 - 1) * 100,
        -344 + row * 19 + h / 2,
        -114, // na frente da face do morro
      );
      fav.setMatrixAt(i, fm4);
      fcol.set(favPal[i % favPal.length]);
      fav.setColorAt(i, fcol);
    }
    scene.add(fav);
  }

  // ---------- props de praia: densidade Metal Slug IV (determinístico) ----------
  const actors = []; // animados por frame (barcos, gaivotas, frequentes, espuma)
  let levelW = 0;

  function frondTexture() {
    return canvasTex(64, 64, (g) => {
      g.clearRect(0, 0, 64, 64);
      g.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.42;
        g.strokeStyle = i % 2 ? '#2e7d32' : '#3f9a40';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(32, 34);
        g.quadraticCurveTo(
          32 + Math.cos(a) * 16, 34 + Math.sin(a) * 12,
          32 + Math.cos(a) * 29, 34 + Math.sin(a) * 22 + 10,
        );
        g.stroke();
      }
    });
  }

  function buildProps(g) {
    const rnd = seeded(913);
    const frondTex = T(frondTexture());
    const frondMat = M(new THREE.MeshBasicMaterial({
      map: frondTex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide,
    }));
    const trunkGeo = G(new THREE.CylinderGeometry(2, 3, 56, 6));
    const trunkMat = M(new THREE.MeshLambertMaterial({ color: '#8a5a30' }));
    const frondGeo = G(new THREE.PlaneGeometry(46, 46));
    const poleGeo = G(new THREE.CylinderGeometry(1, 1, 34, 6));
    const poleMat = M(new THREE.MeshLambertMaterial({ color: '#cccccc' }));

    const groundTop = (tx) => {
      for (let ty = 0; ty < g.h; ty++) {
        const ch = g.at(tx, ty);
        if (ch === '#' || ch === 'B' || ch === 'X' || ch === '?') return ty;
      }
      return -1;
    };

    // Calçadão de Copacabana: faixa de ondas no topo do chão (vista de topo).
    const paveTex = T(wavePaveTexture());
    paveTex.repeat.set(Math.ceil((levelW + 400) / 64), 1.5);
    const paveGeo = G(new THREE.PlaneGeometry(levelW + 400, 24));
    paveGeo.rotateX(-Math.PI / 2);
    const pave = new THREE.Mesh(paveGeo, M(new THREE.MeshLambertMaterial({ map: paveTex })));
    pave.position.set(levelW / 2, -447.8, 0); // 0.2 acima do topo dos tiles (-448)
    pave.receiveShadow = true;
    scene.add(pave);

    for (let tx = 3; tx < g.w - 3; tx += 2) {
      const ty = groundTop(tx);
      if (ty < 0) continue;
      const r = rnd();
      const x = tx * TILE + 8;
      const y = -ty * TILE; // superfície do chão
      if (r < 0.14) {
        // coqueiro: tronco inclinado + coroa de folhas (billboard alfa)
        const palm = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 28;
        trunk.rotation.z = (rnd() - 0.5) * 0.3;
        trunk.castShadow = true;
        const frond = new THREE.Mesh(frondGeo, frondMat);
        frond.position.y = 58;
        palm.add(trunk, frond);
        palm.position.set(x, y, -16);
        palm.scale.setScalar(0.8 + rnd() * 0.5);
        palm.userData.phase = rnd() * 6.28;
        actors.push({ kind: 'palm', mesh: palm }); // balanço do vento no sync
        scene.add(palm);
      } else if (r < 0.24) {
        // guarda-sol de praia: poste + cone listrado
        const um = new THREE.Group();
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.y = 17;
        const canopy = new THREE.Mesh(
          G(new THREE.ConeGeometry(20, 10, 10)),
          M(canopyMat),
        );
        canopy.position.y = 36;
        canopy.castShadow = true;
        um.add(pole, canopy);
        um.position.set(x, y, -10);
        scene.add(um);
      } else if (r < 0.30) {
        // quiosque/barraca: caixa + toldo
        const k = new THREE.Group();
        const body = new THREE.Mesh(
          G(new THREE.BoxGeometry(26, 18, 14)),
          M(new THREE.MeshLambertMaterial({ color: '#d8c088' })),
        );
        body.position.y = 9;
        body.castShadow = true;
        const roof = new THREE.Mesh(
          G(new THREE.BoxGeometry(30, 4, 18)),
          M(new THREE.MeshLambertMaterial({ color: '#c0653a' })),
        );
        roof.position.y = 20;
        roof.castShadow = true;
        k.add(body, roof);
        k.position.set(x, y, -14);
        scene.add(k);
      } else if (r < 0.34) {
        // poste de luz
        const lamp = new THREE.Group();
        const p = new THREE.Mesh(poleGeo, poleMat);
        p.position.y = 17;
        const bulb = new THREE.Mesh(
          G(new THREE.SphereGeometry(3, 8, 6)),
          M(new THREE.MeshLambertMaterial({ color: '#fff6c8', emissive: '#c8a840' })),
        );
        bulb.position.y = 35;
        lamp.add(p, bulb);
        lamp.position.set(x, y, -8);
        scene.add(lamp);
      }
    }

    // silhueta da cidade ao fundo (nevoa por distance fog) + janelas
    const cityWin = T(canvasTex(16, 16, (g) => {
      g.fillStyle = '#a8c4d8';
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = 'rgba(40,60,90,0.55)';
      for (let y = 2; y < 16; y += 5) {
        for (let x = 2; x < 16; x += 5) g.fillRect(x, y, 2, 3);
      }
    }));
    // map já é colorido: color precisa ser branco (senão multiplica e escurece)
    const cityMat = M(new THREE.MeshLambertMaterial({ color: '#ffffff', map: cityWin }));
    const cityGeo = G(new THREE.BoxGeometry(1, 1, 1));
    const city = new THREE.InstancedMesh(cityGeo, cityMat, 40);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 40; i++) {
      const w = 30 + rnd() * 50;
      const h = 40 + rnd() * 110;
      m4.makeScale(w, h, 10);
      // base 60 abaixo do horizonte: o mar (z=-130, na frente) esconde a folga
      // que a perspectiva cria para objetos mais distantes na mesma altura
      m4.setPosition(rnd() * levelW, -410 + h / 2, -260);
      city.setMatrixAt(i, m4);
    }
    scene.add(city);

    // espuma da quebra-mar na linha do horizonte (gradiente suave, sem linha dura)
    const foamTex = T(canvasTex(4, 16, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 16);
      grad.addColorStop(0, 'rgba(234,246,255,0)');
      grad.addColorStop(0.5, 'rgba(234,246,255,0.9)');
      grad.addColorStop(1, 'rgba(234,246,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 4, 16);
    }));
    const foam = new THREE.Mesh(
      G(new THREE.PlaneGeometry(8000, 10)),
      M(new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.6, depthWrite: false })),
    );
    foam.position.set(levelW / 2, -349, -128);
    scene.add(foam);
    actors.push({ kind: 'foam', mesh: foam });

    // barcos à deriva no mar
    for (let i = 0; i < 3; i++) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(
        G(new THREE.BoxGeometry(22, 6, 9)),
        M(new THREE.MeshLambertMaterial({ color: i === 1 ? '#7a4a28' : '#3a5a8a' })),
      );
      const sail = new THREE.Mesh(
        G(new THREE.PlaneGeometry(10, 14)),
        M(new THREE.MeshBasicMaterial({ color: '#f4f0e0', side: THREE.DoubleSide })),
      );
      sail.position.set(2, 10, 0);
      boat.add(hull, sail);
      boat.position.set(rnd() * levelW, -362 - i * 14, -126);
      boat.userData = { baseX: boat.position.x, speed: 0.3 + rnd() * 0.4, phase: rnd() * 6 };
      scene.add(boat);
      actors.push({ kind: 'boat', mesh: boat });
    }

    // gaivotas cruzando o céu
    for (let i = 0; i < 4; i++) {
      const gull = new THREE.Group();
      const wingGeo = G(new THREE.PlaneGeometry(8, 2));
      const wingMat = M(new THREE.MeshBasicMaterial({ color: '#f8f8f8', side: THREE.DoubleSide }));
      const w1 = new THREE.Mesh(wingGeo, wingMat);
      w1.rotation.z = 0.5;
      w1.position.x = -4;
      const w2 = new THREE.Mesh(wingGeo, wingMat);
      w2.rotation.z = -0.5;
      w2.position.x = 4;
      gull.add(w1, w2);
      gull.position.set(rnd() * levelW, -180 - rnd() * 80, -90);
      gull.userData = { baseX: gull.position.x, y0: gull.position.y, speed: 0.8 + rnd() * 0.6, phase: rnd() * 6 };
      scene.add(gull);
      actors.push({ kind: 'gull', mesh: gull });
    }

    // faiscas no mar (streaks aditivos que deslizam)
    for (let i = 0; i < 10; i++) {
      const sp = new THREE.Mesh(
        G(new THREE.PlaneGeometry(40 + rnd() * 60, 2)),
        M(new THREE.MeshBasicMaterial({
          color: '#dff2ff', transparent: true, opacity: 0.5,
          blending: THREE.AdditiveBlending, depthWrite: false,
        })),
      );
      sp.position.set(rnd() * levelW, -368 - rnd() * 70, -127);
      sp.userData = { baseX: sp.position.x, speed: 0.5 + rnd(), phase: rnd() * 6 };
      scene.add(sp);
      actors.push({ kind: 'sparkle', mesh: sp });
    }

    // véu de neblina no horizonte (mistura cidade+mar, look MS4)
    const haze = new THREE.Mesh(
      G(new THREE.PlaneGeometry(8000, 46)),
      M(new THREE.MeshBasicMaterial({
        color: '#eaf4fb', transparent: true, opacity: 0.22,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })),
    );
    haze.position.set(levelW / 2, -344, -254);
    scene.add(haze);

    // vôlei de praia: rede + bola quicando (determinístico)
    {
      let tx = Math.floor(g.w / 2);
      let ty = groundTop(tx);
      for (let k = 0; k < 12 && (ty < 0 || g.at(tx, ty - 1) !== ' '); k++) { tx++; ty = groundTop(tx); }
      if (ty >= 0) {
        const x = tx * TILE + 8;
        const y = -ty * TILE;
        const p1 = new THREE.Mesh(poleGeo, poleMat);
        p1.position.set(x - 22, y + 17, -10);
        const p2 = new THREE.Mesh(poleGeo, poleMat);
        p2.position.set(x + 22, y + 17, -10);
        const net = new THREE.Mesh(
          G(new THREE.PlaneGeometry(44, 12)),
          M(new THREE.MeshBasicMaterial({
            color: '#f4f0e0', transparent: true, opacity: 0.75, side: THREE.DoubleSide,
          })),
        );
        net.position.set(x, y + 14, -10);
        scene.add(p1, p2, net);
        const ball = new THREE.Mesh(
          G(new THREE.SphereGeometry(4, 10, 8)),
          M(new THREE.MeshLambertMaterial({ color: '#f8f8f0', emissive: '#404038' })),
        );
        ball.position.set(x, y + 8, -8);
        ball.castShadow = true;
        scene.add(ball);
        actors.push({ kind: 'ball', mesh: ball, y0: y + 8, phase: 0 });
      }
    }

    // frequentes na areia (bob deterministic)
    const skinMats = ['#c86a3a', '#8a4a28', '#e0a070'].map((c) => M(new THREE.MeshLambertMaterial({ color: c })));
    const shirtMats = ['#e04848', '#48a0e0', '#f0c040', '#40b060'].map((c) => M(new THREE.MeshLambertMaterial({ color: c })));
    for (let i = 0; i < 16; i++) {
      const tx = 4 + Math.floor(rnd() * (g.w - 8));
      const ty = groundTop(tx);
      if (ty < 0) continue;
      const p = new THREE.Group();
      const body = new THREE.Mesh(G(new THREE.BoxGeometry(6, 10, 4)), shirtMats[i % 4]);
      body.position.y = 5;
      const head = new THREE.Mesh(G(new THREE.SphereGeometry(3, 8, 6)), skinMats[i % 3]);
      head.position.y = 13;
      p.add(body, head);
      p.position.set(tx * TILE + 8 + (rnd() - 0.5) * 10, -ty * TILE, -6);
      p.userData = { y0: p.position.y, phase: rnd() * 6 };
      scene.add(p);
      actors.push({ kind: 'person', mesh: p });
    }
  }

  function build(g) {
    grid = g;
    levelW = g.pxWidth;
    const m4 = new THREE.Matrix4();
    const col = new THREE.Color();

    const solids = [];
    const thins = [];
    const spikes = [];
    for (let ty = 0; ty < g.h; ty++) {
      for (let tx = 0; tx < g.w; tx++) {
        const ch = g.at(tx, ty);
        if (ch === '#') solids.push({ tx, ty, color: SAND, tex: sandTex });
        else if (ch === 'B') solids.push({ tx, ty, color: BRICK, tex: brickTex });
        else if (ch === '?') solids.push({ tx, ty, color: GOLD, tex: tileTex });
        else if (ch === 'X') solids.push({ tx, ty, color: USED, tex: tileTex });
        else if (ch === '-') thins.push({ tx, ty });
        else if (ch === '^') spikes.push({ tx, ty });
        else if (ch === 'C') {
          const coin = new THREE.Mesh(coinGeo, coinMat);
          coin.position.set(tx * TILE + 8, -(ty * TILE + 8), 0);
          coin.castShadow = true;
          scene.add(coin);
          coins.set(key(tx, ty), coin);
        } else if (ch === 'G') {
          flagGroup = new THREE.Group();
          const poleGeo = G(new THREE.CylinderGeometry(1.4, 1.4, 40, 8));
          const pole = new THREE.Mesh(poleGeo, M(new THREE.MeshLambertMaterial({ color: '#cccccc' })));
          pole.position.set(tx * TILE + 8, -(ty + 1) * TILE + 20, 0);
          pole.castShadow = true;
          const flagGeo = G(new THREE.PlaneGeometry(14, 9));
          flagGeo.translate(7, 0, 0); // pivô na borda do mastro (ondula no sync)
          const flag = new THREE.Mesh(flagGeo, M(new THREE.MeshBasicMaterial({ color: '#1d9e57', side: THREE.DoubleSide })));
          flag.position.set(tx * TILE + 9, -(ty + 1) * TILE + 34, 0);
          goalFlag = flag;
          flagGroup.add(pole, flag);
          scene.add(flagGroup);
        }
      }
    }

    // Tiles com relevo: um InstancedMesh por textura (areia/tijolo/neutro).
    // Agrupa por textura para aplicar o map certo; cor por instância mantém variação.
    const groups = new Map(); // texKey -> { tex, items }
    for (const s of solids) {
      const tk = s.tex.uuid;
      if (!groups.has(tk)) groups.set(tk, { tex: s.tex, items: [] });
      groups.get(tk).items.push(s);
    }
    const rnd = seeded(77);
    for (const { tex, items } of groups.values()) {
      const mat = M(new THREE.MeshLambertMaterial({ map: tex }));
      const mesh = new THREE.InstancedMesh(boxGeo, mat, items.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      items.forEach((s, i) => {
        m4.setPosition(s.tx * TILE + 8, -(s.ty * TILE + 8), 0);
        mesh.setMatrixAt(i, m4);
        col.set(s.color);
        const j = 0.94 + rnd() * 0.12;
        col.multiplyScalar(j);
        mesh.setColorAt(i, col);
        solidIdx.set(key(s.tx, s.ty), { mesh, index: i });
      });
      mesh.instanceColor.needsUpdate = true;
      scene.add(mesh);
      if (!solidMesh) solidMesh = mesh; // referência p/ setTile (usa o 1º grupo)
    }

    const thinMesh = new THREE.InstancedMesh(thinGeo, thinMat, Math.max(1, thins.length));
    thinMesh.castShadow = true;
    thinMesh.receiveShadow = true;
    thins.forEach((s, i) => {
      m4.setPosition(s.tx * TILE + 8, -(s.ty * TILE + 1.5), 0);
      thinMesh.setMatrixAt(i, m4);
    });
    thinMesh.count = thins.length;
    scene.add(thinMesh);

    const spikeMesh = new THREE.InstancedMesh(spikeGeo, spikeMat, Math.max(1, spikes.length));
    spikeMesh.castShadow = true;
    spikes.forEach((s, i) => {
      m4.setPosition(s.tx * TILE + 8, -(s.ty * TILE + 6), 0);
      spikeMesh.setMatrixAt(i, m4);
    });
    spikeMesh.count = spikes.length;
    scene.add(spikeMesh);

    buildPlayer();
    buildBackdrop(g.pxWidth);
    buildProps(g);
    buildActors(g);
  }

  const muzzleMeshes = [];

  // ---------- sprites 2.5D: billboards da cartela recortada (tools/sprite-cutout.py) ----------
  // Desliga com ?mdr_sprites=0 (volta ao boneco articulado em caixas).
  const SPRITES_ON = !(typeof location !== 'undefined' && /[?&]mdr_sprites=0/.test(location.search));
  const GROUND_Y = -448; // topo dos tiles (pave em -447.8)
  const texLoader = new THREE.TextureLoader();
  const texCache = new Map();
  function charTex(slug, pose) {
    const key = `${slug}/${pose}`;
    let tx = texCache.get(key);
    if (!tx) {
      tx = texLoader.load(`assets/characters/${key}.png`);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.magFilter = THREE.NearestFilter;
      tx.minFilter = THREE.NearestFilter;
      tx.generateMipmaps = false;
      texCache.set(key, tx);
    }
    return tx;
  }
  const POSE_H = { parado: 1, andar: 1, correr: 1, pular: 0.95, agachar: 0.72, deslizar: 0.6 };
  let blobTex = null;
  function shadowMat() {
    if (!blobTex) {
      blobTex = T(canvasTex(32, 32, (g) => {
        const gr = g.createRadialGradient(16, 16, 2, 16, 16, 16);
        gr.addColorStop(0, 'rgba(0,0,0,0.5)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 32, 32);
      }));
    }
    return M(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  }
  function makeBillboard(slug, pose, hUnits) {
    const mat = M(new THREE.MeshBasicMaterial({
      map: charTex(slug, pose), transparent: true, depthWrite: false,
    }));
    const mesh = new THREE.Mesh(G(new THREE.PlaneGeometry(1, 1)), mat);
    mesh.userData = { slug, pose, hUnits, aspect: 0.62 };
    mesh.renderOrder = 2;
    // sombra de contato (blob) nos pés: assenta o personagem no chão 2.5D
    const sh = new THREE.Mesh(G(new THREE.PlaneGeometry(1, 1)), shadowMat());
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = -0.49;
    sh.renderOrder = 1;
    mesh.userData.sh = sh;
    mesh.add(sh);
    return mesh;
  }
  function setBillboard(mesh, pose) {
    if (mesh.userData.pose === pose) return;
    mesh.userData.pose = pose;
    mesh.material.map = charTex(mesh.userData.slug, pose);
    mesh.material.needsUpdate = true;
  }
  // redimensiona pelo aspect real do PNG; feetY = origem nos pés (null = centro)
  function fitBillboard(mesh, feetY) {
    const tx = mesh.material.map;
    if (tx && tx.image && tx.image.height) {
      mesh.userData.aspect = tx.image.width / tx.image.height;
    }
    const h = mesh.userData.hUnits * (POSE_H[mesh.userData.pose] || 1);
    mesh.scale.set(h * mesh.userData.aspect, h, 1);
    if (feetY != null) mesh.position.y = feetY + h / 2;
    const sh = mesh.userData.sh;
    if (sh) {
      sh.scale.set(0.9 / mesh.userData.aspect, 0.35 * h, 1);
      sh.position.y = 0.3 / h - 0.5; // lige acima do passeio (evita z-fight)
    }
  }

  // atores de ambiente (midground z=-10): dançam/andam sem input
  const ACTOR_DEFS = [
    { slug: 'loira-copacabana', poses: ['andar', 'parado'], fx: 0.05, h: 17, cycle: 34 },
    { slug: 'ambulante', poses: ['andar'], fx: 0.1, h: 17, walk: 40 },
    { slug: 'mulata-samba', poses: ['parado', 'andar', 'pular'], fx: 0.16, h: 18, cycle: 26 },
    { slug: 'vendedora-agua', poses: ['andar'], fx: 0.3, h: 17, walk: 60 },
    { slug: 'pescador', poses: ['parado'], fx: 0.46, h: 18 },
    { slug: 'ambulante', poses: ['andar'], fx: 0.58, h: 17, walk: 45 },
    { slug: 'loira-copacabana', poses: ['andar', 'parado'], fx: 0.72, h: 17, cycle: 34 },
    { slug: 'jogador-futevolei', poses: ['parado', 'pular'], fx: 0.86, h: 18, cycle: 30 },
    { slug: 'moleque-laje', poses: ['parado', 'correr'], fx: 0.66, h: 16, cycle: 28 },
    { slug: 'garota-rio', poses: ['parado'], fx: 0.94, h: 17 },
  ];
  const envActors = [];
  function buildActors(g) {
    for (const d of ACTOR_DEFS) {
      const m = makeBillboard(d.slug, d.poses[0], d.h);
      m.position.set(d.fx * g.pxWidth, GROUND_Y, -10);
      m.userData.def = d;
      scene.add(m);
      envActors.push(m);
      fitBillboard(m, GROUND_Y);
    }
  }

  let playerSprite = null;

  function buildPlayer() {
    if (SPRITES_ON) {
      playerSprite = makeBillboard('malandro', 'parado', 20);
      playerGroup.add(playerSprite);
      scene.add(playerGroup);
      return;
    }
    // Boneco articulado com pivôs (pernas/braços/cabeça giram no sync).
    // Paleta do drawPlayer 2D: pele #f2c49b, camisa amarela #ffd23f,
    // short azul #2f6fd0; boné verde Brasil. Modelado em espaço 20 (h/20 escala).
    const mat = (c) => M(new THREE.MeshLambertMaterial({ color: c }));
    const skin = mat('#f2c49b'), shirt = mat('#ffd23f'), shorts = mat('#2f6fd0'),
      capM = mat('#1f9d55'), dark = mat('#2a2a34'), hair = mat('#3a2a20'),
      white = mat('#f5f5f0');
    const box = (w, h, d, m, x, y, z, parent) => {
      const mesh = new THREE.Mesh(G(new THREE.BoxGeometry(w, h, d)), m);
      mesh.position.set(x, y, z || 0);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    // pernas: pivô no quadril (y=8), pé calçado
    const mkLeg = (sx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 2.6, 8, 0);
      box(3.6, 6, 4, skin, 0, -3, 0, pivot);
      box(4, 2, 5.2, dark, 0, -7, 0.6, pivot);
      playerGroup.add(pivot);
      return pivot;
    };
    const legL = mkLeg(-1), legR = mkLeg(1);
    // torso: shorts + camisa + arma no cinto
    const torso = new THREE.Group();
    playerGroup.add(torso);
    box(9.6, 4.4, 6.8, shorts, 0, 10, 0, torso);
    box(10, 7, 7, shirt, 0, 13.8, 0, torso);
    box(2, 2, 2, dark, 4.4, 9.6, 3, torso); // coldre/arma
    // braços: pivô no ombro (manga + antebraço + mão)
    const mkArm = (sx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 6.4, 15.6, 0);
      box(3.4, 3, 3.8, shirt, 0, -1.5, 0, pivot);
      box(2.8, 4.5, 3.2, skin, 0, -5, 0, pivot);
      playerGroup.add(pivot);
      return pivot;
    };
    const armL = mkArm(-1), armR = mkArm(1);
    box(1.8, 2.2, 4.5, dark, 0, -6.6, 1.6, armR); // arma na mão direita
    // cabeça: pivô no pescoço; rosto voltado +z (frente do personagem)
    const head = new THREE.Group();
    head.position.set(0, 17.2, 0);
    torso.add(head);
    box(6.6, 6.2, 6, skin, 0, 3.1, 0, head);
    box(6.9, 2.2, 6.3, hair, 0, 4.6, -0.6, head);      // cabelo por baixo do boné
    box(1.1, 1.5, 0.6, dark, -1.7, 3.4, 3.1, head);    // olho esq
    box(1.1, 1.5, 0.6, dark, 1.7, 3.4, 3.1, head);     // olho dir
    box(1.1, 0.5, 0.6, white, -1.7, 3.9, 3.15, head);  // brilho olho esq
    box(1.1, 0.5, 0.6, white, 1.7, 3.9, 3.15, head);   // brilho olho dir
    box(2.2, 0.7, 0.6, dark, 0, 1.2, 3.1, head);       // boca
    box(7, 2.2, 6.6, capM, 0, 6.6, 0, head);           // boné
    box(5.4, 0.9, 3.2, capM, 0, 5.9, 4, head);         // aba do boné
    playerRig = { torso, head, armL, armR, legL, legR };
    scene.add(playerGroup);
  }

  function enemyMesh(e) {
    let g2 = enemyMeshes.get(e);
    if (g2) return g2;
    if (e.type === 'bola') {
      const geo = G(new THREE.SphereGeometry(7, 14, 12));
      const mat = M(new THREE.MeshLambertMaterial({ color: '#8a5a30', map: tileTex }));
      g2 = new THREE.Mesh(geo, mat);
      g2.castShadow = true;
    } else if (SPRITES_ON) {
      g2 = makeBillboard('traficante-morro', 'andar', e.h || 20);
    } else {
      g2 = new THREE.Group();
      const bodyGeo = G(new THREE.BoxGeometry(12, 10, 10));
      const bodyMat = M(new THREE.MeshLambertMaterial({ color: '#30303e' }));
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = -3;
      body.castShadow = true;
      const headGeo = G(new THREE.SphereGeometry(4, 12, 10));
      const headMat = M(new THREE.MeshLambertMaterial({ color: '#c86a3a' }));
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 6;
      head.castShadow = true;
      const armGeo = G(new THREE.BoxGeometry(3, 6, 3));
      const armMat = M(new THREE.MeshLambertMaterial({ color: '#30303e' }));
      const a1 = new THREE.Mesh(armGeo, armMat);
      a1.position.set(-7, -2, 0);
      a1.castShadow = true;
      const a2 = new THREE.Mesh(armGeo, armMat);
      a2.position.set(7, -2, 0);
      a2.castShadow = true;
      g2.add(body, head, a1, a2);
    }
    scene.add(g2);
    enemyMeshes.set(e, g2);
    return g2;
  }

  function itemMesh(it) {
    let mesh = itemMeshes.get(it);
    if (mesh) return mesh;
    const isCel = it.kind === 'celular';
    const geo = G(new THREE.BoxGeometry(9, 12, 7));
    const mat = M(new THREE.MeshLambertMaterial({
      color: isCel ? '#181828' : '#9fdc60',
      emissive: isCel ? '#101020' : '#1a3a10',
    }));
    mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    scene.add(mesh);
    itemMeshes.set(it, mesh);
    return mesh;
  }

  // ---------- sync por frame (só leitura do estado) ----------
  function sync(view) {
    const { player, enemies, items, bullets, explosions, camX, t } = view;
    const shake = view.shake || 0;
    const muzzles = view.muzzles || null;

    // jogador: posição + rig animado (só leitura do estado)
    playerGroup.position.set(player.x + player.w / 2, -(player.y + player.h), 0);
    playerGroup.rotation.y = playerSprite ? 0 : (player.dir > 0 ? 0.3 : Math.PI - 0.3);
    if (playerSprite) {
      const pose = player.dead ? 'agachar'
        : (!player.onGround ? 'pular'
          : (Math.abs(player.vx) > 2.2 ? 'correr'
            : (Math.abs(player.vx) > 0.5 ? 'andar' : 'parado')));
      setBillboard(playerSprite, pose);
      fitBillboard(playerSprite, 0);
      playerSprite.scale.x *= (player.dir > 0 ? 1 : -1);
      if (player.onGround && Math.abs(player.vx) > 0.5) {
        playerSprite.position.y += Math.abs(Math.sin(player.frame * 0.38)) * 0.6;
      }
      // "articulação" fake: balanço lateral no passo, mais aberto no ar
      playerSprite.rotation.z = Math.abs(player.vx) > 0.5
        ? Math.sin(player.frame * 0.38) * (player.onGround ? 0.05 : 0.09)
        : 0;
    }
    playerGroup.rotation.z = player.dead
      ? Math.min(1.3, player.deadTimer * 0.06)
      : (player.onGround && Math.abs(player.vx) > 0.5 ? Math.sin(player.frame * 0.4) * 0.05 : 0);
    // squash de pouso (detecta transição ar->chao) + poeira do pool
    while (dustPool.length < 14) {
      const dmat = M(new THREE.MeshBasicMaterial({
        map: glowTex, color: '#d8c9a3', transparent: true, depthWrite: false,
      }));
      const dmesh = new THREE.Mesh(G(new THREE.PlaneGeometry(10, 10)), dmat);
      dmesh.visible = false;
      scene.add(dmesh);
      dustPool.push({ mesh: dmesh, life: 0, vx: 0, vy: 0 });
    }
    if (!prevOnGround && player.onGround) {
      landSquash = 8;
      const px = player.x + player.w / 2, py = -(player.y + player.h);
      for (let i = 0; i < 6; i++) {
        dustCursor = (dustCursor + 1) % dustPool.length;
        const d = dustPool[dustCursor];
        d.life = 20 + (i % 3) * 4;
        d.vx = (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.5);
        d.vy = 0.5 + (i % 2) * 0.35;
        d.mesh.visible = true;
        d.mesh.position.set(px + (i - 2.5) * 3.5, py + 2, 2);
        d.mesh.material.opacity = 0.7;
        d.mesh.scale.setScalar(0.6);
      }
    }
    prevOnGround = player.onGround;
    if (landSquash > 0) {
      landSquash--;
      const k = landSquash / 8;
      playerGroup.scale.set(1 + 0.16 * k, (player.h / 20) * (1 - 0.2 * k), 1);
    } else {
      playerGroup.scale.set(1, player.h / 20, 1);
    }
    if (playerRig) {
      const r = playerRig;
      const spd = Math.min(1, Math.abs(player.vx) * 0.45);
      const ph = player.frame * 0.38;
      if (player.dead) {
        r.armL.rotation.x = -2.6; r.armR.rotation.x = -2.6;
        r.legL.rotation.x = 0.5; r.legR.rotation.x = -0.5;
        r.torso.position.y = 0;
      } else if (!player.onGround) {
        // vy < 0 = subindo (coord y de tela); pose de pulso vs queda
        if (player.vy < 0) {
          r.legL.rotation.x = -0.6; r.legR.rotation.x = 0.35;
          r.armL.rotation.x = 0.7; r.armR.rotation.x = -1.6;
        } else {
          r.legL.rotation.x = 0.3; r.legR.rotation.x = -0.3;
          r.armL.rotation.x = -0.5; r.armR.rotation.x = 0.5;
        }
        r.torso.position.y = 0;
      } else if (spd > 0.05) {
        const s = Math.sin(ph) * spd;
        r.legL.rotation.x = s * 0.8; r.legR.rotation.x = -s * 0.8;
        r.armL.rotation.x = -s * 0.6; r.armR.rotation.x = s * 0.6;
        r.torso.position.y = Math.abs(Math.sin(ph)) * 0.4; // bob do passo
      } else {
        const b = Math.sin(t * 0.06) * 0.08; // respiracao parado
        r.legL.rotation.x = 0; r.legR.rotation.x = 0;
        r.armL.rotation.x = b; r.armR.rotation.x = -b;
        r.torso.position.y = 0;
      }
      // invencibilidade: piscar (barato, sem alocar)
      playerGroup.visible = player.dead || player.invuln <= 0 || (player.frame & 4) === 0;
    }

    // inimigos
    const eSet = new Set(enemies);
    for (const [e, mesh] of enemyMeshes) {
      if (!eSet.has(e)) { scene.remove(mesh); enemyMeshes.delete(e); continue; }
    }
    for (const e of enemies) {
      const mesh = enemyMesh(e);
      mesh.position.set(e.x + e.w / 2, -(e.y + e.h / 2), 0);
      if (mesh.userData && mesh.userData.slug) {
        fitBillboard(mesh);
        mesh.scale.x *= (e.vx >= 0 ? 1 : -1);
      }
      if (e.type === 'bola') mesh.rotation.z = -e.x * 0.12;
      if (!e.alive) mesh.rotation.z = Math.min(1.3, e.deadTimer * 0.08);
    }

    // itens
    const iSet = new Set(items);
    for (const [it, mesh] of itemMeshes) {
      if (!iSet.has(it)) { scene.remove(mesh); itemMeshes.delete(it); }
    }
    for (const it of items) {
      const mesh = itemMesh(it);
      mesh.position.set(it.x + it.w / 2, -(it.y + it.h / 2), 0);
    }

    // balas
    const bSet = new Set(bullets);
    for (const [b, mesh] of bulletMeshes) {
      if (!bSet.has(b)) { scene.remove(mesh); bulletMeshes.delete(b); }
    }
    for (const b of bullets) {
      let mesh = bulletMeshes.get(b);
      if (!mesh) {
        mesh = new THREE.Mesh(bulletGeo, bulletMat);
        scene.add(mesh);
        bulletMeshes.set(b, mesh);
      }
      mesh.position.set(b.x + b.w / 2, -(b.y + b.h / 2), 2);
    }

    // explosões: pool de 10 brilhantes (aditivo) + flash de luz compartilhado
    while (explosionMeshes.length < 10) {
      const mat = M(new THREE.MeshBasicMaterial({
        map: glowTex, color: '#ff9a3d', transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      const mesh = new THREE.Mesh(explGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      explosionMeshes.push(mesh);
    }
    let bestEx = null;
    explosionMeshes.forEach((mesh, i) => {
      const ex = explosions[i];
      if (!ex) { mesh.visible = false; return; }
      mesh.visible = true;
      const k = (24 - ex.life) / 24;
      mesh.scale.setScalar(3 + k * 16);
      mesh.material.opacity = Math.max(0, 1 - k);
      mesh.position.set(ex.x, -ex.y, 4);
      if (!bestEx || ex.life > bestEx.life) bestEx = ex;
    });
    if (bestEx) {
      const k = (24 - bestEx.life) / 24;
      explLight.position.set(bestEx.x, -bestEx.y, 24);
      explLight.intensity = Math.max(0, (1 - k) * 3.4);
    } else {
      explLight.intensity = 0;
    }

    // moedas giram
    for (const [k, coin] of coins) {
      coin.rotation.y = t * 3 + (k % 97) * 0.7;
    }

    // atores de ambiente: ciclo de poses + passeio
    for (const m of envActors) {
      const d = m.userData.def;
      let sign = 1;
      if (d.walk) {
        const ph = t * 0.02 + d.fx * 9;
        m.position.x = d.fx * levelW + Math.sin(ph) * d.walk;
        sign = Math.cos(ph) >= 0 ? 1 : -1;
      }
      if (d.cycle) {
        setBillboard(m, d.poses[Math.floor(t / d.cycle + d.fx * 7) % d.poses.length]);
        m.rotation.z = Math.sin(t * 0.003 + d.fx * 9) * 0.05;
      }
      fitBillboard(m, GROUND_Y);
      m.scale.x *= sign;
    }

    // nuvens derivam (determinístico via t)
    for (const cm of clouds) {
      cm.position.x = cm.userData.baseX + Math.sin(t * 0.004 * cm.userData.speed + cm.userData.baseX) * 26;
    }
    for (const gm of gulls) {
      gm.position.x = gm.userData.baseX + Math.sin(t * 0.004 * gm.userData.speed + gm.userData.baseX) * 34;
      gm.position.y = gm.userData.baseY + Math.sin(t * 0.01 + gm.userData.baseX) * 2;
    }

    // props vivos: espuma pulsa, barcos à deriva, gaivotas cruzam, frequentes bob
    for (const a of actors) {
      if (a.kind === 'foam') {
        a.mesh.material.opacity = 0.45 + Math.sin(t * 0.003) * 0.25;
      } else if (a.kind === 'boat') {
        const u = a.mesh.userData;
        a.mesh.position.x = u.baseX + Math.sin(t * 0.0006 * u.speed + u.phase) * 60;
        a.mesh.position.y += Math.sin(t * 0.004 + u.phase) * 0.05;
        a.mesh.rotation.z = Math.sin(t * 0.003 + u.phase) * 0.06;
      } else if (a.kind === 'gull') {
        const u = a.mesh.userData;
        a.mesh.position.x = ((u.baseX + t * 0.02 * u.speed) % (levelW + 200)) - 100;
        a.mesh.position.y = u.y0 + Math.sin(t * 0.01 + u.phase) * 14;
        a.mesh.rotation.z = Math.sin(t * 0.02 + u.phase) * 0.2;
      } else if (a.kind === 'person') {
        const u = a.mesh.userData;
        a.mesh.position.y = u.y0 + Math.abs(Math.sin(t * 0.004 + u.phase)) * 2;
      } else if (a.kind === 'sparkle') {
        const u = a.mesh.userData;
        a.mesh.position.x = u.baseX + Math.sin(t * 0.001 * u.speed + u.phase) * 90;
        a.mesh.material.opacity = 0.25 + Math.abs(Math.sin(t * 0.002 + u.phase)) * 0.4;
      } else if (a.kind === 'ball') {
        a.mesh.position.y = a.y0 + Math.abs(Math.sin(t * 0.006 + a.phase)) * 34;
        a.mesh.rotation.z = t * 0.02;
      } else if (a.kind === 'palm') {
        a.mesh.rotation.z = Math.sin(t * 0.0018 + a.mesh.userData.phase) * 0.05;
      }
    }

    // mar deriva (offset da textura) e bandeira do objetivo ondula
    if (seaTexRef) seaTexRef.offset.x = (t * 0.000012) % 1;
    if (goalFlag) {
      goalFlag.rotation.y = Math.sin(t * 0.004) * 0.45;
      goalFlag.scale.x = 0.85 + Math.abs(Math.sin(t * 0.004)) * 0.15;
    }

    // poeira de pouso: expande, sobe devagar e some (pool fixo, sem alloc)
    for (const d of dustPool) {
      if (d.life <= 0) continue;
      d.life--;
      const k = d.life / 28;
      d.mesh.position.x += d.vx;
      d.mesh.position.y += d.vy;
      d.vy *= 0.92;
      d.mesh.material.opacity = k * 0.7;
      d.mesh.scale.setScalar(0.6 + (1 - k) * 1.5);
      if (d.life <= 0) d.mesh.visible = false;
    }

    // flash de tiro (se main.js passar muzzles)
    const mz = muzzles || [];
    while (muzzleMeshes.length < Math.max(6, mz.length)) {
      const mat = M(new THREE.MeshBasicMaterial({
        map: glowTex, color: '#ffd23f', transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      const geo = G(new THREE.PlaneGeometry(12, 12));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      muzzleMeshes.push(mesh);
    }
    muzzleMeshes.forEach((mesh, i) => {
      const m = mz[i];
      if (!m) { mesh.visible = false; return; }
      mesh.visible = true;
      mesh.position.set(m.x, -m.y, 3);
      mesh.scale.setScalar(m.dir > 0 ? 1.15 : 0.95);
    });

    // câmera segue camX + shake determinístico (drama Metal Slug)
    const cx = camX + VIEW_HALF;
    const shx = shake > 0 ? Math.sin(t * 0.9) * shake * 0.5 : 0;
    const shy = shake > 0 ? Math.cos(t * 1.1) * shake * 0.3 : 0;
    camera.position.x = cx + shx;
    camera.position.y = CAM_Y + shy;
    camera.lookAt(cx, CAM_Y, 0);

    // sol acompanha a câmera -> sombras estáveis
    sun.position.set(cx + 200, 420, 320);
    sun.target.position.set(cx, -350, 0);
  }

  // Atualiza a cena quando a simulação muda um tile (moeda coletada, ? -> X).
  function setTile(tx, ty, ch) {
    const k = key(tx, ty);
    if (ch === '.' || ch === ' ') {
      const coin = coins.get(k);
      if (coin) { scene.remove(coin); coins.delete(k); }
      return;
    }
    const rec = solidIdx.get(k);
    if (!rec) return;
    const col = new THREE.Color(ch === 'X' ? USED : SAND_TOP);
    rec.mesh.setColorAt(rec.index, col);
    rec.mesh.instanceColor.needsUpdate = true;
  }

  function render() {
    renderer.render(scene, camera);
  }

  // métricas p/ verificação de densidade visual
  function stats() {
    let meshes = 0;
    let instanced = 0;
    scene.traverse((o) => {
      if (o.isInstancedMesh) instanced += o.count;
      else if (o.isMesh) meshes += 1;
    });
    return { meshes, instanced, actors: actors.length };
  }

  function dispose() {
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    for (const g2 of geos) g2.dispose();
    for (const m of mats) m.dispose();
    for (const t of texs) t.dispose();
    renderer.dispose();
    scene.clear();
    solidIdx.clear();
    coins.clear();
    enemyMeshes.clear();
    itemMeshes.clear();
    bulletMeshes.clear();
    explosionMeshes.length = 0;
    muzzleMeshes.length = 0;
    clouds.length = 0;
    gulls.length = 0;
    actors.length = 0;
    dustPool.length = 0;
    dustCursor = 0;
    goalFlag = null;
    prevOnGround = true;
    landSquash = 0;
    playerGroup.clear();
    solidMesh = null;
    flagGroup = null;
    grid = null;
  }

  return {
    canvas: renderer.domElement,
    build,
    sync,
    setTile,
    render,
    stats,
    dispose,
  };
}