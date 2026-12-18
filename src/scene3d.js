// Fase 1 em 3D: renderizador Three.js que consome o estado da simulação 2D.
// Contrato: createScene3D() -> null (sem WebGL) ou { build, sync, setTile, render, dispose, canvas }.
// Unidades: 1 px do jogo = 1 unidade de mundo; y do jogo (cresce p/ baixo) = -y do mundo.
// A simulação (engine/player/enemies) NÃO é tocada aqui: só leitura do estado.
import * as THREE from 'three';
import { TILE, VIEW_W, VIEW_H, seeded } from './engine.js';

const SKY = '#8fd4f2';
const SEA = '#3a86c8';
const SAND = '#d4b978';
const SAND_TOP = '#e8d4a0';
const BRICK = '#c0653a';
const USED = '#a8884a';
const WOOD = '#8a5a30';
const SPIKE = '#d04030';
const GOLD = '#ffd23f';

const VIEW_HALF = VIEW_W / 2; // centro do viewport 2D
const CAM_D = VIEW_H * 1.328; // distância que enquadra VIEW_W (mesmo overscan do 480x272)
let camCY = -136; // centro vertical do mundo; build() ajusta pela altura da grade
const key = (tx, ty) => ty * 4096 + tx;

export function createScene3D() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    return null; // WebGL indisponível: main.js cai no caminho 2D
  }
  renderer.setSize(960, Math.round((960 * VIEW_H) / VIEW_W));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog('#c8ecfa', 520, 1150);

  const camera = new THREE.PerspectiveCamera(45, VIEW_W / VIEW_H, 10, 1500);
  camera.position.set(VIEW_HALF, camCY + 4, CAM_D);
  camera.lookAt(VIEW_HALF, camCY, 0);

  scene.add(new THREE.AmbientLight('#cfe8ff', 0.85));
  const sun = new THREE.DirectionalLight('#fff2d0', 1.1);
  sun.position.set(0.4, 1, 0.6);
  scene.add(sun);

  // ---------- recursos compartilhados (descartados no dispose) ----------
  const geos = new Set();
  const mats = new Set();
  const G = (g) => (geos.add(g), g);
  const M = (m) => (mats.add(m), m);

  const boxGeo = G(new THREE.BoxGeometry(TILE, TILE, TILE));
  const thinGeo = G(new THREE.BoxGeometry(TILE, 3, TILE));
  const spikeGeo = G(new THREE.ConeGeometry(5, 12, 4));
  const coinGeo = G(new THREE.CylinderGeometry(5, 5, 2, 14));
  coinGeo.rotateX(Math.PI / 2); // disco de frente p/ câmera

  const solidMat = M(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  const thinMat = M(new THREE.MeshLambertMaterial({ color: WOOD }));
  const spikeMat = M(new THREE.MeshLambertMaterial({ color: SPIKE }));
  const coinMat = M(new THREE.MeshLambertMaterial({ color: GOLD }));

  // ---------- estado da cena ----------
  let grid = null;
  let solidMesh = null;
  const solidIdx = new Map(); // key -> índice na InstancedMesh
  const coins = new Map();    // key -> mesh
  let flagGroup = null;

  // pools/registros de entidades (chave = objeto do jogo; só leitura)
  const playerGroup = new THREE.Group();
  const enemyMeshes = new Map();
  const itemMeshes = new Map();
  const bulletMeshes = new Map();
  const explosionMeshes = [];
  const bulletGeo = G(new THREE.SphereGeometry(2.5, 8, 6));
  const bulletMat = M(new THREE.MeshBasicMaterial({ color: GOLD }));
  const explGeo = G(new THREE.SphereGeometry(1, 10, 8));

  // ---------- construção ----------
  function buildBackdrop(pxWidth, horizon) {
    // Horizonte colado ao topo do chão: mar abaixo, céu (scene.background) acima.
    const seaGeo = G(new THREE.PlaneGeometry(8000, 500));
    const sea = new THREE.Mesh(seaGeo, M(new THREE.MeshLambertMaterial({ color: SEA })));
    sea.position.set(pxWidth / 2, horizon - 250, -130);
    scene.add(sea);

    const sunGeo = G(new THREE.CircleGeometry(22, 24));
    const sunMesh = new THREE.Mesh(sunGeo, M(new THREE.MeshBasicMaterial({ color: '#fff6c8' })));
    sunMesh.position.set(220, -36, -120);
    scene.add(sunMesh);

    const rnd = seeded(1234);
    const hillGeo = G(new THREE.BoxGeometry(1, 1, 10)); // escalado por instance
    const hillMat = M(new THREE.MeshLambertMaterial({ color: '#4a8a4a' }));
    const hills = new THREE.InstancedMesh(hillGeo, hillMat, 6);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 6; i++) {
      const w = 90 + rnd() * 130;
      const h = 40 + rnd() * 55;
      m.makeScale(w, h, 1);
      m.setPosition(rnd() * pxWidth, horizon + h / 2, -100); // base no horizonte
      hills.setMatrixAt(i, m);
    }
    scene.add(hills);
  }

  function build(g) {
    grid = g;
    const m4 = new THREE.Matrix4();
    const col = new THREE.Color();

    const solids = [];
    const thins = [];
    const spikes = [];
    for (let ty = 0; ty < g.h; ty++) {
      for (let tx = 0; tx < g.w; tx++) {
        const ch = g.at(tx, ty);
        if (ch === '#') solids.push({ tx, ty, color: SAND });
        else if (ch === 'B') solids.push({ tx, ty, color: BRICK });
        else if (ch === '?') solids.push({ tx, ty, color: GOLD });
        else if (ch === 'X') solids.push({ tx, ty, color: USED });
        else if (ch === '-') thins.push({ tx, ty });
        else if (ch === '^') spikes.push({ tx, ty });
        else if (ch === 'C') {
          const coin = new THREE.Mesh(coinGeo, coinMat);
          coin.position.set(tx * TILE + 8, -(ty * TILE + 8), 0);
          scene.add(coin);
          coins.set(key(tx, ty), coin);
        } else if (ch === 'G') {
          flagGroup = new THREE.Group();
          const poleGeo = G(new THREE.CylinderGeometry(1.4, 1.4, 40, 8));
          const pole = new THREE.Mesh(poleGeo, M(new THREE.MeshLambertMaterial({ color: '#cccccc' })));
          pole.position.set(tx * TILE + 8, -(ty + 1) * TILE + 20, 0);
          const flagGeo = G(new THREE.PlaneGeometry(14, 9));
          const flag = new THREE.Mesh(flagGeo, M(new THREE.MeshBasicMaterial({ color: '#1d9e57', side: THREE.DoubleSide })));
          flag.position.set(tx * TILE + 16, -(ty + 1) * TILE + 34, 0);
          flagGroup.add(pole, flag);
          scene.add(flagGroup);
        }
      }
    }

    // tiles topo-clareados: '#' ganha cor de areia do topo via duas instâncias?
    // Simplicidade: uma cor por tile, com leve variação determinística.
    solidMesh = new THREE.InstancedMesh(boxGeo, solidMat, solids.length);
    const rnd = seeded(77);
    solids.forEach((s, i) => {
      m4.setPosition(s.tx * TILE + 8, -(s.ty * TILE + 8), 0);
      solidMesh.setMatrixAt(i, m4);
      col.set(s.color);
      const j = 0.94 + rnd() * 0.12;
      col.multiplyScalar(j);
      solidMesh.setColorAt(i, col);
      solidIdx.set(key(s.tx, s.ty), i);
    });
    solidMesh.instanceColor.needsUpdate = true;
    scene.add(solidMesh);

    const thinMesh = new THREE.InstancedMesh(thinGeo, thinMat, Math.max(1, thins.length));
    thins.forEach((s, i) => {
      m4.setPosition(s.tx * TILE + 8, -(s.ty * TILE + 1.5), 0);
      thinMesh.setMatrixAt(i, m4);
    });
    thinMesh.count = thins.length;
    scene.add(thinMesh);

    const spikeMesh = new THREE.InstancedMesh(spikeGeo, spikeMat, Math.max(1, spikes.length));
    spikes.forEach((s, i) => {
      m4.setPosition(s.tx * TILE + 8, -(s.ty * TILE + 6), 0);
      spikeMesh.setMatrixAt(i, m4);
    });
    spikeMesh.count = spikes.length;
    scene.add(spikeMesh);

    buildPlayer();
    buildBackdrop(g.pxWidth, -(g.h - 2) * TILE + 90);
    camCY = -(g.h * TILE) / 2;
  }

  function buildPlayer() {
    const parts = [
      [10, 9, 7, '#3a5aa0', 4.5],   // calça
      [10, 5, 7, '#d03a3a', 11.5],  // camisa
      [7, 6, 6, '#f0b98b', 17],     // cabeça
      [8, 2.5, 7, '#d03a3a', 20.5], // boné
    ];
    for (const [w, h, d, color, y] of parts) {
      const geo = G(new THREE.BoxGeometry(w, h, d));
      const mesh = new THREE.Mesh(geo, M(new THREE.MeshLambertMaterial({ color })));
      mesh.position.y = y;
      playerGroup.add(mesh);
    }
    scene.add(playerGroup);
  }

  function enemyMesh(e) {
    let g2 = enemyMeshes.get(e);
    if (g2) return g2;
    if (e.type === 'bola') {
      const geo = G(new THREE.SphereGeometry(7, 12, 10));
      g2 = new THREE.Mesh(geo, M(new THREE.MeshLambertMaterial({ color: '#8a5a30' })));
    } else {
      g2 = new THREE.Group();
      const body = new THREE.Mesh(
        G(new THREE.BoxGeometry(12, 10, 10)),
        M(new THREE.MeshLambertMaterial({ color: '#30303e' })));
      body.position.y = -3;
      const head = new THREE.Mesh(
        G(new THREE.SphereGeometry(4, 10, 8)),
        M(new THREE.MeshLambertMaterial({ color: '#c86a3a' })));
      head.position.y = 6;
      g2.add(body, head);
    }
    scene.add(g2);
    enemyMeshes.set(e, g2);
    return g2;
  }

  function itemMesh(it) {
    let mesh = itemMeshes.get(it);
    if (mesh) return mesh;
    const color = it.kind === 'celular' ? '#181828' : '#9fdc60';
    mesh = new THREE.Mesh(
      G(new THREE.BoxGeometry(9, 12, 7)),
      M(new THREE.MeshLambertMaterial({ color })));
    scene.add(mesh);
    itemMeshes.set(it, mesh);
    return mesh;
  }

  // ---------- sync por frame (só leitura do estado) ----------
  function sync(view) {
    const { player, enemies, items, bullets, explosions, camX, t } = view;

    // jogador
    playerGroup.position.set(player.x + player.w / 2, -(player.y + player.h), 0);
    playerGroup.scale.set(1, player.h / 20, 1);
    playerGroup.rotation.y = player.dir > 0 ? 0.3 : Math.PI - 0.3;
    playerGroup.rotation.z = player.dead
      ? Math.min(1.3, player.deadTimer * 0.06)
      : (player.onGround && Math.abs(player.vx) > 0.5 ? Math.sin(player.frame * 0.4) * 0.05 : 0);

    // inimigos
    const eSet = new Set(enemies);
    for (const [e, mesh] of enemyMeshes) {
      if (!eSet.has(e)) { scene.remove(mesh); enemyMeshes.delete(e); continue; }
    }
    for (const e of enemies) {
      const mesh = enemyMesh(e);
      mesh.position.set(e.x + e.w / 2, -(e.y + e.h / 2), 0);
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

    // explosões: pool fixo de 10
    while (explosionMeshes.length < 10) {
      const mesh = new THREE.Mesh(explGeo, M(new THREE.MeshBasicMaterial({
        color: '#ff9a3d', transparent: true,
      })));
      mesh.visible = false;
      scene.add(mesh);
      explosionMeshes.push(mesh);
    }
    explosionMeshes.forEach((mesh, i) => {
      const ex = explosions[i];
      if (!ex) { mesh.visible = false; return; }
      mesh.visible = true;
      const k = (24 - ex.life) / 24;
      mesh.scale.setScalar(2 + k * 14);
      mesh.material.opacity = 1 - k;
      mesh.position.set(ex.x, -ex.y, 4);
    });

    // moedas giram
    for (const [k, coin] of coins) {
      coin.rotation.y = t * 3 + (k % 97) * 0.7;
    }

    // câmera segue camX (camX = borda esquerda do viewport 2D, sem shake aqui)
    camera.position.x = camX + VIEW_HALF;
    camera.lookAt(camX + VIEW_HALF, camCY, 0);
  }

  // Atualiza a cena quando a simulação muda um tile (moeda coletada, ? -> X).
  function setTile(tx, ty, ch) {
    const k = key(tx, ty);
    if (ch === '.' || ch === ' ') {
      const coin = coins.get(k);
      if (coin) { scene.remove(coin); coins.delete(k); }
      return;
    }
    const idx = solidIdx.get(k);
    if (idx === undefined || !solidMesh) return;
    const col = new THREE.Color(ch === 'X' ? USED : SAND_TOP);
    solidMesh.setColorAt(idx, col);
    solidMesh.instanceColor.needsUpdate = true;
  }

  function render() {
    renderer.render(scene, camera);
  }

  function dispose() {
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    for (const g2 of geos) g2.dispose();
    for (const m of mats) m.dispose();
    renderer.dispose();
    scene.clear();
    solidIdx.clear();
    coins.clear();
    enemyMeshes.clear();
    itemMeshes.clear();
    bulletMeshes.clear();
    explosionMeshes.length = 0;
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
    dispose,
  };
}