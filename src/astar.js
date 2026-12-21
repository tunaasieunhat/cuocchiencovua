// A* pathfinding on a 4-connected tile grid (binary heap, Manhattan heuristic)
(function () {
  const BYC = (window.BYC = window.BYC || {});
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  BYC.astar = function (w, h, passable, sx, sy, gx, gy, costFn) {
    const N = w * h, start = sy * w + sx, goal = gy * w + gx;
    if (!passable(sx, sy) || !passable(gx, gy)) return null;
    const g = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heap = []; // [f, idx]
    const push = (f, i) => {
      heap.push([f, i]);
      let c = heap.length - 1;
      while (c > 0) {
        const p = (c - 1) >> 1;
        if (heap[p][0] <= heap[c][0]) break;
        [heap[p], heap[c]] = [heap[c], heap[p]];
        c = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let c = 0;
        for (;;) {
          const l = c * 2 + 1, r = l + 1;
          let m = c;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === c) break;
          [heap[m], heap[c]] = [heap[c], heap[m]];
          c = m;
        }
      }
      return top;
    };
    g[start] = 0;
    push(Math.abs(gx - sx) + Math.abs(gy - sy), start);
    while (heap.length) {
      const [, cur] = pop();
      if (cur === goal) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % w, cy = (cur / w) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || !passable(nx, ny)) continue;
        const ni = ny * w + nx;
        if (closed[ni]) continue;
        const ng = g[cur] + (costFn ? costFn(nx, ny) : 1);
        if (ng < g[ni]) {
          g[ni] = ng;
          came[ni] = cur;
          push(ng + Math.abs(gx - nx) + Math.abs(gy - ny), ni);
        }
      }
    }
    if (start !== goal && came[goal] < 0) return null;
    const path = [];
    for (let i = goal; i !== -1; i = i === start ? -1 : came[i]) path.push({ x: i % w, y: (i / w) | 0 });
    return path.reverse();
  };
})();
