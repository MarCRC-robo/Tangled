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
  if (drag.i === 0) {                                        // the cover also slides the book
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
window.refreshBookCover = draw;   // <-- add this line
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
      g.drawImage(bgImg, 0, 0, 800, 1000);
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