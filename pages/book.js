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
  clearTimeout(sheet.half);
  clearTimeout(sheet.done);
  sheet.style.transition = '';
  sheet.style.transform = '';
  sheet.classList.toggle('turned', turned);
  const z = turned ? leftZ(i) : rightZ(i);
  sheet.style.zIndex = 100 + (turned ? rightZ(i) : leftZ(i));   // lifted, still on the old side
  sheet.half = setTimeout(() => sheet.style.zIndex = 100 + z, 400);  // crossed the middle
  sheet.done = setTimeout(() => sheet.style.zIndex = z, 800);       // landed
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

  const gap = Math.min(60, 1000 / list.length);      // time between two pages (milliseconds)
  busy = list.length > 1;
  list.forEach((i, n) => setTimeout(() => turnSheet(i, forward), n * gap));
  if (busy) setTimeout(() => busy = false, list.length * gap);
}

/* ---------- Drag a page ---------- */
book.addEventListener('pointerdown', e => {
  if (busy || e.target.closest('button, a, input')) return;   // tabs and pins are not for dragging
  let forward = e.clientX > innerWidth / 2;                  // right half or left half?
  if (current === 0) forward = true;
  if (current === sheets.length) forward = false;
  const i = forward ? current : current - 1;

  drag = { i, forward, t: forward ? 0 : 1, x0: e.clientX, last: e.clientX, dx: 0, moved: 0 };
  drag.t0 = drag.t;                                          // t: 0 = right side, 1 = left side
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
  sheet.style.transition = 'none';                           // follow the finger exactly
  sheet.style.transform = `rotateY(${-180 * t}deg)`;
  sheet.style.zIndex = 100 + (t < .5 ? rightZ(drag.i) : leftZ(drag.i));
  if (drag.i === 0 && window.innerWidth > 768) {             // the cover only slides on laptop
    book.style.transition = 'none';
    book.style.transform = `translateX(${-50 * (1 - t)}%)`;
  }
});

function release() {
  if (!drag) return;
  const { i, forward, t, dx, moved } = drag;
  let turned;
  if (moved < 8) turned = forward;               // a simple tap
  else if (Math.abs(dx) > 8) turned = dx < 0;    // a quick flick
  else turned = t > .5;                          // wherever it is closest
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

/* =============== TAB 3: TIMELINE =============== */
let language = "en"; // Change to "fr" for French

function openProject(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add("active");
}

function closeProject(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove("active");
}

function initTab3() {
  const canvas = document.getElementById('tab3Canvas');
  if (!canvas) return;
  const g = canvas.getContext('2d');

  let bgImg = null;
  let titleImg = null;
  let kioskImg = null;
  let sitewebImg = null;
  let videoImg = null;

  function loadImg(src, cb) {
    const img = new Image();
    img.onload = () => cb(img);
    img.onerror = () => console.error('Failed to load image:', src);
    img.src = src;
  }

  loadImg('../Images/journal.png', img => { bgImg = img; draw(); });
  loadImg(language === "fr" ? '../Images/titre.png' : '../Images/hobbies.png', img => { titleImg = img; draw(); });
  loadImg('../Images/kiosk.T.png', img => { kioskImg = img; draw(); });
  loadImg('../Images/siteweb.T.png', img => { sitewebImg = img; draw(); });
  loadImg('../Images/video.T.png', img => { videoImg = img; draw(); });

  function draw() {
    g.clearRect(0, 0, canvas.width, canvas.height);

    // Base parchment fill
    g.fillStyle = '#EADBB9';
    g.fillRect(0, 0, canvas.width, canvas.height);

    if (bgImg) {
      g.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
    }

    if (titleImg) {
      g.drawImage(titleImg, 150, 70, 350, 130);
    }

    // KIOSK - Polaroid
    if (kioskImg) {
      g.save();
      g.translate(160, 335);
      g.rotate(-5 * Math.PI / 180);
      g.fillStyle = "#f8dce5";
      g.fillRect(-118, -103, 236, 240);
      g.drawImage(kioskImg, -110, -95, 220, 190);
      g.restore();
    }

    // WEBSITE - Polaroid
    if (sitewebImg) {
      g.save();
      g.translate(460, 475);
      g.rotate(5 * Math.PI / 180);
      g.fillStyle = "#f8dce5";
      g.fillRect(-118, -103, 236, 240);
      g.drawImage(sitewebImg, -110, -95, 220, 190);
      g.restore();
    }

    // VIDEO - Polaroid
    if (videoImg) {
      g.save();
      g.translate(160, 705);
      g.rotate(-6 * Math.PI / 180);
      g.fillStyle = "#f8dce5";
      g.fillRect(-118, -103, 236, 240);
      g.drawImage(videoImg, -110, -95, 220, 190);
      g.restore();
    }

    // POLAROID LABELS
    g.save();
    g.fillStyle = "#935100";
    g.font = '18px "Indie Flower", cursive';
    g.textAlign = "center";
    g.textBaseline = "middle";

    // KIOSK label
    g.save();
    g.translate(160, 335);
    g.rotate(-5 * Math.PI / 180);
    g.fillText("KIOSK", 0, 117);
    g.restore();

    // WEBSITE label
    g.save();
    g.translate(460, 475);
    g.rotate(5 * Math.PI / 180);
    g.fillText("WEBSITE", 0, 117);
    g.restore();

    // VIDEO label
    g.save();
    g.translate(160, 705);
    g.rotate(-4 * Math.PI / 180);
    g.fillText("VIDEO", 0, 117);
    g.restore();

    // COMMENT
    g.font = '25px "Indie Flower", cursive';
    g.fillText("Click on rapunzel", 460, 695);
    g.fillText("To view our progress!", 460, 720);

    g.restore();
  }

  // MAKE THE POLAROIDS CLICKABLE (prevents page drag when clicking a card)
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

    const hitKiosk   = Math.abs(x - 160) < 118 && Math.abs(y - 335) < 120;
    const hitWebsite = Math.abs(x - 460) < 118 && Math.abs(y - 475) < 120;
    const hitVideo   = Math.abs(x - 160) < 118 && Math.abs(y - 705) < 120;

    if (hitKiosk || hitWebsite || hitVideo) {
      e.stopPropagation();
      if (hitKiosk) openProject('kioskModal');
      if (hitWebsite) openProject('websiteModal');
      if (hitVideo) openProject('videoModal');
    }
  });

  // Redraw once the Indie Flower font finishes loading
  if (document.fonts && document.fonts.load) {
    document.fonts.load('25px "Indie Flower"').then(draw);
  }

  draw();
}

/* =============== TAB 6: Aqua (3D Robot Viewer) =============== */
function initTab6() {
  const box = document.getElementById('robot-viewer-box');
  if (!box || typeof THREE === 'undefined') return;

  const MODEL_FOLDER = '../Models/';
  const MTL_FILE = 'Untitled.mtl';
  const OBJ_FILE = 'robot.obj';

  /* Creates the tiny 3D WebGL renderer ("studio") */
  const mvRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  mvRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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
    });
  });

  function resizeViewer() {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w > 0 && h > 0) {
      mvRenderer.setSize(w, h, false);
      mvCamera.aspect = w / h;
      mvCamera.updateProjectionMatrix();
    }
  }
  resizeViewer();
  window.addEventListener('resize', resizeViewer);
  if (window.ResizeObserver) {
    new ResizeObserver(resizeViewer).observe(box);
  }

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
    if (!isDragging) {
      pivot.rotation.y += THREE.MathUtils.degToRad(18) * dt;
    }
    mvRenderer.render(mvScene, mvCamera);
  }
  requestAnimationFrame(animateViewer);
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
    // Largest sponsor
    { crop: [0, 0, 990, 712], box: [275, 300, 450, 270], fayolle: true },
    // Large sponsors
    { crop: [35, 713, 500, 105], box: [175, 580, 280, 100] },
    { crop: [610, 515, 345, 345], box: [605, 540, 160, 160] },
    // Medium sponsors
    { crop: [20, 865, 610, 115], box: [165, 720, 300, 80] },
    { crop: [700, 880, 280, 100], box: [585, 720, 220, 80] },
    { crop: [15, 1025, 645, 115], box: [165, 820, 310, 85] },
    { crop: [720, 990, 220, 225], box: [625, 810, 125, 125] },
    // Smaller sponsors
    { crop: [65, 1165, 365, 205], box: [225, 940, 165, 100] },
    { crop: [525, 1225, 440, 110], box: [540, 950, 270, 85] },
    // Smallest sponsors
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

    if (item.fayolle) {
      g.clearRect(600, 500, 390, 212);
    }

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

  // Animate twinkling sparkles & lantern glow smoothly
  function animateCredits(now) {
    drawCredits(now / 1000);
    requestAnimationFrame(animateCredits);
  }
  requestAnimationFrame(animateCredits);

  // Load sponsor sheet (matches ../Images/ folder capitalization)
  const spImg = new Image();
  spImg.onload = () => {
    logos = sponsorLayout.map(item => createLogo(spImg, item));
    drawCredits();
  };
  spImg.onerror = () => console.error('Failed to load sponsors_original.png');
  spImg.src = '../Images/sponsors_original.png';

  // Load AI logos
  loadAiLogo(0, "data:image/webp;base64,UklGRkg7AABXRUJQVlA4WAoAAAAgAAAAHwMAHwMASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggWjkAAPBvAZ0BKiADIAM+bTaQSCQjISEn8iCADYlpbvwo0nMpVxV5w3dBkTvIgKIYyZRvvif+8/379mPgX8b/Wv7r/X/8P/zf757X9dP2f+RLEvah/IfxF+i/vf+S/XX9u/v1/G/9zwN+U2oL+Nfy//Af3X9mf7d+4XuN/XHug52f8P7BHwP9L/z/90/x3tY/e/rn6qfxH+s/2PuA/47+6/8ny1PDD9Q9gT+g/4T/of4v3a/6j/4f27/NeoD9E/zf/t/uP+g+RL+jf2//k/3z8kPmL///uN/bX//+6n+3H//FMezioXEYC/kWgdABULiMBfyLQOgAqFxGAv5FoHQAVC4jAX8i0DoAKhcRgL+RaB0AFQuIwF/ItA6ACoXEYC/kWgdABULiMBfyLQOgAqFxGAv5FoHQAVC4jAX8i0DoAKhcRgL+RaB0AFQuIwF/ItA6ACoXEYC/kWgdABULiMBfyLQOfX2mjNtCt5lU7mdbwCoIAHQAVC4jAX8i0DoAKhcRgL+RaBy2wyW+HCVzodwHNA7VlZz/r2RaB0AFQuIwF/ItA6ACoXEYC/a4J9IGOctY33wjWlRTMdvZdJecRPwE8/TLcDcnOFHQACoXEYC/kWgdABULiMBfyLPvgl/4VMytuPYPdDIUFuTpNvW1xNhuU2utahd/K2kFNOKyKIMG7GL+RaB0AFQuIwF/ItA6AB5gl2OvxUr4ekohb9CDO/9mKahEN3CnaNtky/bwyCrFhk3mWrIdZmlC4jAX8i0DoAKhb9ztVuOcuiW/hd3O0hQWyJyP3ww/7p69Z++nVv+AUUZ6onITZypuposiRfQ5ZYjAX8i0DoAKhcRgKC5Chplx7e6Tlkrd/wyhJzTOPE2S9X1PE+VtM5S4C/jofgTS+gW3PwncgpxQXegX8i0DoAKhX5iSD2+o+LCb8fEWfMIxQ3Mm7mTwM7d2H2iuhVCN2usN1Es9nFSWr6joPoioMHkyoXEYC/kWgdABULBhAx2M3gj26BIhNZG3Q4AMXSQC66bElky+Qnf4ct+zUhn/nKDZEsgLnhsWO1AGWt2gdABULiMBfyLPzdgEyqWL6QSNjBYfy3No0pfAcpyra83KyoGj+jHdayuzGB2fJ8HrHDqBmVzpFFFSvIezioXEYC/kWgc+2jilLvyuoBrIx/wiTywqerOr9KoP/8sAR9OPwhvat3xuthm6Vvu1GWmcyTVt9/969eKu/44W4Yq+4tA6ACoXEYC/kWTpONRW0yyN54ID3wQyAfmzQYnz8glTsyKwRBAot0nUSLKQKXLJHC4rdFns5XelfA20s1YQr+vK87MHQAVC4jAX8i0Dl6Nw4PxeluJvajgh2BUzgQfn9v15lSWkDnf5FYQNDRP+TPEkA64b0KSNAqUbmoIorqNeUbOg1GAv5FoHQAVC4i1CLKwQpZxQ+mLqqiywuhIPTbncoQwPorZcpPl4klwUCFPh/YGTjaFVKDGmNCmYhO87QYvTgC1LWZpQuIwF/ItAyeXr6/Q/a/wZltEynsa2xRuen4of0q9U7mCt5Awgvd2waa89uTAb0tANlowjJFm1ygZQdf2q/gBOMFJX8i0DoAKhcRgL9vQjPviyP56OesGCAPLDhRLeawUCLym8vEPS5iqKIkPAUBqsHBd5JrbNCsvag87ioXEYC/kWgdAA7xMqez5Ffpsg9h/H3ZuaM0ps1I/4a3WtQlR8YBMudhdzRYq8f6gbaM4ba18tCXaBaMq4VdLFE9nFQuIwF/ItA59haKM+QO+GPDag6vwPVymo7rfm+ScNau2662MOAStjFoQKZh87ykTh2nmnLnthWW03RBRQJzAMoXEYC/kWgdABUEIx28AXvgdUgGFCynu5jdCf99aEWGDQst+/IOy3/82epi5pdeU5Ch3EDdMQ8LjxWB3SJg6sTIn0dC/aadAoXEYC/kWgdABUEgNLM+Jj8P+oIjo/M4MCsUWSbZI9gYn7CCQTHVX616vk7PRjaVGV4jP4HDpvEKDBQkm/iI37tmcwyxKjjc8kTV/sI7PZxULiMBfyLQMpKDKYqK/jy7PpwzRb/9EqoEj8MXVHg+ABXfE6qLWKlp0dl/sBw1+KhJilPTygCsrDKL/pU81wZuLdXWUBCEtOeJojcBTBlWOkHd15BKfDalAK+tDrjAPyS3wkSObzIhYL+RaB0AFQuIwF7N6C2mTEDrpcJAZuRJJbKWMZaEuBFs24TWm/cSUH3cLpmfDVPdqj5sjBsy8LcY1uhBgfpN6tvzJvL+b0ytNk/96qaur+gOmUrM3qq56HH1vq1DJLCWDwAGxCitVLQALO/98tl6h4cZux+oCloHQAVC4jAX8i0Dli4hyAvhFQMINUetqCZgz6R3tHVW6HjIAvMhaOtr09rbDupW84JvK+t1N2jShcRgL+RaB0AFQt/77DZR+62OSK4XuJk5bUmovxcXdnnWA5XGX29nnX5/3djgS5n3xz5voaKD4ydFs9nFQuIwF/ItA6AFQU+IIoOvsJLwkHOSXl9kTIdt4HtAhfr31QKbCVn+36flEaUEbbiGZljdajbIGC70C/kWgdABULiMBfyJ09+vZpn9oaMIeh/oosZQ+TQotvWLhXJLy9xZ+Fmar9PE2e818MgKhcRgL+RaB0AFQuIwF/IuZTvwy41yukLyMhM1iSgOMapBPMYXwPm4Oda6NvjA8TiGsUgu9Av5FoHQAVC4jAX8i0DoAVIbNvO9kfasHUv1DmMJxeu33pVi2cLiMBfyLQOgAqFxGAv5FoHQAVC38zWqrOd7LYfqvvQqfiYQ/5vfGAv5FoHQAVC4jAX8i0DoAKhcRgMBUtKXABULiMBfyLQOgAqFxGAv5FoHQAVC4jAX8i0DoAKhcRgL+RaB0AFQOxaQ1gL+RaB0AFQuIwF/ItA6ACoXEYChhtNxa76s/TIDVlUPseZCfztA5t1oD10YLvPwXvCP5L4Nx4eHwnWhD5ISuoj90Yuq9S3SUEPz9mQ7NgtRJB4hLAEbFitF5X+Wy9r04sVOtQnuZ1ZbMDQdABULf8gC46cY0evFA/+jNMK0ACde/2wF/IspAw4EvL5iUpdHE80kvEC0dT0645BG+7DXFr1xGlF2ltrbwXKxBEHzIHijo9mSX/1GFATOKhcRZ1I4RGMqMT8zDIoPi9S/rM5d2JEkUXvXLT8w484v7zf7ilSxPvkqcziujhvML0zPBBzsr1r3PZhU62DSdo4RD7Mm4XMwm4Xn6/CJKYLlMsYCjEJ3lGC70C/btBGLU+tzrKwE4KIEeZXQgIvwsANTtNHw+1lrCgBaD7rmXFTUbcI9lvu50xUrU7VQcjtyjU4WGsO7Oq/NiAjl899lGLoLxgtjmr5Kp1maULiLTKiVDHDpzG+7x5BqlzcALVVIGntawO03Zf+5vcvLm95NcLHgKIVUjTTiMcf5gVw/OnqxABfOu/3P0amokQiQM8+1PA/h6Y9zTWW2ezioXFfcZC5dDo2xG04gzehZYes23TDDE14PsZQwmjNIW7sVaYAzxNLrDrAlJgbiO4uraDwXe2npdABULiL+PcJrMeQ8rdXn+il48H++v4ktDPcrwSbp8YUcmfNPJorbcFV4bCW+vJ6ygCa4jsr7t6OlLnT37l4JWrFddgqyybOC6tumX1kJDIpCgWftoFQyIRTShcRgL+O5HL9aakY9c1LoBRcjozJpTbiYWzKxu0Ijc4346dEkJ/picjTzTAD7+Ki/diQQzOH/5/ZXeP2UKILc30iOtEaIdjm1bbrtHU8DP3t0KC4W432JqouIwF/ItA6ACoXEYC/kWgdADYvZxULi1Av5FoHQAVC4jAX8i0DoAKhcRgL+RaB0AFQuIwF/ItA6ACoXEYC/kWgdABULiMBfyLQOgAqFxGAv5FoHQAVC4jAX8i0DoAKhcRgL+RaB0AFQuIwF/ItA6ACoXEYC/kWgdABULfgAD++ueAAAAAAAAABwhaxBiBBnh8NUb5wFu4wY6hJ39rpYonB0kcMDVndYjdPtFlEJ2tQ6dj30z/0sWtQeAjg7oPXw/1AgD7C+aPh4lTcWSzcE/paMBEcnNbN4yYj0QwpJVPmttg7W1go39JblmoT4dyM+Ky9qMf3l+aTaIgB1Nduu+x7rbZNzAOQiqgKF0aFiDkhW7nlO+qUbgAFrqJF8MltY5kwom6au0NTWUd3Sq7RCNmRJxr7Ye1Sz7tZRxfiAE7lBO89dKPTGlnTPZ2GMBDWtDOR+tsOOoBYNfhb2y1tn4IodhtMMMG7p+1XwFqLZMvjaNUT9k4CGi7Eh+YlpP1ENuMxR8L6J/XPtYcVN2Bbjo/K6m1glWmFs3iC181McmhPn2r+B4pES18KWY+zS2uS33GbNITCLKRs9Dfw0kmyViDkaAMlyO91zFbMRoeDQpVQ7wAbT64yhxMumIi/tBAxtexF0N/lrFFDhXWY85c01ED3Ouhzhs8jBB/ftIujd3sjEY0eWMlg51fFavgBcfvEfyAGNdTdeit3g70DvLQ36ey0bgf+ohOjZnHZFIoFI8JADMZ3cUdVmLcIUReETxaEBF2q66EAoBfqTOQ6bBmFuNYAj/Erdc/tG2JyaMvqyWW7/KAD27cMK9ok7BH2LJCQTtS/kgXb3Bjrc7IBEaWpZuPEMof7l6VMLimBLbQp1tvQ/+7IDgw/QRYXoaH7LmGTVaQtDyWjhLkcdzsp2Jx5q31K77cjyL8LwJmu+97rK3qNfrHI0hrKFFTASfamDzwkyLTkFVTe7WL6KYpC4dHmp909vPUWxFHGSFtgIuRWXICD/+ZA6TRY2OGDbYWldvNz+bSdlT2Nsp9X/F/oA5E5I/EAmzaRtIndl3W26X/dyqvvdRZDfY2zWEhjTYyXghpRgm/LFRSeNMHPnpvj2JuLAHoyoLImYBu1cD++p4N8GRtIsuSFbbyHGyGov1On+UyXBtG0CxgXRVgFrQEAkHdkYzOYTbPNr/fqhFPSsUGDVtPFTqY7U/7pw0WeM8wg2loG/sypHkbGiRDwcFSfwpo0N9/O176zB4/+MxQKz/pvaSd4up6DRqLdUMhlPkxHR7W96KgdVGgbH1XgfXE54tfZTePJVKpr8NQdqtRQP/Wab9d5ozxlqXexwXUiFcXatQUZSIGh+sRKn5WrFoCiY+tEMMogUxRjhm+FTRn+RDlnhoOvl/b0QwJR0hdRoNR26+PYp2ljfOe+LijGQjwUL21TP+l9LbYJlpKeZ8XMxRSvPooxxwD7UxVofl9u70gMS2ve2OctBCwl61WwR0dTsIHeG/C94Ep8jxqVpYhLjSG0Eq0Yg0ZRLFfBzc2Mv59rTlKMy+6yYaNjAgiyb162koAGzGtI2A6+K62OPNuOH/UqJ3ZwT3JUt3vr9pfFaS52mMYcM/y4AZa8RPYkkiEL2yCuh+R5ShA5mSOxaAq+SDdqIjHL/4Iwk5yiKAvzj+A7szVqCjhVV30Gon2w0LghZutFA5P+qOQqJjDikLwfSIPm4ZLHZGvyY/NydudK19gZEPXZWdpow6q5YAOeQwHA9v9kbmymGMQ44Wgn0FSNt8znCYeoTGEwWg0z/lqEyevGYRPUzxVCltB0Vbci6IivPiGNKaZGmdE43rODMcsNVu0lObBo12PpFPhsJCD2MumQd5RCO4I9/SXJYMlo3QOxDHvrXh8fRCyu0WUtqEy1wIQVMq5pEjQpBYh7xxIHllDP5p0lHGxgUziFFfkaT9OImGwrdK62FiiF7UE9ohT8uF64WzhGxLEgxEarDLBsywc7wvMkCecmOOwIijTAopkK87xHdMHebb1oiUUfHEZr5i1FwTQ/EEm1sg2pbbuLqztwXdJQ8al6KQyEqsh4rxAYVPys8BIeeghmR+SZMCsYV2iUBCFInctgjxMGVWfHW+mzcWtXkFquiPF4uAdZl4KoX4LaA/hZNHWbzHIwZy9ia0c3LryOF0Muc8oLRgPh8m4093uiSRlCBQ/2UeqEu1l8+Sq5UJTCThRiGK9hpsJ+FbLp1kHn4cwK0poZQT2J0vT0a8eJMeDlLvF2UeepvWn7uvLBUEYVcfv5/2jJxFinavPemLfbBjA5BnjUlfv41uu1xljmwuVbe3yonRdaIQuC62RyasqkLg7sHe98xbpLFauP/oIeOzDvEeXCz+JL/EgBAstJdr1ygEp10MErOspeXYxdRTAC3a9qlgoOmahJN/AsbKXfIDuPIXsx5X200B3YjL8bdiYh7hQlg1HrWQ/0YszwwAfG5QjgNXfC1iOnD5g5V6V4NGHpczUsFmpfO8lH2CO05KaZETVNtGYyeSP6wfm+BHPUDrJYlWoSB2Y1IrBuP4d7TGnywbFtCLuL6oKqip3syA+IRGVRbXh5p4pTkCvfI4UrM7s/NEPAnC4MBcpiSqunaRk2idiqPvVOC1aaHc+LmNHowBRkeJzZTDCJgG8kwdlbk5ZYeP6xRS4QJAROvFD+ZOf2oCYUAZOCQuhEgXQtjQ8tKIm1hBqR1QTJQ8WDAPD5ldIYNRbQWuIV0EnsdWE3dhe/f7cGb1aT5LF0PabKPTQeUoxDmj9YZnRu0Z6eiMYwu4EnrurXtQKs4TIIXjjLnqwdtsdqpA480dzuNAIDECmPBXqMJhrBQZadWkgAwFb+fB00EUFWVHcRLQSosdEbOdneRoaQlZvaxbfpLQCSXxVVh2fQoCZv8znT4Vf1FRJfowzVixQj9Gr3lSDHm7TKJm32GueyorIpGwUOT/+Y4+XfgmY4faIEOhf7Rq8QO569m+GyOD6aLHu+xVgrL/siNpqFBxP+hcyeIw9lSb3a0yIMEnIVWt9fS65oTbixUW6jIcafd7tU156vyIEmNPvahVb/aWOnOkOTK7m6U9IfjN+Agd9FvT4JXcDq+GYuXHgwOv17WiSmzzq6zf3V1sX1NfzKY62deMkYVibdSsv4fnJj/cSpQyS9SpCciumZ2r4vo5yt8DiPx8UI8GiE7awfLLEZ9Hv/3Tam91kXM94Bs1YWG8lsep8cS9rIVGGb/M51IYCgPKT6JaF5TB3Dx8wQWkPcnSQJI8oi65qxlj789WaOAw0AUK/qy3c2KTacOCOcJB7zGzy+bB6+PIZwAZ0HhUZVMEojCtTJtp+xU2vBis1/4DCpDu5QWbjtuOofUoTa5gZ4xOV2l+VRDxemI0TQ+Q9xPi1Rmx9nG6rhuLA+oxP7Zv5T6i39GsnzDH5BJsHYtoBKR5mfbniu3GFw/r1ln3a9dH1cE/pbJZp+mrmVaIuphcKXxFd7ZQWVIgi94Xxl1/qGZzgk5HizWLRaFgjTW+FzfPuvReZ4Mnq/GfE1p8abYIohS+7DnxNKOLyL+0qy79sT3MsvR86sC+C8D74Vu19K051HjuOQR08o8umIV9iRu9JEj0MNmMpO0WVI2bO17KDdQRWW2icYQnJK6PgWQ+awDilRVds0rL9VM6lpQXlV3xbgWt3Kh1U8K2TGYepAeSOlbZBhSbVj9hT0xQFqzfhbwq0APknOUF7NdQNb5zszYhGoTFOgb+rPduoBCGPbToLqbVKp1yVn+FZTAXnwyjCOeUi6rtcpGaq2xVNSaqhW2v34cLAgiPuEynKWQ8UQHYgmW9ih7xD1tWBDcrGwkwX0ccFNAVWr6o4Vw13TEMR1DVZIIy/QnWrMezpTJByoAKUsDRoaWK0bAlTHtJz9wiz5uGdx0Om9kjAmrjPzHChNqo5dqUKtNsSgt66wwV6dyYYpRD3MSmTcf3Bn+SpWc419Ru4S2MLablLLyJqHIA/snTjoRcCAqWnMMQjhNeYsZRxhNNmgUFFTSNDG1g6UW3trFBgZpT2T5PEflctZQ0jrVuoBIm65IFKtOzEOc0VbC1kY06L27splVKdhGaMw69814OK6fylYVhwXdlQ4I7BzXXjiny08G0SuX7bz1CpTMv5kyJ5sKK5wCPGZ0JZ3P7p5MN/1DFL3NYANIQ+CdQGerpHFly+PEip6uZBLI1tg+RUT18G/Xvg+Wi+PeCg4q9DJmzVMVWYpH+iZ/jNnyaHPvnZwGFyZ2BGk9B6Loh3KiGRXIm9ozKnmxWB0WT6EulypKx3FDxhKr/M3D5+VN+o3vszCmvdKwzVPlR5A7sFCWCX68yccXbAr6TbKnC+87e366/vXbz/NkW891h9XZ5t2q8wktt6UvA24BfcFMIiKHqitmwOWdf4TPR7Xr015PFo+ESVGjVYfPMmpH9TCm2Yprb3bb4gpTiQE72FdXbR0tmAX/qVKuu4WSC5whNyh9lMbO4WddyrtRm2ANjJmYy6g2VHU6WjEzQ2MkxPiYD0baJ8vonYs3HS3RL7cRsA4p48zFU0Ealv55WQkcIIBCZDRbWOa51xrU0RV1aLioQiVGZqSJgEHmW6HInB7PTjvd7t9x5EDRMve7sNySVSk/mkJrEbIyBRdkA5A5AXCW6r2NQ17y8fmS6NJwsnbIeF6OQTo3mRqZLQwEW5A8ZP/HjiR+EKou+fQKo7bgQFxc5wdarAysBoG7d5wokjH+eT482+t29VGeNjHpPtqsQtI9odSthr0wfgTCr8usi2V9C5k9r7MXawpJzHbysKJQkLNL4QQ5ChV23shnicV/w3l7yvMXW1D/OTIHmB68QNKJiwSjNRmevwtGW3vgPlNJFLrt1o9SYY+08FXymtHhPQVjdFCWtIJlxfzsFrRn4tr0jWP2o23knBdotyr3M2c5m+M3pAv8lEw8pKtwDjvLgzop2SSAX6vPMO7JKWGQ5L3qFc4Yw82yCX+QR+mYCqRsIOK22hFgsXjpMfzIaoavpbsZ7E8SzA8qRCJatzVsBh24Gv7v2tuqO6MmlKBVwYzDMU8KZ7fVmEvUmV8p+KfjG3AGtm7bgjO4z/qy1Lrfjq5Mj14YD8XDhXWcksEtdXbCdGXbJ3nk4CQxGmmPRAz3IjEHPy7iy2olHlg2A9iYzn4xb1YWrEqQ+Ffb6LZM8DUPp3lYSPE2nnkpOLIHH8Qc72WmPHllN5hr5wyp5k8nr4e9Ku4jcmPOzegLMLZOYdjT6ybqCwv0NOYxPfR7/zs5otEtaMAAG2p6j9rzfVCdXl+Jt6+5i88opH9mdzvJLzXcpifGBsXmuLuJa2Oq+qBtk5btcLU61CBSlVrhgT31NR98VfGPlVsNAr/m9scVKNjFVcnswvf1zS0QNAFIfl6Lvqnefdsp6J6qXFI879XvrS5tdZXllkegTYufnJLtAcAp1FZM97QLdAjFAIcxnVhDO+3Jbz4cyTbZJNpk/gk4kFtEUF+pOJy05Yj1tZo4rfUgVrzqnZxSEqwy4E8HkBVlaWVJtLICzNkhwp0Zu6SgSpcny6DgByRvTwFVLqHX4i/AuZ61w5NN18TruHyuvA5GHBDlK278srLsrf6QbyrYD852L4kXOntgoTJ7HgUnoFk669EKLl1SaIor/4LMFBIsdQ+z+48/ChBBFBDbsE2A6htgF9GGa4zBZA41NmKBc9mpgmf+ec+kdRHIVn58Nw7DcIPbO/P3NrhBt59koQvp8cOwspwVVWfn+QFHR9h1SgQlQgDnqWexArZlETYYLUSKtdcagrmujM+9D39DRlox88ZcqZyT0tPsiHMmzBMTIp2eBAeL4WC+s+fmTJmyrfu0v4VnOYACBtN8WPwjX6o6GDnpCXSIs4pKuV+QW0EppRo4lUTA7vEbW1yk1046Q3amZ3gseM9VgS+Dy53bH4PvA3xaEupwpLNWo0zXPTkRury4xG9+CAPRGiBRneM+h+WBFeTLoQMb4oVElj2EKAg4p2+CB2k3NUjC2KDatVdtVrmCwjkcSFTJiclqMxTTMcIv6kdL26o7fq/9BsttPb47ULhycYdUJchnmgUqf9Ks9LAoDEsXwgMgABXUReWQoB/aiKc6CudJKD+2NYbody9yQ3E7CYfBg3woXh6dmKHmWctns9reK4Fz9aq3efWgBZSeUI9V7J8PXUheTLya/48efEhpRhgy6YNJurhy/NQinBMARs8OGMp+8VssdPMl8bs8byaVtwsBqsI7XZhgSdRmoZoKEHxbMOtgVaNWNx2dsM3sgLNqDbT4jflTEg2PjshhlbPqE3Hl7tu14/egyvrA20SGbXgZkYuyY+1zBYDMpL1aZz0DDWnFEkQGvRA83JSjUOnMIMBBowyh2yDvZYD2gdepFuBjc/XU2qelJdIwZCmnoyHaB5kiwlrpG3CxaqBKb0+JP1Up4dPGx5hegrq/LdJpt7IIufuv2+2oPp6/HP6Wv18Mhmzhsjg+9zw3oLHO8UeLb0+7zE2uGjoYochJbBomvK2DAnmCXIMxTh+suyiBZ0F1/hBAynVINeV9bbTxpDamhX8WF0Ai48oC6OOszm/VWZiA0OMJygGzfTQkq3TuyP7kM4NBTq61ydZFNIiAm13ihUDK8xBbg2OcxtiPUKelKknS4goOt63PagSTRf+IjH2MqEZxLt6oQ30wqGfsMl0GuPR+No9dKOKvcmEb1zkS8h+S7hCPs3cHpUKThr/lQMddvpuwOoOLY6/MWp42hFK8mhGrrnTofOv+JPnFqnWomhfwHrwWLIwy3w7iX93CmkqiYeYalvyAdG5gXGTopwi+I5OsMgHJN2vfFCLd9+U9MCnpDEMgOe1G/u4AB94RDMHNm3CgTPmYQ1GwvMwsE0NckeI+lkD/rjYp7ZSHjMH1tpq5TnfMFYVg2g0uKY+0JiIyZOiZqxlV14mVetZ3ADkcTxBtKo3qlh6Kl9d3/+r6e9ZJL08sfORdg7gR31oAWniisLULxiG6YGgxwe8hUoHEJWgLLYIqfhJub9x0Kzp6exuiHciNhRFJuNYOST5cyZajE0ExTttuRoL/Z2FpiAAO9VOjRp1T+xZa7GwHMRd2wAO2H+kTERHHxutMzBaUAtLp3y0X9w3IKzmxG6Zl55bI5cBv+97iSEAivpzFaPkelN+PWKc0IhmaQXZY9SNeRBZOIDvikriaVKQKfoLo2a6RL1qOhRVtiflG3i948gN49vdg4TQ5w/FOLKkqpxMBIxeDjhdJMgxbzl6WE5aNqOn7VmGSVpyI1QTWXTC5FlGhHSrtNcw7EFWPCUsiPRD/ckW15hyqrJwuDBbNP62W/AI9F34Fpc+hixdKHjuRqs32yzaOEKQc5KPQR6iiErc/lbSR+4kAGipbdsQcD5k9duKjFaK7h4x24d0EPF1Z79pmQPtA884zpXilsH2ksKA7KKLPO3FB1Gx6RKCusfXNfLylJmvZgx3F46sUVHOwr5SVtjFYVORG4YpswF8k5WfAnQbDQPqs/QSuY6aKdAUosaT7UyRBZiw3GOXVzjRMSJSpsdDQah++Cao0BxggU6jTk1Azy3G+0xZqR8mtndgyclZLUpe7w/JzbuL6kUeO/3VlA4IrzNiOOaMHqJOcslx8qusGMjFBfWG0r9mmbPMh22L/fxS0HApIEA3HCxZZB73Dnz1yCcB0HL2mzQbVRGol7UvsUjIgqD4oQqXuQtaOda6Exig1ImrOew5Z1T63sga9P5HPU3l0zN/tWE8OZJyiaePoir2JpBoKXlhlGHEq5hamsaFaQpsgzvZtFMb1DnHBUV4M5eCAwwZlRmekcMkqiT7BGOsXJH3BMbxiHZOdtturn5/J6qzESqw/u9y54wO29QhsOAMz4aSH0NEuudHg+nUmYCqSHhnEETBKW46ommF9ppT5bilNrvY2rh693cXaBEQH0twvFUS7I70lgpgiBS/mfKYsPAA8rV+bBiJa0aflYS+xaP92rpXwMwlKcVOa0X6Bk9icZd/Q6HP6e8cmyfzL/ssbWti7/2Lyguw6JyEZHUvQJRBjR0XlAisA0CRqEf1Gta5jQcQdE+MvImxFawNEjhzswC/nmbXsxl8RnxmPX9sByGA66mCQLGadYNE+wa/GR42gx3nMIaFxjioajRyVl02FR8M/Z8x7evhHfuEKQMqK/0akWMCKD416Aap4mymuVpPfqXENDzLHTsKoXq8tSZ6dInUHkWvjyzll1HPu1Xpt67y5JZsifMWSoHeb1ZJYfdET69O4U8QyzDm4m5f++qOjWVg5NQJ+ITlSn7+rUaTsKzlBz4HPyidsk6HdGGFKDsxycNBRdQRvG4cWoFWib68Zkr0e86w1/azWjo9kinuiO33Yn+zz+SL1DKOyqBcEIc+znN3DJbrjHaV06aNWJRCli8br7uwydlKfxl9PGMJ7LgmJSldTlx1toqAulkgfCL81VxMqOPmpnwBPpJbaehdwfa0Hc0sI2H4M5VaFBv8/Ad9YRNvIGqsi8rxWZCaIwgSwRo+FNCOJDqNVJxzFcv92Ly/93mky+4wHQ6GYSuX5vEYimf7jdpVx/SJxZRRKM/2uJjmCTBv4gvegiuhhQEuW8pDq6yqmedky0VQ7zfOyW6C3FjG/BrQ4J7XkjPs8GrkkMVIYzkB/uJ8XWaLemZr8lbFydcAGvj+O8S45PWboc6Ek9yNFNf0Q+KmyItzhyup8JlhIG3nKhKnX9McfW4lnvdpSvQLS1V2bg/FT3cBudlQUGetWlGfsImweOh+Vh/hAAj+kbc+Y6N8yboYfdJwWyahlbZ3RHxNkkAwS7I26MujUG72A9uIc32SZaSKWB5rjnPprQrWoNpDNa4oww/CkdfoRtBL/XbuabaliuNBJbHwbd0VUvbU9umG26vYzsy1SVDMwENUmtqrbaSpaUvG9sjkmUVkVcNBZqk8U4ZNGMrnaASgqq5cEPx6JtKHpaSeOMlC0DEpEIJr4aGHvB43gOWFV+IaneUaqs81hEmcA5xqPRhhT207UIXRXr1QMYUtKcu2TmnwMBlnaWLuM6MlWAextjAhydnw28El+4IaW/NKSPQ1FjUjv5MhXxa6wdq0LzjepsIRNnNB3CBBXIzIivl8HlmHXIdTOSaoWi0rur42C7mQAfY6kQNCtQ9Mlquis8ePsvO/SXUx/8aTT0UU5vFS+GH2Z3chfkEYD8/XB3j02hko8lv7hzNIP9maw1IMX4Ardo3PgBd691X0TY5UvVt+dPjOj9zhG6seV+vmMEUecOEig3jZx86Vwl376nPpkJqu2WT4UmW+n2ClQIdcgwzNkTPf/jRkQWSSCuIG9rfhlHK36ZZ7cb6qUeQqDZKh5FqEYO4GOW1/vQvmy37/B9oATGA1Xv5PNo4Ujv2MOhUWRLFPatFmWzE0Fm4l1DuZw1SZMnQCYGu05YRFupAJMCpbPBMRFO4+xZQS0yJ2LFe408YUDM0hfPl4rZATnbrGKe/DkBupjbwidgr3zVr0W7Y2PE3JaWf6ieziVE/Wqt3u2Z8WdpOfSX5aPk1qrWl94lizLarzJTr/0CN3HVz+izcQNpbawEdYJ0ogxYf1iOh/P3pxrZStgdtuSRThcdYTuSAguKrxlhzVsc+5GX7/v1ao9XDzLACO8Q9g+U7mr1FsCryMJ9FWxWZp0q9WV0FfBKVjvRmtQIQAYYQD23lU3ekbJ9zIJJUd5tlEsvrZiy+jlW6Zakd3IMsx0Ya1r+nLrTmGzCq/jxNGecIBaMdCNYlZtzVy02WtRxvzz4uhNQZk9pwKrljh/cbJk9H4svBFhOonTGu3PuUnukNAJrcmjS5IjuON19QeX/LNfR3o3ZmcuaZWOx5TB78rF2qa+Ijpsnb2ZnnZhv1WJo7t6XiItqmf9GsdANZVO5gJOZjYoec0TReXo6c8c2vGAoBlfHto3dWxSq5GTIGnWqf/m/gPxqZb+DEHVA8FC+NQqd2GjMI2pl7xZrk9pvwhyzWhrR2Hn0MvsZ665KD2kJHxP/crntAtdnbP1zZIhfFqxAY4QfcJSp2uk8yPTMPvP11sKI7PVN6fUu9R9HZtHmzYkqz2VROxZDelkbGZhy15kgebDfrfB1QCrATs772+PaFvpb1KVjT0V4PiiYFupvI8Y/SkgN99dWkeX4eeYE0Y18pTVYwH05kYxif15ewa6T4RnF9fcsBp9bnY10mNJO0Yh/WZvIrkj+IwfJF96j58G97B3ALBh8MojwxspbVKXO5UH8MoGYVz7K16Gu9bXB3tL2ZmhdRLj2rF2e/CKzir2RCYQr8dkmElx5oMWNKY8miQXb8Tlx5tT6likn9ZGQK8Gt+2BnZ1bOIL6A3zVISEDmYHw63yo/YtLmjbi1W/JcG+pzB/0JlXh08HIFmEcXq44nh0gqiHc5ql5e8ZAqh8GhMd8jrAdUZRlP8p0CmS6G7IIe4fYzvEIFgPSu0aXoOb+1DBF6EnbiYS9K3lqiYHzWxTLKPjr+0ZE8uB7BbWGtl+EdsG9f8d7FxI248v7v9C5n7tYRHSb8lPfI4mCeACe4Pyzq5hPrvW5EeFM8wAUpdHr0+AYXCfiFXO6YaZbM9EUejrCl+qh81UPjTP/KqPDF9xrLjCNOLIvoZPrPicoskobc1NfHOB2SW/C+Kp7gvLdKQvW4UE5HO+f1GtSSLKTm57UTCPOiJ2VU+tzsa6OgPEVKJWyI3uAKcYVUUwJNnQas+Uq07IDg4VP4dcyOrdzt8TzKcOf9JwwjvWYDTzP/6F67qqmTiifP2MllijL9loEhvL1hRlo50t6oteI3Dn6vWsIARTHCT2lOD0RE18gFd3P7K+SAVBgJPeBPwW2i9ed6+OBQvGaT7g2fetvdGoDm6m0CTS8ar47r2u0rurWrAAfWe8KSxjNUU/5B4m+MGzSMqB82dCnLC92lWmo5xV1+U0IhmXdLvlnlZWz52t+jhsdWxLPjZhajgcMmQRrhexMlH6hVe9CnC3qiD2e1LqLNwhuoWr3gNN1urhkskF2/E7OpPNfVFzmzL1lFA6Amh+YIyaP8X5gWQeHLyUZr18kcz3FJXL5cKV8FfhoD05KojDbHmjoxT7Yr0x+DN5hz2PYpQ6JwthLTOq1oqTt64crsMTevVIjDKNGSDEVSg3aJ+Onqu4cnrhUf27rMXQdJViWF56i+OkcDSYcDRp9Eok2ZMzUArIgrGBksk2qUHGata6Jfz/Qvx5SJ40Rk2E5MtcvarxNG3aQhUaWf1CrnUMP37QpxuW2UJ01rBcF180q8Wa6+F5SKn7Gbv+AJ0BA28f94MqRJ/R2/2UmiL5FhkFC68zd0DquikICkMDhIJFBge+v4IQAmDrY30qazDJpFjaljwHEzHXhCASpIlpBclxrABfzukN/m8dG/OnKTQRK6PJP+Y3NOs/Ax3KBdnvE49P7ONwfpLHE5cCvY0/d264i38OLNsHav41Pp3iI54axL22L7yKDeEIhYmTf4/gZZSQHjlwWQU83UC74YQ/l8nWfRJav1lMZff7IlvdB6lQNfAAAAAoHaSvzcThxb4njq2YminN7hoYfUmsHL8AN/XFJXKrtUvG6fzJKnm+z0ErZGD0Am5D4jFNs8V7AZc6PZnRCs4p9q8FfuQh7iZqJtjkYUyp31kCmfA/3Hkr1b2tFlrSw6zMG2WMiOSNigAqvZ/rs+vHls7Saz6FbX14U40sj5397Kd3BzNlA6nK8bHNxhQB2xNT/lTWWMTMz/eWbamxT1dAe9yuC+RzrRLgq/orFc4FXlCU1fWNyG6vevPdiDFZtwE4RmSDUwQQgzk0F+xyLYsZJA71oDJ7hZR4LQnUyIaj2QGa9IxKuKj4mnvsClBrCGDzFI6S8PUIv/92NnFx+/VypNamp5iddBuFre+K6O4qHsJc5zin2R9RBer00xWg4rCLegFCR3S5KkksxcR/OfW67YBhX0nRRyTtdyVkh3cLaC2gZ6jS5wBw1qgQHf9XJ6QMAxtqUNCCEAlR+cgYnmfya3eGAojm2KBYGv3St5dsqQnkrrgRQBH0xcs0SeN6eD9TUExj4oTvIt87zbZWfWylLqyWvOt/6rnFe0OgzJmd8k8ko+WKQ1GPwbBaZr/jE3ASsHjUFyDNXVWU+7tWW1ovU2KEqPSft1Jnqk2Hlf1AvnflZo73RUsxFF7uwiI0x50K5tC4V25IVjSGnulPTnZWajlcS01t39NyO+QPUWVtIEdAIRS0Iny22K+cOcmb0IJH6BLy2fM8z1R8m2a8v3JX4Vue0YDcvBamPM8LxJNA+Y+EO6G7XsCLzmiNJk1ehvkcw1pRdqPmoocoUM6uifunDBJqvNXKMngYHhhYyOQvHUPOoluaf2llCV2mBMLybR7NduX/D9DK+cimFhSulKdgfzty/dY19qMmm8Tma/1wyLSGB36kJniulLI1Udtvu8Jzmw8bX4pFOL4qWizAfv6dAI49AWtRmStVf35Nyaq9biXnAAXXLmcyFDmczEzZrb4KbhljP3UiDTanZZAFj3DuxpmT/DzC1lOXFVIuFIR7Y0ZSRh9vGBXpxeJUffFtyW2KjmYIlDxIeWx7uT9HAqjbLpBPY5sijh299OZPlSdrMzJgbK8bniiETR18ohbVWBZq/xYzhrRa7l87xjR4NMvkZqI5MjgclM5ZYYCTtGILKHQtgX5ra3G6Tay5d4SvbUyPFLWefdyT4+k1Znfz2xI9yURzCof7r951AgBNUL88zTl2/4Dkjw+2+ZGj9B/5CqNYqviXQQU9KKYyKwUFNicaC90xBMV3WsLn2eeD8hsWfunVyys23zX7nhIRaK0x3LoGheW5W3j7k0uQp6jGtPxzp8WwlAKvEr6VMkhqY+HBYalgDgvijmzHN+o7NufjpuZ9MBrmYSo+Ttr1B8qhT2wZTXku0D4dcbcbQ3CDgaqzANABViA8edbRP1KO9LontkOYYBr1AOlUQ1VonkJ0U9Y5AqSacaO5egTlZsPcD6WJAWasgeFPKhnv2k0fYmaVx1feIFQN5Iux7+QwCSJBKLPAOU/D93dX9ZoFOppW1nw4hGFF1gUXeixYPxJkS7WV5YoSVNzp71aZc6lGiu6VZBJ9T4/BHAGJSC0n1RVxrrJyqwRd4gTJs8rbDSc8y1uOCQRXCxLITBiCQeLqtheD7DVBF7orElQaI/iPjZPi8N+VBNU3BvWpu2p24BXrlfyDwTrr3gLShmnbjj5fXOAmmCWgLrpKMvVegA6es0NAvsPr3MrBO2Glh7bk+vTrAanDKEkDwuZ7VGoKevZRKymOTRflAbfMk7dII64d9EdAxlVXusUehAX857AkXMuX/KJR5i71bWgPnsfFQ6CB2nC/naN/Pqbyzvi9tcPEKJNchz+Aj7liNXPxxSvj+GL/azd8dyVmlv7IEWOt7p13gnCeKovCPGxmAnHyXY3Ks//CaMp+0Q1rbqLhZSld2/te1Oh+ohWaXdOeij72qhNiqRbCiGUhThKdhC0hTSHDWNYPD4rVHxM9KJirvP3dJlq+Nm8Z5a99CFJH38UCetdJ5eBqttq82Lpoz+NXbxronagy9N3izaNkBteOo3FAIUySjCM6B8uzwTuSC5H+UgljSeharxDbbIw0gO0ztCJylWW9PDcH1dTfmSiDXQrzbTGVFrDMXpGShksuTnqhUXlGm58N/QkfOHM+EWWqJBa+pHHXifQ/AEOPbSPwVTgWtCpmlcAu58Qcw29PCcwxw4XXoYd5G+2Z8j22Ttt53CQdRtfmfWtMHXk4rhGR+OEks6ihDp87mmRnw1zOOfJh60cyT1H6hv3S36SyywyhQY/c1TN/tQK4x9qwrhwFOuVqu6eD8STTXLeQr4R7wMxojMmABe5ku1tvgHEGscrqRylrSg07geaDatZk7kFcaKs746P2z6B7JBOibh8vdCgq1gCAs1+i0KfRNAeaClD5N249L18zfB8x/E9kVBrYHB60oB159eNqzQ6PN3V7Gd5eU4BoPwTNZ9Ia1JWcHwsx/TDgNQSovhtFeqqyZwmkPf8ZauzdKz6zvOKHy5KHC15V2n8qU2afYPDkhXcSgW2lht563T7CGvfVgrzdB0jugu0AVbB1yvk1iXbSL2FuVCARNjnyBJ356ye0C1gfa+Qru1Ms3OLzx19hJbMplRWxgcV1aiUaMXCl36RnKb6pCG//hHPZeEEJjRz+aFd1ZWFQqKl1BNdADKDD7JSZu3eg1XXovPgAHliUjxd+2jyzX6uyGIJZFSB0Lp2tBhp5/ujbUV7GKpy7x+FdeWq7nEsQgL9bHb/6VQNLAASEnUZCLa+Y1Md8nfr8tye1c5MnoQtgp9hmbAfse8hCPKY+U/jWD1+2SCQkt0ORVfnrmCK07aoRqKFAMnaGM/J1podY9oZ2gOjb1Ow++DvQnQ719lvSFlM7DgXCQFxzrGCpVjVgMBi0d2lgA+T85+gzkcnCFR6cmsN5bMyHd653y8K/iUd6/r3zqUQmr6orT0YSxBKCijdQuv/OjY63lDMSMHfvQDAgy5OM1uQYd9LhGizKhWAPBlVZbWWaR/AnA5C6srIIC6QhmAURHz1Gxbh+n4/RsfUhyQ6g6adWkBZR9wUuYNGpvnknFqr3tzx+Ac9pBG0OnRSCpMTjy/qsH6M1tGVqm/rQIFbxcCtx6P/KtQxkhhFpQA2XdtZlXsY5lT3UH5oe5stGQb4oigzOGcqPAE1WcB0JGykrEy3k4Ew7ue0+DLxpoce1C6XbguVRFs8cY6REKHGG7hjUZX8TsPFasooUUCm+69EWlJTfthp5qFnfQoRht34aEeD+CDOP7AqF8XwmoigEj4g4u082EcG0tVRwEaVBKrCea4vV+ao8PiS4r2tjU0mTn0aGvsllV/zZ1Kw2vzhYxdtYXyhDgyw5GuafwwSCQwc3Wts4PHc7zktcDcB1ayiuvm+Y4MmCnoMhgLIYlzBMf8qJAYabx+OQ4R7g1P3eza4zIcYzrk9ucWx+8g63S256Sor5wxCuIMskJ2D9Kj+WKboJQEX+9S6ibGMzC8niC9iiyfxirbJzxvs4VLwmwzitvirPkfzb7dnfTqXmpjq7VNmaMk2dKj9/F8xGe+7a/H31i27/gKMJiShEAliYFW7wwsiUJ7caleH1xRnjDmV6YXLs/JBW+Jq9CXgyC7p/b3dXbA9qdkw7GcPB0Yj+gMxVGG2ubwOmkrrXbXdl9BvCLMZXqsagq95U6D0fGKUbS+lbwaozLGpyaUnWfkrYIcPj+YGbcWY55zmlT/tciljYA25dxipoSnUoXuGuitbqCxL9bQtlWPPFaxNpqCKAtYaWYMzkisuXJehYw1pjLqSTb+JKkjS1YjZ2B0bULJabc24lJalNZGL0CFfuMM6BR4g67e3eP3LdNtKHtMnXlNU0QhSC7uIVIyeqguALe8LlKIJgA2ZjAjve6XDQtY0T66o+SNHjBVv0Hv8AuzcYsHyBbrVZS7l8/EOky7/9TOd1CbMDvrGTAeum1aLjKGPSGZ1/sxOWmIAeUYnChHTwm24fPQSzqX7icieP+cKLE2FqhC+MDy0F4KPTeKcXFasQTqlrExq7MH3CZDRg6A0RbORSZdBn259v1JU7/2MXhfl1YZZVcU+6XLDVwf5dWCo8F0wSOq3AhPS9GUD81B3gtW/HS8z6XrUHpvFoOCVHsqwyO1xKz+A8K92OWJ+CXEsKNlQH3loa/6QJ3hm6aHWB++0WZOUPsTRV+QfeKD6oNJMAfs9El0oQAxkg/YZOwLH6skBK7DXtN7Z34zRH5ynkAPuOboHNmBCD3i7utH1EVC8SlsA6o5M04g2bwB5voMknhHvoWC2APwHObpSWsAk+/ZJv/06yZ/AQ8I78y7oAAAAAAAAAAAAAA==", [170, 80, 460, 465]);
  loadAiLogo(1, "data:image/webp;base64,UklGRgAwAABXRUJQVlA4WAoAAAAgAAAAPwYAgwMASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggEi4AAJD8AZ0BKkAGhAM+bTaaSSQjKKQh1OhhEA2JaW78ANnFyq8B1xXI+ck7B8jdX6b/usoCfrD2GP1I/Yfsi+dawIPV9yDv5r17/6L/CdR76j9yPj3dMvmX5A9Ge2//F8IfmVqEfj39J/23BEgK7tSgh9QNDhFiSK3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctyw8OCU2EALcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluSRBaspLGvQUpuW5W5MunLcrcmXTluVuTLpy3K3Jl05blbky6ctytyZdOW5W5MunLcrcmQF58l0mjzbnoNo3K3Jl05blbky6ctytyZdOW5W5MunLcrcmXTluVuTMEpTALcrcmXTluVuLS0jjfLMsoQyOWUCbyXxTYQAtytptEZ7OsgSo6gf44AN9VJtpR+K3K3Jl05blbky6ctyrsA+kna1ugwfcZdOW5LRvbp0zfw/UNgFuVuTLpy3K3JQPz7HHlgsn5EA6Vf99KkVuVuSnFdR902rX/2ou6cAuEfEM4LQ/kclil103LcrcmXTluVuTLpy23Hwl1fn4Bb6n15aC2r/oCMtcA1Hu99i20QcfvDTA5mgMAtytyZdOW5W4sV/NsN98iHp/kGaL8lh7nL0fvK3JkKAPXbIa0NtiR5urVrBIv8iwixnwwGeRntGTIuLEH4BY6VIrcrcmXTluVuTLoMKpQ15pHFHXEs2RnLcq5fCVjSJ0Wl1ADUC5Jl05blbky6cs2LIhRrjijgz8/seB+DnNcil4gXeGFuVuMQWIlG8Z8Thx9gty8Heb//5e/XuF4qHziLLvOXeUjqNBSG1piIc2SimAW5W5MunLcrcmWtTssyVbtwlGQ9HYPYhxqkqRW5JhpKTLIOVgRE4EcLWGLZbky6ctytyZdBeFk3fEVCZoSia9tBAnYtoWa6mEQe8zB8VuVc4bzdvoLmALCytkVPErPoCm6lf+6lFRnCtxaJ9aeMZh5r1EMWWAbQ+cnXO4UkCh2BJAW6xSZhL1SCJemPr0iBRGd+/MaHkhQiC4KG1jqbh0ZDia1X2vWKpVwGswfSOqwUIZdOW5W5MunLbYRvExdVqjuAFLX3Xu/Qz//6kHR8zfNekDv6SnFSKzeCAoE0lUrZHWRil0blbky18lbF/+vAWGX+rl4GScdz8F03lI9qFg8Updpdhj9W/9FtTlUH6jaJF3huQhLT6i+0Zv2iPW3rjEPoJKf5/IlCzgjgLUxE5pgh4vtxdPMjqpr1sFHppQzBUTXRcDDRl3lYN0rW9r3LWXl4P2YiTZdWP7QAIYyWS95W5MunLckvery3J9Xg5e/UJUZg8LP/oNfMsSEBsO3qod/Vugb49ZdspbB2ku+/7yKnluW95W5MtegLDndVOvZqMDGd/3YIU9S7YZEEoS13TZIZ7BI0RjqDH2CfUkCKmkpUZ3S7JUbtsyNXOQxWgA3yygDHhSOpsT6Z8UwW5fZFKu6aHX55XDrWkyIy983HRljAG9ww7bHo2ShGD5QiVBJfrnL6sw3KIqTLpy3K3Fg1xA3mOFsfj41J+aIHFln//3BYYHSAu3onul/21psOUXmkSwybIMxiDkEZXuJAb0b1onO9053ujzy3oJ7Bv45CNVuZJNROSQYgk28t64lQYIacIHNUitZsINCYv5hZJewbuD39svjDfNSBn0Fi58pMxyrrCCbJ0aGIZNfG/xoO9R2n1DhE9t4zaLq6Jwuxv9QLWAyOFVWwbthdoekz//QEZdOW2xtcKFbYLiDJgPtQ9/SB9/uW966ksEQHP2CFw+R2j3ilwVvVAoQvjshHPSjGZ/FJnhhYjeTr/gx7O5EdHO3N33NYTpUyw2IAa+7QzhShVg1zzoy+XUvCwMU385r3MAqrC53/ip4Rj7RYPLT/khGj0VTkvA84lHmb4PVhSB+brO1dkmj0VaEVuVuTLpy22zGvV3khwKpcihPXoeJ/86+EeSOG", [0, 0, 1600, 900]);
}
