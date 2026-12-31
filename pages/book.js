/* =============== LANGUAGE TOGGLE =============== */
let currentLang = "en";

function toggleLanguage() {
  currentLang = currentLang === "en" ? "fr" : "en";

  const btn = document.getElementById("langBtn");
  if (btn) btn.innerText = currentLang === "en" ? "FR" : "EN";

  document.documentElement.lang = currentLang;

  document.querySelectorAll("[data-en]").forEach(el => {
    if (el.tagName === "IMG") {
      el.src = el.getAttribute(`data-${currentLang}`);
    } else {
      el.innerText = el.getAttribute(`data-${currentLang}`);
    }
  });
}

const book = document.getElementById('book');
let sheets = [];
const hint = document.getElementById('hint');
let current = 0;       // how many sheets are turned. 0 = closed
let drag = null;       // the page you are holding right now
let busy = false;      // true while a tab jump is flipping pages

// z-index decides which paper is on top. It depends on which side the paper is on.
const rightZ = i => sheets.length - i;
const leftZ  = i => i + 1;

// Turn ONE sheet. turned = true puts it on the left.
function turnSheet(i, turned) {
  const sheet = sheets[i];
  flippingUntil = performance.now() + 850;
  clearTimeout(sheet.half);
  clearTimeout(sheet.done);
  sheet.style.transition = '';
  sheet.style.transform = '';
  sheet.classList.toggle('turned', turned);
  const z = turned ? leftZ(i) : rightZ(i);
  sheet.style.zIndex = 100 + (turned ? rightZ(i) : leftZ(i));
  sheet.half = setTimeout(() => sheet.style.zIndex = 100 + z, 400);
  sheet.done = setTimeout(() => sheet.style.zIndex = z, 800);
}

// Turn until "count" sheets are on the left, one after another
function show(count) {
  count = Math.max(0, Math.min(count, sheets.length));
  const list = [];
  for (let i = Math.min(current, count); i < Math.max(current, count); i++) list.push(i);
  const forward = count > current;
  if (!forward) list.reverse();
  current = count;
  book.style.transform = '';
  book.classList.toggle('closed', current === 0);

  const gap = Math.min(60, 1000 / list.length);
  busy = list.length > 1;
  list.forEach((i, n) => setTimeout(() => turnSheet(i, forward), n * gap));
  if (busy) setTimeout(() => busy = false, list.length * gap);
}

/* =============== PERFORMANCE: only animate what you can see =============== */
let flippingUntil = 0;

function onScreen(el) {
  if (drag || performance.now() < flippingUntil) return false; // pause while a page turns
  const page = el.closest('.page');
  const i = sheets.indexOf(page.closest('.sheet'));
  if (i < 0) return false;
  return page.classList.contains('back') ? i === current - 1 : i === current;
}

/* ---------- Drag a page ---------- */
book.addEventListener('pointerdown', e => {
  if (busy || e.target.closest('button, a, input, iframe, .tab4-card, .tab3-polaroid, #breakScene, [data-no-page-turn]')) return;
  let forward = e.clientX > innerWidth / 2;
  if (current === 0) forward = true;
  if (current === sheets.length) forward = false;
  const i = forward ? current : current - 1;

  drag = { i, forward, t: forward ? 0 : 1, x0: e.clientX, last: e.clientX, dx: 0, moved: 0 };
  drag.t0 = drag.t;
  clearTimeout(sheets[i].half);
  clearTimeout(sheets[i].done);
  sheets[i].style.zIndex = 100 + (forward ? rightZ(i) : leftZ(i));
  book.setPointerCapture(e.pointerId);
  hint.textContent = '';
});

book.addEventListener('pointermove', e => {
  if (!drag) return;
  const t = Math.max(0, Math.min(1, drag.t0 + (drag.x0 - e.clientX) / (1.7 * book.offsetWidth)));
  drag.t = t;
  drag.dx = e.clientX - drag.last;
  drag.last = e.clientX;
  drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x0));

  const sheet = sheets[drag.i];
  sheet.style.transition = 'none';
  sheet.style.transform = `rotateY(${-180 * t}deg)`;
  sheet.style.zIndex = 100 + (t < .5 ? rightZ(drag.i) : leftZ(drag.i));
  if (drag.i === 0 && window.innerWidth > 768) {
    book.style.transition = 'none';
    book.style.transform = `translateX(${-50 * (1 - t)}%)`;
  }
});

function release() {
  if (!drag) return;
  const { i, forward, t, dx, moved } = drag;
  let turned;
  if (moved < 8) turned = forward;
  else if (Math.abs(dx) > 8) turned = dx < 0;
  else turned = t > .5;
  drag = null;

  book.style.transition = '';
  book.style.transform = '';
  turnSheet(i, turned);
  current = turned ? i + 1 : i;
  book.classList.toggle('closed', current === 0);
}
book.addEventListener('pointerup', release);
book.addEventListener('pointercancel', release);

function initBook() {
  sheets = [...document.querySelectorAll('.sheet')];
  document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
    if (busy) return;
    hint.textContent = '';
    show(sheets.indexOf(tab.closest('.sheet')) + 1);
  }));
  sheets.forEach((sheet, i) => sheet.style.zIndex = rightZ(i));
}

// Draw the cover (coverArt comes from your cover.js), again once the font has loaded
const draw = () => coverArt(document.getElementById('coverCanvas').getContext('2d'));
window.refreshBookCover = draw;
draw();
document.fonts.load('700 100px "Berkshire Swash"').then(draw);

/* =====================================
   TAB 3 — POPUPS AND LANGUAGE
===================================== */
function initTab3Popups() {
  document.querySelectorAll(".tab3-modal").forEach(modal => {
    if (modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
  });
  setTab3Language(document.documentElement.lang || "en");
}

document.addEventListener("click", function(event) {
  const popupButton = event.target.closest("[data-popup]");
  if (popupButton) {
    const popup = document.getElementById(popupButton.dataset.popup);
    if (popup) {
      popup.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }
    return;
  }

  const closeButton = event.target.closest(".tab3-close");
  if (closeButton) {
    const popup = closeButton.closest(".tab3-modal");
    if (popup) closeTab3Popup(popup);
    return;
  }

  if (event.target.classList.contains("tab3-modal")) {
    closeTab3Popup(event.target);
  }
});

function closeTab3Popup(popup) {
  popup.classList.remove("is-open");
  if (!document.querySelector(".tab3-modal.is-open")) {
    document.body.style.overflow = "";
  }
}

document.addEventListener("keydown", function(event) {
  if (event.key === "Escape") {
    document.querySelectorAll(".tab3-modal.is-open").forEach(popup => {
      closeTab3Popup(popup);
    });
  }
});

function setTab3Language(language) {
  const title = document.getElementById("tab3TitleImage");
  if (!title) return;
  const lang = language.toLowerCase().startsWith("fr") ? "fr" : "en";
  title.src = title.dataset[lang];
}
window.setTab3Language = setTab3Language;

const tab3Observer = new MutationObserver(() => {
  if (document.querySelector(".tab3-divider")) {
    initTab3Popups();
    tab3Observer.disconnect();
  }
});
tab3Observer.observe(document.documentElement, { childList: true, subtree: true });

const tab3LanguageObserver = new MutationObserver(() => {
  const title = document.getElementById("tab3TitleImage");
  if (title) setTab3Language(document.documentElement.lang || "en");
});
tab3LanguageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

/* =============== TAB 6: Aqua (3D Robot Viewer) =============== */
function initTab6() {
  const box = document.getElementById('robot-viewer-box');
  if (!box || typeof THREE === 'undefined') return;

  const MODEL_FOLDER = '../Models/';
  const MTL_FILE = 'Untitled.mtl';
  const OBJ_FILE = 'robot.obj';

  const mvRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  mvRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  mvRenderer.outputEncoding = THREE.sRGBEncoding;
  box.appendChild(mvRenderer.domElement);

  const mvScene = new THREE.Scene();
  const mvCamera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
  mvCamera.position.set(0, 1.1, 2.7);
  mvCamera.lookAt(0, 0, 0);

  mvScene.add(new THREE.AmbientLight(0xffffff, 0.95));
  mvScene.add(new THREE.HemisphereLight(0xfff9e6, 0x4a3560, 1.1));

  const dir1 = new THREE.DirectionalLight(0xfff9e6, 1.2);
  dir1.position.set(3, 5, 4);
  mvScene.add(dir1);

  const dir2 = new THREE.DirectionalLight(0xdcd0ea, 0.7);
  dir2.position.set(-4, 2, -3);
  mvScene.add(dir2);

  const pivot = new THREE.Group();
  mvScene.add(pivot);

  const mtlLoader = new THREE.MTLLoader();
  mtlLoader.setPath(MODEL_FOLDER);
  mtlLoader.load(MTL_FILE, materials => {
    materials.preload();

    const objLoader = new THREE.OBJLoader();
    objLoader.setMaterials(materials);
    objLoader.setPath(MODEL_FOLDER);
    objLoader.load(OBJ_FILE, obj => {
      const bbox = new THREE.Box3().setFromObject(obj);
      const center = bbox.getCenter(new THREE.Vector3());
      const size = bbox.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 1.45 / maxDim;

      obj.scale.setScalar(scale);
      obj.position.sub(center.multiplyScalar(scale));
      pivot.add(obj);
      mvRenderer.render(mvScene, mvCamera);
    }, undefined, err => console.error('OBJ load error:', err));
  }, undefined, err => console.error('MTL load error:', err));

  function resizeViewer() {
    const w = box.clientWidth || 300;
    const h = box.clientHeight || 400;
    mvRenderer.setSize(w, h, false);
    mvCamera.aspect = w / h;
    mvCamera.updateProjectionMatrix();
    mvRenderer.render(mvScene, mvCamera);
  }
  resizeViewer();
  window.addEventListener('resize', resizeViewer);
  if (window.ResizeObserver) new ResizeObserver(resizeViewer).observe(box);

  let isDragging = false;
  let prevX = 0, prevY = 0;
  box.addEventListener('pointerdown', e => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    box.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  box.addEventListener('pointermove', e => {
    if (!isDragging) return;
    pivot.rotation.y += (e.clientX - prevX) * 0.012;
    pivot.rotation.x = Math.max(-0.6, Math.min(0.8, pivot.rotation.x + (e.clientY - prevY) * 0.01));
    prevX = e.clientX;
    prevY = e.clientY;
    e.stopPropagation();
  });
  ['pointerup', 'pointercancel'].forEach(ev =>
    box.addEventListener(ev, () => { isDragging = false; })
  );

  let lastFrame = performance.now();
  function animateViewer(now) {
    requestAnimationFrame(animateViewer);
    const dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!onScreen(box)) return;
    if (!isDragging) pivot.rotation.y += THREE.MathUtils.degToRad(18) * dt;
    mvRenderer.render(mvScene, mvCamera);
  }
  requestAnimationFrame(animateViewer);
}

/* =============== TAB 6: BREAK THE OBJECT =============== */
function initBreakAnimation() {
  const sceneBox = document.getElementById("breakScene");
  const canvasBox = document.getElementById("breakCanvas");
  if (!sceneBox || !canvasBox || typeof THREE === "undefined") return;

  sceneBox.addEventListener("pointerdown", e => e.stopPropagation());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 7);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  canvasBox.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const mainLight = new THREE.DirectionalLight(0xffffff, 2);
  mainLight.position.set(3, 4, 6);
  scene.add(mainLight);

  const sideLight = new THREE.DirectionalLight(0xc9a5ff, 1.2);
  sideLight.position.set(-4, -2, 3);
  scene.add(sideLight);

  const objectChoices = [
    { geometry: new THREE.IcosahedronGeometry(0.95, 1), color: 0xc18bff },
    { geometry: new THREE.DodecahedronGeometry(0.9, 0), color: 0xf0b45d },
    { geometry: new THREE.OctahedronGeometry(1.05, 0), color: 0x73c8d8 },
    { geometry: new THREE.BoxGeometry(1.35, 1.35, 1.35), color: 0xd98bbd }
  ];
  const chosen = objectChoices[Math.floor(Math.random() * objectChoices.length)];
  const mainMaterial = new THREE.MeshStandardMaterial({
    color: chosen.color,
    roughness: 0.3,
    metalness: 0.25,
    flatShading: true
  });
  const mainObject = new THREE.Mesh(chosen.geometry, mainMaterial);
  scene.add(mainObject);

  let hits = 0;
  let broken = false;
  let shakeTime = 0;
  let shakePower = 0;

  const fragmentMaterials = [0xe7a5ff, 0x79d6e8, 0xffc66e, 0x9b8bff, 0xff8eaa, 0x8ed6a5];
  const fragmentGeometries = [
    new THREE.TetrahedronGeometry(0.42, 0),
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.DodecahedronGeometry(0.36, 0),
    new THREE.IcosahedronGeometry(0.4, 0),
    new THREE.ConeGeometry(0.32, 0.65, 5),
    new THREE.TorusKnotGeometry(0.22, 0.09, 48, 6, 2, 3)
  ];

  const fragmentPositions = [
    new THREE.Vector3(-1.05, 0.95, 0),
    new THREE.Vector3(0, 1.15, -0.2),
    new THREE.Vector3(1.05, 0.85, 0.2),
    new THREE.Vector3(-1.05, -0.9, 0.2),
    new THREE.Vector3(0.1, -1.15, -0.2),
    new THREE.Vector3(1.05, -0.9, 0)
  ];
  const fragments = [];

  function breakObject() {
    if (broken) return;
    broken = true;
    mainObject.visible = false;

    fragmentGeometries.forEach((geometry, i) => {
      const material = new THREE.MeshStandardMaterial({
        color: fragmentMaterials[i],
        roughness: 0.28,
        metalness: 0.3,
        flatShading: true
      });
      const piece = new THREE.Mesh(geometry, material);
      piece.position.set(0, 0, 0);
      piece.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      scene.add(piece);

      fragments.push({
        mesh: piece,
        destination: fragmentPositions[i].clone(),
        start: performance.now(),
        speedX: 0.35 + Math.random() * 0.6,
        speedY: 0.35 + Math.random() * 0.6,
        speedZ: 0.25 + Math.random() * 0.5
      });
    });
  }

  renderer.domElement.addEventListener("pointerdown", e => {
    e.preventDefault();
    e.stopPropagation();
    if (broken) return;

    hits++;
    if (hits === 1) {
      shakePower = 0.09;
      shakeTime = 0.35;
    } else if (hits === 2) {
      shakePower = 0.2;
      shakeTime = 0.55;
    } else if (hits === 3) {
      breakObject();
    }
  });

  function resizeBreakScene() {
    const width = canvasBox.clientWidth || 400;
    const height = canvasBox.clientHeight || 500;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  resizeBreakScene();
  window.addEventListener("resize", resizeBreakScene);
  if (window.ResizeObserver) new ResizeObserver(resizeBreakScene).observe(canvasBox);

  let previousTime = performance.now();
  function animateBreakScene(now) {
    requestAnimationFrame(animateBreakScene);
    const delta = Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;
    if (!onScreen(canvasBox)) return;

    if (!broken) {
      mainObject.rotation.x += delta * 0.35;
      mainObject.rotation.y += delta * 0.55;

      if (shakeTime > 0) {
        shakeTime -= delta;
        mainObject.position.x = (Math.random() - 0.5) * shakePower;
        mainObject.position.y = (Math.random() - 0.5) * shakePower;
        if (shakeTime <= 0) mainObject.position.set(0, 0, 0);
      }
    }

    fragments.forEach(fragment => {
      const elapsed = (now - fragment.start) / 1000;
      const progress = Math.min(elapsed / 1.1, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      fragment.mesh.position.lerpVectors(new THREE.Vector3(0, 0, 0), fragment.destination, eased);
      fragment.mesh.rotation.x += delta * fragment.speedX;
      fragment.mesh.rotation.y += delta * fragment.speedY;
      fragment.mesh.rotation.z += delta * fragment.speedZ;
    });

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animateBreakScene);
}

/* =============== TAB 1: CREDITS =============== */
function initTab1() {
  const sponsorsC = document.getElementById('tab1SponsorsCanvas');
  const artistsC  = document.getElementById('tab1ArtistsCanvas');
  const aiC       = document.getElementById('tab1AiCanvas');
  if (!sponsorsC || !artistsC || !aiC) return;

  const W = 1000, H = 1500;
  const DARK = '#493426', GOLD = '#a88a50';

  const baseC = document.createElement('canvas');
  baseC.width = W;
  baseC.height = H;

  let logos = [];
  const titles = ['Our Sponsors', 'Our Artists', 'AI Credits'];
  const artists = ["Elorah Dieudonné", "Bahia Facchini", "Laura Wang", "Mia-Rita Bassil"];
  const aiCredits = ["ChatGPT", "Gemini"];
  const aiLogos = [null, null];

  function loadAiLogo(index, src, crop) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      const [x, y, w, h] = crop;
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.drawImage(im, x, y, w, h, 0, 0, w, h);
      const pixels = g.getImageData(0, 0, w, h);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const d = pixels.data;
        const low = Math.min(d[i], d[i + 1], d[i + 2]);
        d[i + 3] = Math.round(255 * Math.max(0, Math.min(1, (230 - low) / 150)));
        d[i] = 73; d[i + 1] = 52; d[i + 2] = 38;
      }
      g.putImageData(pixels, 0, 0);
      aiLogos[index] = c;
      drawCredits();
    };
    im.src = src;
  }

  const sponsorLayout = [
    { crop: [0, 0, 990, 712], box: [275, 300, 450, 270], fayolle: true },
    { crop: [35, 713, 500, 105], box: [175, 580, 280, 100] },
    { crop: [610, 515, 345, 345], box: [605, 540, 160, 160] },
    { crop: [20, 865, 610, 115], box: [165, 720, 300, 80] },
    { crop: [700, 880, 280, 100], box: [585, 720, 220, 80] },
    { crop: [15, 1025, 645, 115], box: [165, 820, 310, 85] },
    { crop: [720, 990, 220, 225], box: [625, 810, 125, 125] },
    { crop: [65, 1165, 365, 205], box: [225, 940, 165, 100] },
    { crop: [525, 1225, 440, 110], box: [540, 950, 270, 85] },
    { crop: [25, 1370, 475, 50], box: [145, 1060, 330, 40] },
    { crop: [540, 1375, 410, 55], box: [540, 1060, 290, 40] },
    { crop: [25, 1440, 365, 55], box: [145, 1110, 250, 38] },
    { crop: [430, 1440, 180, 55], box: [425, 1110, 150, 38] },
    { crop: [660, 1440, 300, 55], box: [605, 1110, 225, 38] },
    { crop: [195, 1505, 615, 60], box: [285, 1160, 430, 38] }
  ];

  function createLogo(img, item) {
    const [x, y, w, h] = item.crop;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    const sx = img.naturalWidth / 990;
    const sy = img.naturalHeight / 1567;
    g.drawImage(img, x * sx, y * sy, w * sx, h * sy, 0, 0, w, h);

    if (item.fayolle) g.clearRect(600, 500, 390, 212);

    const pixels = g.getImageData(0, 0, w, h);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
      const opacity = Math.min(1, (255 - brightness) / 155);
      data[i] = 73; data[i + 1] = 52; data[i + 2] = 38;
      data[i + 3] *= opacity;
      if (brightness > 247) data[i + 3] = 0;
    }
    g.putImageData(pixels, 0, 0);
    return canvas;
  }

  function paintBase() {
    const g = baseC.getContext('2d');
    const q = g.createRadialGradient(500, 650, 100, 500, 750, 950);
    q.addColorStop(0, '#f6ebcf');
    q.addColorStop(1, '#dfcba4');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    let seed = 12345;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = i % 2 ? '#8e694012' : '#ffffff30';
      g.fillRect(rand() * W, rand() * H, 1.5, 1.5);
    }
  }

  function text(g, value, y, size, font = '"Henny Penny", cursive') {
    g.font = `${size}px ${font}`;
    g.fillStyle = DARK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(value, 500, y, 820);
  }

  function divider(g, y) {
    g.strokeStyle = GOLD;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(290, y); g.lineTo(480, y);
    g.moveTo(520, y); g.lineTo(710, y);
    g.stroke();
    g.save();
    g.translate(500, y);
    g.rotate(Math.PI / 4);
    g.fillStyle = GOLD;
    g.fillRect(-5, -5, 10, 10);
    g.restore();
  }

  function lantern(g, t) {
    g.save();
    g.translate(500, 1340);
    const glow = g.createRadialGradient(0, 0, 3, 0, 0, 62);
    glow.addColorStop(0, `rgba(244,184,65,${0.28 + 0.08 * Math.sin(t * 2)})`);
    glow.addColorStop(1, 'rgba(244,184,65,0)');
    g.fillStyle = glow;
    g.fillRect(-65, -65, 130, 130);
    const paper = g.createLinearGradient(-25, 0, 25, 0);
    paper.addColorStop(0, '#c79749');
    paper.addColorStop(0.5, '#ffe6a0');
    paper.addColorStop(1, '#c79749');
    g.fillStyle = paper;
    g.strokeStyle = '#947a53';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-24, -28); g.quadraticCurveTo(0, -35, 24, -28);
    g.lineTo(21, 27); g.quadraticCurveTo(0, 34, -21, 27);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#b78639';
    g.beginPath();
    g.arc(0, 0, 7, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 12; i++) {
      g.save();
      g.rotate(i * Math.PI / 6);
      g.beginPath();
      g.moveTo(-1.8, -10); g.lineTo(0, -16); g.lineTo(1.8, -10);
      g.fill();
      g.restore();
    }
    g.restore();
  }

  function drawPage(canvas, section, t) {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, W, H);
    g.drawImage(baseC, 0, 0);

    text(g, 'Credits', 205, 105);
    divider(g, 280);

    for (let i = 0; i < 16; i++) {
      const x = i % 2 ? 930 - (i % 3) * 13 : 70 + (i % 3) * 13;
      const y = 260 + (i * 173) % 930;
      g.globalAlpha = 0.12 + 0.38 * Math.pow((1 + Math.sin(t * 1.2 + i)) / 2, 3);
      g.fillStyle = GOLD;
      g.beginPath();
      g.moveTo(x, y - 6); g.lineTo(x + 2, y - 2); g.lineTo(x + 6, y);
      g.lineTo(x + 2, y + 2); g.lineTo(x, y + 6); g.lineTo(x - 2, y + 2);
      g.lineTo(x - 6, y); g.lineTo(x - 2, y - 2);
      g.closePath();
      g.fill();
    }

    g.globalAlpha = 1;
    text(g, titles[section], 325, 48);

    if (section === 0) {
      logos.forEach((logo, i) => {
        const [x, y, w, h] = sponsorLayout[i].box;
        const k = Math.min(w / logo.width, h / logo.height);
        g.drawImage(logo, x + (w - logo.width * k) / 2, y + 60 + (h - logo.height * k) / 2, logo.width * k, logo.height * k);
      });
      if (!logos.length) text(g, 'Loading sponsors…', 700, 32, 'Georgia');
    } else if (section === 1) {
      artists.forEach((name, i) => text(g, name, 790 + (i - (artists.length - 1) / 2) * 115, 55, 'Georgia'));
    } else {
      aiCredits.forEach((name, i) => {
        const y = 570 + i * 340, logo = aiLogos[i];
        if (logo) {
          const k = Math.min(190 / logo.width, 190 / logo.height);
          g.drawImage(logo, 500 - logo.width * k / 2, y - logo.height * k / 2, logo.width * k, logo.height * k);
        }
        text(g, name, y + 145, 48, 'Georgia');
      });
    }

    g.globalAlpha = 1;
    divider(g, 1280);
    lantern(g, t);
  }

  function drawCredits(t = performance.now() / 1000) {
    drawPage(sponsorsC, 0, t);
    drawPage(artistsC, 1, t);
    drawPage(aiC, 2, t);
  }

  paintBase();
  drawCredits();

  let lastCredits = 0;
  function animateCredits(now) {
    requestAnimationFrame(animateCredits);
    if (now - lastCredits < 50) return; // 20 frames a second is plenty for twinkles
    lastCredits = now;
    [sponsorsC, artistsC, aiC].forEach((canvas, section) => {
      if (onScreen(canvas)) drawPage(canvas, section, now / 1000);
    });
  }
  requestAnimationFrame(animateCredits);

  const spImg = new Image();
  spImg.onload = () => {
    logos = sponsorLayout.map(item => createLogo(spImg, item));
    drawCredits();
  };
  spImg.onerror = () => console.error('Failed to load sponsors_original.png');
  spImg.src = '../Images/sponsors_original.png';

  // Keep your existing two loadAiLogo(...) base64 calls here from your current book.js!
}

/* =============== TAB 4: BFF POPUP =============== */
const tab4Data = {
  monica: {
    img: "../Images/Monica.png",
    title: { en: "Monica", fr: "Monica" },
    text: {
      en: "Write your text about Monica here.",
      fr: "Écrivez votre texte sur Monica ici."
    }
  },
  jeslyn: {
    img: "../Images/Jeslyn.png",
    title: { en: "Jeslyn", fr: "Jeslyn" },
    text: {
      en: "Write your text about Jeslyn here.",
      fr: "Écrivez votre texte sur Jeslyn ici."
    }
  }
};

function openTab4Modal(person) {
  const data = tab4Data[person];
  if (!data) return;
  const lang = (document.documentElement.lang || "en").startsWith("fr") ? "fr" : "en";

  document.getElementById("tab4PopupImg").src = data.img;
  document.getElementById("tab4PopupImg").alt = data.title[lang];
  document.getElementById("tab4PopupTitle").innerText = data.title[lang];
  document.getElementById("tab4PopupText").innerText = data.text[lang];
  document.getElementById("tab4Modal").classList.add("is-open");
}

function closeTab4Modal() {
  document.getElementById("tab4Modal").classList.remove("is-open");
}

/* =============== TAB 2: ZOOMABLE QUEST MAP =============== */
const questSpots = {
  1: { x: 47.5, y: 90.5, scale: 2.3 }, // Bottom dot: Tic-Tac-Toe
  2: { x: 47.5, y: 48.5, scale: 2.3 }, // Middle dot: Pascal
  3: { x: 59.0, y: 28.5, scale: 2.3 }  // Top dot: Pac-Man
};

function focusQuestDot(id) {
  const stage = document.getElementById('questMapStage');
  const resetBtn = document.getElementById('questResetBtn');
  const spot = questSpots[id];
  if (!stage || !spot) return;

  // Highlight active card & dot
  document.querySelectorAll('.quest-card').forEach((card, i) => {
    card.classList.toggle('is-active', i + 1 === id);
  });
  document.querySelectorAll('.quest-red-dot').forEach((dot, i) => {
    dot.classList.toggle('is-focused', i + 1 === id);
  });

  // Zoom the map so the chosen red dot sits near the center
  stage.style.transformOrigin = `${spot.x}% ${spot.y}%`;
  stage.style.transform = `scale(${spot.scale})`;

  if (resetBtn) resetBtn.classList.add('is-visible');
}

function resetQuestMap() {
  const stage = document.getElementById('questMapStage');
  const resetBtn = document.getElementById('questResetBtn');
  if (!stage) return;

  stage.style.transform = 'scale(1)';
  document.querySelectorAll('.quest-card').forEach(c => c.classList.remove('is-active'));
  document.querySelectorAll('.quest-red-dot').forEach(d => d.classList.remove('is-focused'));
  if (resetBtn) resetBtn.classList.remove('is-visible');
}