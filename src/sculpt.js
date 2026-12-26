/* Bộ công cụ nặn hình: gộp nhiều khối nhỏ thành một mesh có màu theo đỉnh, viền mực kiểu anime. */
window.HV = window.HV || {};
(function () {
  const T = THREE;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Bóng đổ 3 nấc kiểu cel-shading
  const ramp = new T.DataTexture(new Uint8Array([128, 128, 196, 255, 255, 255]), 6, 1, T.RedFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;

  function toonMat(opt) {
    const m = new T.MeshToonMaterial(Object.assign({ vertexColors: true, gradientMap: ramp }, opt));
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow;');
      s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
        `float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
         outgoingLight += diffuseColor.rgb * smoothstep(0.35, 0.6, rim) * 0.45;
         outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.25, vGlow);
         #include <opaque_fragment>`);
    };
    return m;
  }
  // Viền: vẽ mặt sau, phồng ra theo pháp tuyến đã làm mượt
  function inkMat(width, color) {
    const m = new T.MeshBasicMaterial({ color: color || 0x1b1530, side: T.BackSide });
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec3 aSoft; attribute float aGlow;\n' + s.vertexShader.replace('#include <begin_vertex>',
        `vec3 transformed = position + aSoft * ${width.toFixed(4)} * (1.0 - aGlow);`);
    };
    m.customProgramCacheKey = () => 'ink' + width;
    return m;
  }

  class Sculpt {
    constructor() { this.parts = {}; this.m = new T.Matrix4(); this.stack = []; }
    group(pos, rot, scale) {               // biến đổi chung cho các khối thêm sau đó
      this.stack.push(this.m.clone());
      const s = scale || 1, q = new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0])));
      this.m.multiply(new T.Matrix4().compose(V(...(pos || [0, 0, 0])), q, typeof s === 'number' ? V(s, s, s) : V(...s)));
      return this;
    }
    end() { this.m = this.stack.pop(); return this; }
    add(part, geo, color, o) {
      o = o || {};
      const s = o.s === undefined ? 1 : o.s, q = new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0])));
      const m = new T.Matrix4().compose(V(...(o.p || [0, 0, 0])), q, typeof s === 'number' ? V(s, s, s) : V(...s)).premultiply(this.m);
      (this.parts[part] = this.parts[part] || []).push({ geo, color, m, glow: o.glow || 0, to: o.to });
      return this;
    }
    both(part, fn) { fn(1); fn(-1); return this; }
    build() {
      const out = {};
      for (const k in this.parts) out[k] = merge(this.parts[k]);
      return out;
    }
  }

  function merge(list) {
    let nv = 0, ni = 0;
    for (const e of list) { nv += e.geo.attributes.position.count; ni += e.geo.index ? e.geo.index.count : e.geo.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), soft = new Float32Array(nv * 3), glow = new Float32Array(nv), idx = new Uint32Array(ni);
    let v0 = 0, i0 = 0;
    const p = V(0, 0, 0), n = V(0, 0, 0), c = new T.Color(), c2 = new T.Color(), nm = new T.Matrix3();
    for (const e of list) {
      const gp = e.geo.attributes.position, gn = e.geo.attributes.normal, cnt = gp.count, flip = e.m.determinant() < 0;
      nm.getNormalMatrix(e.m); c.set(e.color); if (e.to) c2.set(e.to);
      let y0 = 1e9, y1 = -1e9;
      if (e.to) for (let i = 0; i < cnt; i++) { const y = gp.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const map = new Map();
      for (let i = 0; i < cnt; i++) {
        p.fromBufferAttribute(gp, i);
        const t = e.to ? (p.y - y0) / (y1 - y0 || 1) : 0;
        p.applyMatrix4(e.m); n.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize();
        const j = (v0 + i) * 3;
        pos[j] = p.x; pos[j + 1] = p.y; pos[j + 2] = p.z; nor[j] = n.x; nor[j + 1] = n.y; nor[j + 2] = n.z;
        col[j] = e.to ? lerp(c2.r, c.r, t) : c.r; col[j + 1] = e.to ? lerp(c2.g, c.g, t) : c.g; col[j + 2] = e.to ? lerp(c2.b, c.b, t) : c.b;
        glow[v0 + i] = e.glow;
        const key = Math.round(p.x * 2000) + ',' + Math.round(p.y * 2000) + ',' + Math.round(p.z * 2000);
        const a = map.get(key); if (a) { a.x += n.x; a.y += n.y; a.z += n.z; a.l.push(j); } else map.set(key, { x: n.x, y: n.y, z: n.z, l: [j] });
      }
      map.forEach((a) => { const l = Math.hypot(a.x, a.y, a.z) || 1; for (const j of a.l) { soft[j] = a.x / l; soft[j + 1] = a.y / l; soft[j + 2] = a.z / l; } });
      const gi = e.geo.index, m = gi ? gi.count : cnt;
      for (let i = 0; i < m; i += 3) {
        const a = gi ? gi.getX(i) : i, b = gi ? gi.getX(i + 1) : i + 1, d = gi ? gi.getX(i + 2) : i + 2;
        idx[i0 + i] = v0 + a; idx[i0 + i + 1] = v0 + (flip ? d : b); idx[i0 + i + 2] = v0 + (flip ? b : d);
      }
      v0 += cnt; i0 += m;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('aSoft', new T.BufferAttribute(soft, 3));
    g.setAttribute('aGlow', new T.BufferAttribute(glow, 1)); g.setIndex(new T.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  // ---- Khối cơ bản (dùng lại nhiều lần) ----
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  const G = {
    ball: (w, h) => once(`b${w || 14}_${h || 10}`, () => new T.SphereGeometry(1, w || 14, h || 10)),
    dome: () => once('dome', () => new T.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2)),
    cap: (r, l) => once(`c${r}_${l}`, () => new T.CapsuleGeometry(r, l, 4, 10)),
    cyl: (a, b, h, n, open) => once(`y${a}_${b}_${h}_${n}_${open}`, () => new T.CylinderGeometry(a, b, h, n || 16, 1, !!open)),
    cone: (r, h, n) => once(`o${r}_${h}_${n}`, () => new T.ConeGeometry(r, h, n || 14)),
    box: (x, y, z) => once(`x${x}_${y}_${z}`, () => new T.BoxGeometry(x, y, z)),
    ring: (r, t, a) => once(`r${r}_${t}_${a}`, () => new T.TorusGeometry(r, t, 6, r < 0.06 ? 12 : 22, a || Math.PI * 2)),
    gem: () => once('gem', () => new T.OctahedronGeometry(1, 0)),
    lathe: (pts, n) => once('l' + JSON.stringify(pts) + n, () => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), n || 22)),
    flat: (pts, d, bev) => once('f' + JSON.stringify(pts) + d + bev, () => {   // hình phẳng ép dày
      const sh = new T.Shape(); pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
      const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: !!bev, bevelSize: bev || 0, bevelThickness: bev || 0, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -d / 2); return g;
    }),
    star: (n, r, k, d) => G.flat(Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), d || 0.02, 0.006),
  };
  /* Lọn: ống cong thon dần, tiết diện dẹt — dùng cho tóc, sừng, dải lụa, lông, lửa.
     o.w bề ngang, o.t bề dày, o.out tâm để biết hướng "ra ngoài", o.prof(t) hình dạng dọc theo lọn */
  G.lock = function (pts, o) {
    const cv = new T.CatmullRomCurve3(pts.map((p) => V(...p))), n = o.n || 7, m = o.m || 6, out = V(...(o.out || [0, 0, 0]));
    const prof = o.prof || ((t) => (t < 0.25 ? lerp(0.55, 1, t / 0.25) : Math.pow(Math.max(0, 1 - (t - 0.25) / 0.75), 0.75)));
    const pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = cv.getPoint(t), tg = cv.getTangent(t), k = Math.max(prof(Math.min(t, 0.9999)) || 0, 0.004);
      const nn = c.clone().sub(out); nn.addScaledVector(tg, -nn.dot(tg)); if (nn.lengthSq() < 1e-8) nn.set(0, 0, 1); nn.normalize();
      const bb = tg.clone().cross(nn).normalize();
      for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, p = c.clone().addScaledVector(bb, Math.cos(a) * o.w * k).addScaledVector(nn, Math.sin(a) * (o.t || o.w * 0.5) * k); pos.push(p.x, p.y, p.z); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
    const c0 = cv.getPoint(0), c1 = cv.getPoint(1), s = pos.length / 3; pos.push(c0.x, c0.y, c0.z, c1.x, c1.y, c1.z);
    for (let j = 0; j < m; j++) { idx.push(s, (j + 1) % m, j); idx.push(s + 1, n * m + j, n * m + ((j + 1) % m)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // bảo đảm mặt quay ra ngoài
    const a = V(pos[0], pos[1], pos[2]).sub(c0), nr = V(g.attributes.normal.getX(0), g.attributes.normal.getY(0), g.attributes.normal.getZ(0));
    if (a.dot(nr) < 0) { for (let i = 0; i < idx.length; i += 3) { const x = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = x; } g.setIndex(idx); g.computeVertexNormals(); }
    return g;
  };

  /* Kẹo gậy sọc hai màu, đứng thẳng theo +y rồi móc về phía +x */
  function cane(S, part, a, b, len, w, r, n) {
    const L = len + Math.PI * r, pt = (t) => { const d = t * L; if (d < len) return [0, d, 0]; const q = (d - len) / r; return [r - Math.cos(q) * r, len + Math.sin(q) * r, 0]; };
    n = n || 13; for (let i = 0; i < n; i++) S.add(part, G.lock([pt(i / n), pt((i + 0.5) / n), pt((i + 1) / n)], { w, t: w, n: 3, m: 8, prof: () => 1, out: [0, 0, -50] }), i % 2 ? b : a);
    S.add(part, G.ball(8, 6), a, { p: pt(0), s: w }); S.add(part, G.ball(8, 6), n % 2 ? a : b, { p: pt(1), s: w });
  }
  function flake(S, part, col, p, r, glow, rot) {
    for (let i = 0; i < 6; i++) { S.group(p, rot || [0, 0, 0]); S.group([0, 0, 0], [0, 0, (i * Math.PI) / 3]); S.add(part, G.box(0.1, 1, 0.09), col, { p: [0, r / 2, 0], s: r, glow: glow || 0 }); S.both(part, (s) => S.add(part, G.box(0.08, 0.36, 0.08), col, { p: [s * r * 0.12, r * 0.72, 0], r: [0, 0, -s * 0.8], s: r, glow: glow || 0 })); S.end(); S.end(); }
  }

  HV.sculpt = { Sculpt, G, toonMat, inkMat, V, lerp, ramp, cane, flake };
})();
