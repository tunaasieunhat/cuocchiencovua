/* Chạy máy đánh cờ trong Web Worker để hình không bị khựng. Không tạo được Worker thì chạy trực tiếp. */
(function () {
  let w = null, id = 0, fall = null; const wait = {};
  try { w = new Worker(URL.createObjectURL(new Blob([createChess.toString() + ';const c=createChess();onmessage=(e)=>{const d=e.data;c.load();for(const m of d.moves)c.push(m);const r=c.think(d.lv);postMessage({id:d.id,m:r.m,score:r.score,depth:r.depth});};'], { type: 'text/javascript' }))); w.onmessage = (e) => { const f = wait[e.data.id]; delete wait[e.data.id]; if (f) f(e.data); }; w.onerror = () => { w = null; Object.keys(wait).forEach((k) => { const f = wait[k]; delete wait[k]; f(null); }); }; } catch (e) { w = null; }
  const local = (moves, lv) => { fall = fall || createChess(); fall.load(); moves.forEach((m) => fall.push(m)); return fall.think(lv); };
  HV.think = (moves, lv) => new Promise((r) => { if (!w) return setTimeout(() => r(local(moves, lv)), 30); const k = ++id; wait[k] = (d) => r(d || local(moves, lv)); w.postMessage({ id: k, moves, lv }); });
})();
