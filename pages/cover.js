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


function coverArt(g) {
  const w = 1024, h = 1448, TAU = Math.PI * 2, r = rnd(42);


  const bgGrad = g.createRadialGradient(w * 0.48, h * 0.46, 80, w / 2, h / 2, 920);
  bgGrad.addColorStop(0, '#dfc6f7');
  bgGrad.addColorStop(0.55, '#b98ee3');
  bgGrad.addColorStop(1, '#875ab3');
  g.fillStyle = bgGrad;
  g.fillRect(0, 0, w, h);


  for (let i = 0; i < 42000; i++) {
    const a = r();
    g.fillStyle = a > 0.5 ? 'rgba(255, 248, 255, 0.035)' : 'rgba(60, 25, 95, 0.045)';
    g.fillRect(r() * w, r() * h, 2, 2);
  }


  const goldG = (y0, y1) => {
    const q = g.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, '#fff4c2');
    q.addColorStop(0.28, '#e3b84c');
    q.addColorStop(0.65, '#a87a1c');
    q.addColorStop(1, '#634308');
    return q;
  };
  const bronzeG = (y0, y1) => {
    const q = g.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, '#c7973e');
    q.addColorStop(0.5, '#7a5214');
    q.addColorStop(1, '#3d2405');
    return q;
  };


  const gold = goldG(0, h);
  const bronze = bronzeG(0, h);


  g.save();
  g.strokeStyle = bronze;
  g.lineWidth = 8;
  g.strokeRect(30, 30, w - 60, h - 60);
  g.strokeStyle = gold;
  g.lineWidth = 4.5;
  g.strokeRect(42, 42, w - 84, h - 84);
  g.strokeStyle = 'rgba(70, 35, 95, 0.45)';
  g.lineWidth = 3;
  g.strokeRect(54, 54, w - 108, h - 108);
  g.strokeStyle = gold;
  g.lineWidth = 3;
  g.strokeRect(64, 64, w - 128, h - 128);
  g.strokeStyle = bronze;
  g.lineWidth = 2;
  g.setLineDash([10, 6]);
  g.strokeRect(76, 76, w - 152, h - 152);
  g.setLineDash([]);
  g.restore();


  function drawBaroqueCorner(cx, cy, sx, sy) {
    g.save();
    g.translate(cx, cy);
    g.scale(sx, sy);
    g.fillStyle = 'rgba(55, 22, 85, 0.35)';
    g.beginPath();
    g.moveTo(8, 8);
    g.lineTo(255, 8);
    g.bezierCurveTo(215, 58, 150, 72, 118, 118);
    g.bezierCurveTo(72, 150, 58, 215, 8, 255);
    g.closePath();
    g.fill();


    g.fillStyle = bronze;
    g.strokeStyle = gold;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(245, 0);
    g.bezierCurveTo(205, 52, 142, 66, 112, 112);
    g.bezierCurveTo(66, 142, 52, 205, 0, 245);
    g.closePath();
    g.fill();
    g.stroke();


    g.strokeStyle = gold;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(22, 195);
    g.bezierCurveTo(25, 110, 85, 55, 195, 22);
    g.stroke();


    g.beginPath();
    g.moveTo(35, 145);
    g.bezierCurveTo(65, 145, 92, 118, 85, 85);
    g.bezierCurveTo(78, 62, 52, 62, 50, 82);
    g.stroke();


    g.beginPath();
    g.moveTo(145, 35);
    g.bezierCurveTo(145, 65, 118, 92, 85, 85);
    g.stroke();


    g.fillStyle = gold;
    for (let k = 0; k < 6; k++) {
      const ang = (k * Math.PI) / 3;
      g.beginPath();
      g.ellipse(42 + Math.cos(ang) * 14, 42 + Math.sin(ang) * 14, 11, 6, ang, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#4a256b';
    g.beginPath();
    g.arc(42, 42, 7, 0, TAU);
    g.fill();
    g.fillStyle = '#fff5cc';
    g.beginPath();
    g.arc(42, 42, 3.5, 0, TAU);
    g.fill();


    g.fillStyle = gold;
    g.beginPath();
    g.arc(218, 18, 7, 0, TAU);
    g.arc(18, 218, 7, 0, TAU);
    g.arc(124, 124, 8, 0, TAU);
    g.fill();
    g.restore();
  }


  drawBaroqueCorner(64, 64, 1, 1);
  drawBaroqueCorner(w - 64, 64, -1, 1);
  drawBaroqueCorner(64, h - 64, 1, -1);
  drawBaroqueCorner(w - 64, h - 64, -1, -1);


  function drawSideOrnament(xPos, dir) {
    g.save();
    g.translate(xPos, h / 2);
    g.scale(dir, 1);
    g.strokeStyle = gold;
    g.fillStyle = bronze;
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(0, -34);
    g.quadraticCurveTo(24, 0, 0, 34);
    g.quadraticCurveTo(-14, 0, 0, -34);
    g.fill();
    g.stroke();


    g.fillStyle = gold;
    g.beginPath();
    g.arc(6, 0, 6, 0, TAU);
    g.fill();


    [-1, 1].forEach(vy => {
      g.save();
      g.scale(1, vy);
      g.beginPath();
      g.moveTo(0, 34);
      g.bezierCurveTo(32, 65, 36, 125, 6, 165);
      g.bezierCurveTo(-10, 185, 16, 205, 22, 185);
      g.stroke();
      g.beginPath();
      g.ellipse(22, 98, 12, 5, 0.5, 0, TAU);
      g.fill();
      g.beginPath();
      g.arc(12, 225, 5, 0, TAU);
      g.fill();
      g.restore();
    });
    g.restore();
  }


  drawSideOrnament(64, 1);
  drawSideOrnament(w - 64, -1);


  function drawHorizontalCrest(yPos, dir) {
    g.save();
    g.translate(w / 2, yPos);
    g.scale(1, dir);
    g.strokeStyle = gold;
    g.fillStyle = bronze;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 8);
    g.bezierCurveTo(-34, 24, -44, 68, 0, 92);
    g.bezierCurveTo(44, 68, 34, 24, 0, 8);
    g.fill();
    g.stroke();


    [-1, 1].forEach(hx => {
      g.save();
      g.scale(hx, 1);
      g.beginPath();
      g.moveTo(22, 26);
      g.bezierCurveTo(75, 10, 130, 58, 185, 42);
      g.bezierCurveTo(220, 32, 232, 8, 205, 6);
      g.stroke();
      g.beginPath();
      g.moveTo(32, 48);
      g.bezierCurveTo(78, 72, 125, 68, 152, 48);
      g.stroke();
      g.fillStyle = gold;
      g.beginPath();
      g.ellipse(84, 34, 18, 7, -0.3, 0, TAU);
      g.fill();
      g.beginPath();
      g.ellipse(142, 46, 15, 6, 0.25, 0, TAU);
      g.fill();
      g.beginPath();
      g.arc(248, 22, 6, 0, TAU);
      g.fill();
      g.restore();
    });


    g.fillStyle = '#fff5cc';
    g.beginPath();
    g.arc(0, 48, 7, 0, TAU);
    g.fill();
    g.restore();
  }


  drawHorizontalCrest(64, 1);
  drawHorizontalCrest(h - 64, -1);


  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const title = 'Manuel';
  const fontSize = 192;
  g.font = `700 ${fontSize}px "Berkshire Swash", "Almendra", Georgia, serif`;
  const metrics = g.measureText(title);
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.68;
  const descent = metrics.actualBoundingBoxDescent || fontSize * 0.24;
  const cx = w / 2;
  const cy = h / 2 + (ascent - descent) * 0.5;


  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.shadowColor = 'rgba(42, 14, 68, 0.65)';
  g.shadowBlur = 22;
  g.shadowOffsetX = 0;
  g.shadowOffsetY = 12;
  g.lineWidth = 18;
  g.strokeStyle = '#3d2206';
  g.strokeText(title, cx, cy + 5);


  g.shadowColor = 'transparent';
  g.lineWidth = 12;
  g.strokeStyle = '#73490e';
  g.strokeText(title, cx, cy + 2);


  const textGrad = g.createLinearGradient(0, cy - ascent, 0, cy + descent);
  textGrad.addColorStop(0.0, '#fffbe0');
  textGrad.addColorStop(0.28, '#f5d26b');
  textGrad.addColorStop(0.55, '#c99324');
  textGrad.addColorStop(0.82, '#996810');
  textGrad.addColorStop(1.0, '#e8be54');
  g.fillStyle = textGrad;
  g.fillText(title, cx, cy);


  g.lineWidth = 3;
  g.strokeStyle = 'rgba(255, 250, 215, 0.85)';
  g.strokeText(title, cx, cy - 1);
  g.restore();
}