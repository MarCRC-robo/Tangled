(() => {
  const W = 1, H = 1.42, SEG = 14, N = 29, GAP = .0035, BASE = .004, T = .05, W1 = 1.04, H1 = 1.46;
  const PW = .96, TW = 1.02;  // page width, and where divider tabs end (inside the 1.04 cover)
  const TOP = BASE + GAP * (N - 1);   // both page stacks always reach this same height
  const MODEL_SIZE = 0.5;   // size of the 3D design (was 0.85) -> smaller
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
  const coarse = matchMedia('(pointer:coarse)').matches;
  let needs = true;                     // set to true to redraw the screen


  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance' });
  let pr = Math.min(devicePixelRatio, coarse ? 1.25 : 1.5), slow = 0;
  renderer.setPixelRatio(pr);
  renderer.outputEncoding = THREE.sRGBEncoding;


  const cv = renderer.domElement;
  document.body.appendChild(cv);
  const hint = document.getElementById('hint');
  addEventListener('error', e => {
    hint.style.opacity = 1;
    hint.textContent = 'Error: ' + e.message;
  });


  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 50);


  // Warm lilac-plum ambient backdrop
  {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const q = x.createRadialGradient(64, 64, 5, 64, 64, 100);
    q.addColorStop(0, '#5a3d70');
    q.addColorStop(1, '#1c1126');
    x.fillStyle = q;
    x.fillRect(0, 0, 128, 128);
    const bt = new THREE.CanvasTexture(c);
    bt.encoding = THREE.sRGBEncoding;
    scene.background = bt;
  }


  // Studio lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7c5a99, 1.1));
  const sun = new THREE.DirectionalLight(0xfff9e6, 1.1);
  sun.position.set(-2, 4, 3);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xe9d5ff, 0.8);
  fill.position.set(3, 2, -2);
  scene.add(fill);


  const book = new THREE.Group();
  scene.add(book);

  function tex(draw, w = 512, h = 724) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    t.redraw = () => {
      g.clearRect(0, 0, w, h);
      draw(g);
      t.needsUpdate = true;
    };
    return t;
  }

  /* ---------- Hardcover & Book Construction ---------- */
  const purpleCoverMat = new THREE.MeshStandardMaterial({ color: 0xa578d1, roughness: 0.55, metalness: 0.08 });
  const coverTex = tex(coverArt, 1024, 1448);  
  const endTex = tex(endpaper);
  const endFlip = tex(endpaper);
  endFlip.repeat.set(-1, -1);
  endFlip.offset.set(1, 1);


  const mat = m => new THREE.MeshBasicMaterial(m);


  const cp = new THREE.Group();
  const front = new THREE.Mesh(
    new THREE.BoxGeometry(W1, T, H1),
    [purpleCoverMat, purpleCoverMat, mat({ map: coverTex }), mat({ map: endFlip }), purpleCoverMat, purpleCoverMat]
  );
  front.position.set(W1 / 2, T / 2, 0);
  cp.add(front);
  book.add(cp);


  const back = new THREE.Mesh(
    new THREE.BoxGeometry(W1, T, H1),
    [purpleCoverMat, purpleCoverMat, mat({ map: endTex }), purpleCoverMat, purpleCoverMat, purpleCoverMat]
  );
  back.position.set(W1 / 2, -T / 2, 0);
  book.add(back);


  const strip = new THREE.Mesh(new THREE.BoxGeometry(.02, T, H1), purpleCoverMat);
  strip.position.set(0, -T / 2, 0);
  book.add(strip);


  const spine = new THREE.Mesh(new THREE.BoxGeometry(.025, 1, H1), purpleCoverMat);
  book.add(spine);


  // Pages and page blocks share the exact same pure white, so any
  // overlap between them is invisible (no flicker / z-fighting look)
  const gutterTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 4;
    const g = c.getContext('2d');
    const q = g.createLinearGradient(0, 0, 256, 0);
    q.addColorStop(0, '#8f86a6');
    q.addColorStop(.015, '#a79fbb');
    q.addColorStop(.08, '#d4cee1');
    q.addColorStop(.22, '#ffffff');
    q.addColorStop(1, '#ffffff');
    g.fillStyle = q;
    g.fillRect(0, 0, 256, 4);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  })();
  const gutterTexL = gutterTex.clone();   // mirrored: shadow on the right edge of the left page
  gutterTexL.repeat.set(-1, 1);
  gutterTexL.offset.set(1, 0);
  gutterTexL.needsUpdate = true;


  // Page-stack sides: white with very faint page edges, tops pure white
  const stripeTex = (() => {
    const c = document.createElement('canvas');
    c.width = 8; c.height = (N - 1) * 4;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 8, c.height);
    g.fillStyle = 'rgba(120,108,145,.28)';
    for (let k = 0; k < N - 1; k++) g.fillRect(0, k * 4 + 3, 8, 1);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  })();
  const sideMat = new THREE.MeshBasicMaterial({ map: stripeTex });
  const topR = new THREE.MeshBasicMaterial({ color: 0xffffff, map: gutterTex });
  const topL = new THREE.MeshBasicMaterial({ color: 0xffffff, map: gutterTexL });
  const rBlock = new THREE.Mesh(new THREE.BoxGeometry(PW, 1, H), [sideMat, sideMat, topR, topR, sideMat, sideMat]);
  const lBlock = new THREE.Mesh(new THREE.BoxGeometry(PW, 1, H), [sideMat, sideMat, topL, topL, sideMat, sideMat]);
  rBlock.position.x = PW / 2;
  lBlock.position.x = -PW / 2;
  book.add(rBlock, lBlock);


  /* ---------- Blank Paper Sheets (only a soft shadow in the gutter) ---------- */


  /* ---------- Parchment, credits, and shared page tools ---------- */
  const CUBES = true;                                   // the black squares scrolling up the page edges
  const IMG_PARCH = '../images/cred.png';
  const PGW = 640, PGH = Math.round(PGW * H / PW);
  const pageCanvas = () => { const c = document.createElement('canvas'); c.width = PGW; c.height = PGH; return c; };
  const baseP = pageCanvas();                           // parchment
  const plainC = pageCanvas(), plainBackC = pageCanvas();
  const mkTex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  const plainTex = mkTex(plainC), plainBack = mkTex(plainBackC);
  plainBack.repeat.set(-1, 1);       // back faces are mirrored, like the old page textures
  plainBack.offset.set(1, 0);
  let imgParch = null;
  const parchListeners = [];


  // Draws the parchment background onto any page canvas
  function paintParchment(c) {
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#e9d9ad';
    g.fillRect(0, 0, PGW, PGH);
    if (imgParch) {
      const k = Math.max(PGW / imgParch.naturalWidth, PGH / imgParch.naturalHeight);
      const w = imgParch.naturalWidth * k, h = imgParch.naturalHeight * k;
      g.drawImage(imgParch, (PGW - w) / 2, (PGH - h) / 2, w, h);
    }
  }
  function gutterShade(g, fromRight) {
    const q = fromRight ? g.createLinearGradient(PGW, 0, 0, 0) : g.createLinearGradient(0, 0, PGW, 0);
    q.addColorStop(0, '#8f86a6');
    q.addColorStop(.015, '#a79fbb');
    q.addColorStop(.08, '#d4cee1');
    q.addColorStop(.22, '#ffffff');
    q.addColorStop(1, '#ffffff');
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = q;
    g.fillRect(0, 0, PGW, PGH);
    g.globalCompositeOperation = 'source-over';
  }
  function drawPlain() {
    let g = plainC.getContext('2d');
    g.drawImage(baseP, 0, 0);
    gutterShade(g, false);
    g = plainBackC.getContext('2d');
    g.drawImage(baseP, 0, 0);
    gutterShade(g, true);
    plainTex.needsUpdate = true;
    plainBack.needsUpdate = true;
  }
  paintParchment(baseP); drawPlain();
  function loadImg(src, cb) {
    const im = new Image();
    im.onload = () => cb(im);
    im.src = src;
  }
  loadImg(IMG_PARCH, im => {
    imgParch = im;
    paintParchment(baseP); drawPlain();
    parchListeners.forEach(cb => cb());
    needs = true;
  });


  /* ---------- Build the 7 tabs (their content lives in tabs/) ---------- */
  const SECTIONS = 7, PER = 4;             // 7 dividers, each followed by 3 sheets
  // Everything a tab file is allowed to use
  const kit = {
    PGW, PGH, pageCanvas, mkTex, loadImg, paintParchment, gutterShade,
    parchment: { front: plainTex, back: plainBack },
    onParchment: cb => { parchListeners.push(cb); cb(); },   // runs now, and again when the paper image loads
    render: () => { needs = true; }
  };
  const tabs = [];
  for (let n = 1; n <= SECTIONS; n++) tabs[n] = window.BookTabs[n] ? window.BookTabs[n](kit) : {};


  // null means a divider or a plain white sheet
  function artFor(i) {
    const sheet = (i - 1) % PER - 1;       // -1 = divider, 0..2 = the tab's three sheets
    if (sheet < 0) return null;
    const pages = tabs[Math.floor((i - 1) / PER) + 1].pages;
    return (pages && pages[sheet]) || null;
  }

  const slotH = H / SECTIONS;
  const dividerColor = n => new THREE.Color(`hsl(${345 - (n - 1) * (80 / 6)},50%,64%)`);


  // A part is a strip of columns; each column sits at arc distance s from the spine
  function makePart(cols) {
    const geo = new THREE.BufferGeometry();
    const nc = cols.length, n = nc * 2;
    const uv = new Float32Array(n * 2), idx = [];
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    cols.forEach((col, k) => {
      uv.set([col.s / PW, 1, col.s / PW, 0], k * 4);
      if (k < nc - 1) {
        const a = k * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    });
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return { geo, cols };
  }


  function makeLeaf(i) {
    const isDiv = (i - 1) % PER === 0;
    const sec = Math.floor((i - 1) / PER) + 1;
    const col = isDiv ? dividerColor(sec) : new THREE.Color(0xffffff);
    const art = artFor(i);
    const po = { polygonOffset: true, polygonOffsetFactor: -2 - i, polygonOffsetUnits: -2 - i };
    const matF = new THREE.MeshBasicMaterial(Object.assign({ color: col, map: (art && art.front) || gutterTex }, po));
    const matB = new THREE.MeshBasicMaterial(Object.assign({ color: col, map: (art && art.back) || gutterTex, side: THREE.BackSide }, po));


    const g = new THREE.Group();
    const bm = [];
    const parts = [];
    const addPart = (part, list) => {
      const mf = new THREE.Mesh(part.geo, matF);
      const mb = new THREE.Mesh(part.geo, matB);
      mf.frustumCulled = mb.frustumCulled = false;
      g.add(mf, mb);
      if (list) list.push(mf, mb);
      parts.push(part);
    };


    const body = [];
    for (let k = 0; k <= SEG; k++) body.push({ s: PW * k / SEG, z0: -H / 2, z1: H / 2 });
    addPart(makePart(body), bm);


    let tabZ = 0;
    if (isDiv) {
      // The tab is part of the sheet itself: same bending, same colour, ends inside the cover
      tabZ = -H / 2 + slotH * (sec - .5);
      const tc = [];
      for (let j = 0; j <= 3; j++) tc.push({ s: PW + (TW - PW) * j / 3, z0: tabZ - (slotH - .03) / 2, z1: tabZ + (slotH - .03) / 2 });
      addPart(makePart(tc), null);   // tab is always visible
    }
    book.add(g);
    return { i, isDiv, sec, tabZ, w: PW, h: H, parts, g, bm, bend: .65, t: 0, target: 0, drag: false, _t: -1, hit: null };
  }


  const L = [{ t: 0, target: 0, drag: false }];
  for (let i = 1; i < N; i++) L.push(makeLeaf(i));


  function update(l) {
    const th = Math.PI * l.t;
    const B = l.bend * Math.sin(th);
    l.parts.forEach(part => {
      const p = part.geo.attributes.position;
      part.cols.forEach((c, k) => {
        const d = c.s;
        let x, y;
        if (B < 1e-4) {
          x = d * Math.cos(th);
          y = d * Math.sin(th);
        } else {
          const R = l.w / Math.max(1e-4, B);
          x = R * (Math.sin(th) - Math.sin(th - B * d / l.w));
          y = R * (Math.cos(th - B * d / l.w) - Math.cos(th));
        }
        p.setXYZ(k * 2, x, y, c.z0);
        p.setXYZ(k * 2 + 1, x, y, c.z1);
      });
      p.needsUpdate = true;
    });
  }


  /* ---------- Soft Ground Shadow ---------- */
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const sg = sc.getContext('2d');
  const sr = sg.createRadialGradient(64, 64, 10, 64, 64, 64);
  sr.addColorStop(0, 'rgba(20, 8, 36, .68)');
  sr.addColorStop(1, 'rgba(20, 8, 36, 0)');
  sg.fillStyle = sr;
  sg.fillRect(0, 0, 128, 128);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = -T - .01;
  scene.add(blob);


  /* ---------- 3D Pop-up Model (loaded from model.glb) ---------- */
  const pivot = new THREE.Group();
  let fit = 1;
  let modelLoaded = false;
  pivot.visible = false;
  book.add(pivot);


  const gltfLoader = new THREE.GLTFLoader();


  function cheapMat(m, useMap, useVC) {
    const dark = m.color && m.color.r + m.color.g + m.color.b === 0;
    return new THREE.MeshLambertMaterial({
      color: (!m.color || dark) ? new THREE.Color(0xd8b4fe) : m.color.clone(),
      map: useMap ? m.map : null,
      vertexColors: useVC,
      side: THREE.DoubleSide
    });
  }


  // Merge every piece of the model into a few meshes (1 draw call per material)
  function optimizeModel(model) {
    model.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
    const buckets = new Map();
    let meshes = 0, tris = 0, calls = 0;
    model.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      meshes++;
      const pos = o.geometry.attributes.position;
      tris += (o.geometry.index ? o.geometry.index.count : pos.count) / 3;
      o.frustumCulled = false;
      if (Array.isArray(o.material)) {
        o.material = o.material.map(m => cheapMat(m, !!m.map && !!o.geometry.attributes.uv, !!m.vertexColors && !!o.geometry.attributes.color));
        o.geometry.computeVertexNormals();
        calls++;
        return;
      }
      const m = o.material;
      const g = o.geometry.clone();
      g.morphAttributes = {};
      const useMap = !!m.map && !!g.attributes.uv;
      const useVC = !!m.vertexColors && !!g.attributes.color;
      Object.keys(g.attributes).forEach(k => {
        if (k === 'position' || k === 'normal' || (k === 'uv' && useMap) || (k === 'color' && useVC)) return;
        g.deleteAttribute(k);
      });
      g.computeVertexNormals();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const key = [m.color ? m.color.getHexString() : 'x', useMap ? m.map.uuid : '', useVC ? g.attributes.color.itemSize : 0].join('|');
      if (!buckets.has(key)) buckets.set(key, { m, useMap, useVC, list: [], olds: [] });
      const bk = buckets.get(key);
      bk.list.push(g);
      bk.olds.push(o);
    });


    const merged = [];
    buckets.forEach(bk => {
      let list = bk.list;
      if (!list.every(x => !!x.index === !!list[0].index)) list = list.map(x => x.index ? x.toNonIndexed() : x);
      const geo = list.length === 1 ? list[0] : THREE.BufferGeometryUtils.mergeBufferGeometries(list, false);
      if (!geo) {
        bk.olds.forEach(o => { o.material = cheapMat(bk.m, bk.useMap, bk.useVC); o.geometry.computeVertexNormals(); calls++; });
        return;
      }
      const mesh = new THREE.Mesh(geo, cheapMat(bk.m, bk.useMap, bk.useVC));
      mesh.frustumCulled = false;
      merged.push(mesh);
      bk.olds.forEach(o => { if (o.parent) o.parent.remove(o); o.geometry.dispose(); });
      calls++;
    });
    merged.forEach(mm => model.add(mm));
    return { meshes, calls, tris: Math.round(tris) };
  }


  let dbgInfo = '';


  function setupLoadedModel(gltf) {
    const model = gltf.scene;
    const info = optimizeModel(model);
    dbgInfo = info.meshes + ' meshes -> ' + info.calls + ' draw calls, ' + info.tris + ' tris';
    console.log('Model:', dbgInfo);


    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());


    model.position.set(-c.x, -box.min.y, -c.z);
    pivot.add(model);


    const maxDim = Math.max(size.x, size.y, size.z);
    fit = (maxDim > 0 && isFinite(maxDim)) ? (MODEL_SIZE / maxDim) : 1;
    modelLoaded = true;


    warm();
    needs = true;
  }


  gltfLoader.load(
    '../models/model.glb',
    setupLoadedModel,
    undefined,
    () => {
      hint.style.opacity = 1;
      hint.textContent = 'Could not load model.glb';
    }
  );


  function warm() {
    scene.traverse(o => {
      [].concat(o.material || []).forEach(m => {
        if (m && m.map) {
          m.map.needsUpdate = true;
          renderer.initTexture(m.map);
        }
      });
    });
    const v = pivot.visible;
    pivot.visible = true;
    renderer.compile(scene, camera);
    pivot.visible = v;
  }


  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('700 100px "Berkshire Swash"'),
      document.fonts.load('italic 700 100px "Almendra"')
    ]).then(() => {
      coverTex.redraw();
      needs = true;
    }).catch(() => {});
  }


  /* ---------- Interaction (drag only, the camera never follows the cursor) ---------- */
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP);
  const pt = new THREE.Vector3();
  const v2 = new THREE.Vector2();


  function lx(e) {
    v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(v2, camera);
    ray.ray.intersectPlane(plane, pt);
    return pt.x;
  }


  /* ---------- Divider tabs: tap one to jump to its section ---------- */
  // Invisible, generous touch targets that follow each divider's tab
  const hits = [];
  L.forEach(l => {
    if (!l.isDiv) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .06, slotH), new THREE.MeshBasicMaterial({ visible: false }));
    m.userData.leaf = l;
    m.userData.on = false;
    book.add(m);
    l.hit = m;
    hits.push(m);
  });


  function tabAt(e) {
    v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(v2, camera);
    const r = ray.intersectObjects(hits.filter(h => h.userData.on), false);
    return r.length ? r[0].object.userData.leaf : null;
  }


  // Open the book just after a divider (the divider is turned, its tab is on the left)
  function goTo(d) {
    const want = L.map((l, i) => (i === 0 || i <= d) ? 1 : 0);
    const ch = [];
    L.forEach((l, i) => { if (l.target !== want[i]) ch.push(i); });
    if (!ch.length) return;
    if (want[ch[0]] === 0) ch.reverse();
    const step = Math.min(.06, 1 / ch.length);
    ch.forEach((i, k) => { L[i].pend = want[i]; L[i].wait = k * step; });
  }


  let drag = null;
  const pageRay = new THREE.Raycaster();
  const pagePointer = new THREE.Vector2();
  // Sends a tap on an open page to that tab's onClick(page, u, v)
  function tryPageClick(e) {
    if (!(L[0].t > .995)) return false;
    const meshes = [];
    for (let i = 1; i < N; i++) {
      // right-hand page: first unturned sheet. left-hand page: last turned sheet.
      if (L[i].t < .001 && (i === 1 || L[i - 1].t > .999)) meshes.push(L[i].bm[0]);
      if (L[i].t > .999 && (i === N - 1 || L[i + 1].t < .001)) meshes.push(L[i].bm[1]);
    }
    pagePointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    pageRay.setFromCamera(pagePointer, camera);
    // the pages bend and move, so their cached bounds must be recalculated
    meshes.forEach(m => { m.geometry.boundingSphere = null; m.geometry.boundingBox = null; });
    const found = pageRay.intersectObjects(meshes, false);
    if (!found.length || !found[0].uv) return false;
    const mesh = found[0].object, uv = found[0].uv;
    for (let i = 1; i < N; i++) {
      const face = L[i].bm.indexOf(mesh);          // 0 = front, 1 = back
      const sheet = (i - 1) % PER - 1;
      if (face < 0 || sheet < 0) continue;
      const tab = tabs[L[i].sec];
      return !!(tab.onClick && tab.onClick(sheet * 2 + face + 1, uv.x, uv.y));
    }
    return false;
  }

  cv.addEventListener('pointerdown', e => {
    if (L.some(l => l.pend !== undefined)) return;
    if (tryPageClick(e)) { e.preventDefault(); return; }
    const tb = tabAt(e);
    if (tb) {
      hint.style.opacity = 0;
      goTo(tb.i);
      return;
    }
    const x = lx(e);
    const turned = L.filter(l => l.target === 1).length;
    let leaf = null, dir = 0;
    if (x > 0 && turned < N) {
      leaf = L[turned];
      dir = 1;
    } else if (x < 0 && turned > 0) {
      leaf = L[turned - 1];
      dir = -1;
    }
    if (!leaf) return;
    drag = { leaf, dir, x0: x, t0: leaf.t, px: e.clientX, py: e.clientY, time: performance.now(), dx: 0, last: e.clientX, moved: 0 };
    leaf.drag = true;
    cv.setPointerCapture(e.pointerId);
    hint.style.opacity = 0;
  });


  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.leaf.t = clamp(drag.t0 + (drag.x0 - lx(e)) / (1.7 * W));
    drag.dx = e.clientX - drag.last;
    drag.last = e.clientX;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.px, e.clientY - drag.py));
  });


  function end() {
    if (!drag) return;
    const { leaf, dir } = drag;
    let tg;
    if (drag.moved < 8 && performance.now() - drag.time < 500) tg = dir > 0 ? 1 : 0;
    else if (Math.abs(drag.dx) > 8) tg = drag.dx < 0 ? 1 : 0;
    else tg = leaf.t > .5 ? 1 : 0;
    leaf.target = tg;
    leaf.drag = false;
    drag = null;
  }
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, end));


  /* ---------- Camera & Render Loop ---------- */
  // Bigger book: the camera is closer. Closed book is framed tighter than the open one.
  let distClosed = 2.2, distOpen = 2.6;
  warm();


  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    needs = true;
    const tan = Math.tan(THREE.MathUtils.degToRad(20));
    const fitDist = (visW, visH) => Math.max(visW / (2 * tan * camera.aspect), visH / (2 * tan));
    distClosed = fitDist(1.28, 1.46);
    distOpen = fitDist(2.1, 1.46);
  }
  addEventListener('resize', resize);
  resize();


  const DEBUG = location.search.indexOf('debug') >= 0, dbg = document.getElementById('dbg');
  let fpsN = 0, fpsT = 0;
  let last = performance.now(), spin = 0, fadeL = 0, fadeR = 1;
  const lastAnim = [];
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    const dt = Math.min(.05, raw);
    last = now;
    if (DEBUG) {
      fpsN++; fpsT += raw;
      if (fpsT > .5) { dbg.textContent = dbgInfo + ' | ' + Math.round(fpsN / fpsT) + ' fps | ratio ' + pr.toFixed(2); fpsN = 0; fpsT = 0; }
    }
    if (pivot.visible && raw > .03 && raw < .25) {
      if (++slow > 20 && pr > .8) { pr = Math.max(.8, pr - .15); renderer.setPixelRatio(pr); resize(); slow = 0; }
    } else if (slow > 0 && raw < .022) slow--;


    for (const l of L) {
      if (l.pend !== undefined) {
        l.wait -= dt;
        if (l.wait <= 0) { l.target = l.pend; l.pend = undefined; }
      }
    }
    const moving = L.some(l => l.drag || l.pend !== undefined || Math.abs(l.target - l.t) > 1e-4);
    if (!(needs || moving || pivot.visible)) return;
    needs = false;


    for (const l of L) {
      if (!l.drag) {
        const d = l.target - l.t;
        if (Math.abs(d) > 1e-4) l.t += Math.sign(d) * Math.min(Math.abs(d), Math.max(Math.abs(d) * dt * 7, dt * .5));
        else l.t = l.target;
      }
    }


    let topR = 0, topL = 0;
    for (let i = 1; i < N; i++) {
      if (L[i].t < .001 && !topR) topR = i;
      if (L[i].t > .999) topL = i;
    }


    for (let i = 1; i < N; i++) {
      // a = sheets still lying on the right above this one, b = sheets already turned above it.
      // The top sheet of each side always sits at TOP, so both pages are at the same level.
      let a = 0, b = 0;
      for (let j = 1; j < N; j++) {
        if (j < i) a += 1 - L[j].t;
        else if (j > i) b += L[j].t;
      }
      const l = L[i];
      const y0 = (TOP - GAP * a) * (1 - l.t) + (TOP - GAP * b) * l.t;
      l.g.position.y = y0;


      const isMoving = l.t > .001 && l.t < .999;
      const showBody = (i === topR && l.t <= .001) || (i === topL && l.t >= .999) || isMoving;
      l.bm.forEach(m => { m.visible = showBody; });


      if (l.hit) {
        l.hit.userData.on = !isMoving && L[0].t > .995;
        l.hit.position.set((l.t > .5 ? -1 : 1) * (PW + .08), y0, l.tabZ);
      }


      if (l.t !== l._t) {
        if (isMoving || l._t === -1) update(l);
        l._t = l.t;
      }
    }


    // A tab's animation only runs while its sheet is on screen
    for (let n = 1; n <= SECTIONS; n++) {
      const anim = tabs[n].animate;
      if (!anim) continue;
      const leaf = L[(n - 1) * PER + 1 + anim.sheet];
      if (!leaf.bm[0].visible) continue;
      needs = true;
      if (now - (lastAnim[n] || 0) > 33) { lastAnim[n] = now; anim.draw(now / 1000); }
    }


    const t0 = L[0].t;
    cp.position.y = (TOP + .002) * (1 - t0);
    cp.rotation.z = Math.PI * t0;


    let Rn = 0, Ln = 0;
    for (let i = 1; i < N; i++) {
      if (L[i].t < .001) Rn++;
      else if (L[i].t > .999) Ln++;
    }
    // When the book is open, BOTH sides always show a full-height page stack, so the first
    // and last pages sit at the same level as the rest (no step next to the cover)
    const open = L[0].t > .999;
    const tR = (Rn > 0 || open) ? 1 : 0, tL = (Ln > 0 || open) ? 1 : 0;
    fadeR = Rn > 0 ? 1 : fadeR + (tR - fadeR) * Math.min(1, dt * 14);
    fadeL = Ln > 0 ? 1 : fadeL + (tL - fadeL) * Math.min(1, dt * 14);
    if (Math.abs(tR - fadeR) > .01 || Math.abs(tL - fadeL) > .01) needs = true;
    const rh = (TOP - .002) * fadeR, lh = (TOP - .002) * fadeL;
    rBlock.visible = fadeR > .02;
    rBlock.scale.y = Math.max(.001, rh);
    rBlock.position.y = rh / 2;
    lBlock.visible = fadeL > .02;
    lBlock.scale.y = Math.max(.001, lh);
    lBlock.position.y = lh / 2;


    const sh = (TOP + 2 * T) * (1 - smooth(0, .08, t0));
    spine.visible = sh > .003;
    spine.scale.y = Math.max(.001, sh);
    spine.position.set(-.0125, -T + sh / 2, 0);


    const o = smooth(0, 1, t0);
    blob.position.x = W * .5 * (1 - o);
    blob.scale.set(1.9 + 1.7 * o, 2.6, 1);


    // The 3D design vanishes almost immediately when the first page starts to turn,
    // so the page never passes through it (this was the overlap in the middle)
    const turn = smooth(0, .08, L[1].t);
    const vis = 1 - turn;
    const rise = smooth(.3, 1, t0);
    const sxz = fit * (.3 + .7 * vis);
    const show = vis * smooth(.02, .15, t0);
    pivot.visible = modelLoaded && show > .01 && L[1].t < .06;
    pivot.scale.set(sxz, sxz * (.012 + .988 * rise), sxz);
    pivot.position.set(PW * .5, TOP + .01 + turn * .25, .03);
    spin += dt * .6 * rise;
    pivot.rotation.y = spin + turn * 4;


    // Fixed camera: nothing moves with the cursor anymore
    const centerOffsetX = (W1 * .5) * (1 - o);
    const d = (distClosed + (distOpen - distClosed) * o) * 1.03;
    camera.position.set(centerOffsetX, d * .93, d * .37);
    camera.lookAt(centerOffsetX, -.12, .03); // Aim slightly below the book so it sits higher on screen, leaving bottom space like the top


    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();