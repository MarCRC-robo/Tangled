// Cover and inside-cover artwork

function rnd(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function endpaper(g) {
  const grad = g.createRadialGradient(256, 362, 40, 256, 362, 480);
  grad.addColorStop(0, '#d7bdf2');
  grad.addColorStop(0.65, '#b68ee0');
  grad.addColorStop(1, '#9467c4');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 724);

  const r = rnd(21);
  for (let i = 0; i < 8000; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(65,30,100,0.035)';
    g.fillRect(r() * 512, r() * 724, 2, 2);
  }
}

let loadedCoverImg = null;
let loadingCover = false;

// Ratio of spine width (0.038) to total width (spine 0.038 + front cover 1.04)
const SPINE_SPLIT = 0.038 / (0.038 + 1.04);

function drawCoverSlice(g, W, H, sliceStart, sliceEnd, onReady) {
  g.fillStyle = '#3b1e54';
  g.fillRect(0, 0, W, H);

  if (loadedCoverImg) {
    const sx = loadedCoverImg.width * sliceStart;
    const sw = loadedCoverImg.width * (sliceEnd - sliceStart);
    g.drawImage(loadedCoverImg, sx, 0, sw, loadedCoverImg.height, 0, 0, W, H);
    if (onReady) onReady();
    return;
  }

  if (loadingCover) return;
  loadingCover = true;

  const paths = ['../Images/bookcover.png', '../images/bookcover.png', 'bookcover.png'];
  let idx = 0;

  const img = new Image();
  img.onload = () => {
    loadedCoverImg = img;
    if (window.refreshBookCover) window.refreshBookCover();
  };
  img.onerror = () => {
    idx++;
    if (idx < paths.length) img.src = paths[idx];
    else console.error('Could not find bookcover.png in any expected folder.');
  };
  img.src = paths[0];
}

// Front cover gets the right ~96.5% of the image
function coverArt(g, onReady) {
  drawCoverSlice(g, 1024, 1448, SPINE_SPLIT, 1, onReady);
}

// Spine gets the left ~3.5% of the image so the border completes seamlessly
function spineArt(g, onReady) {
  drawCoverSlice(g, 64, 1448, 0, SPINE_SPLIT, onReady);
}
