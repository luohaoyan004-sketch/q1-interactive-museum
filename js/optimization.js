let optState = {
  x: -2.6,
  y: -2,
  path: [[-2.6, -2]],
  temp: 1,
  interval: [-3, 3],
  qpts: [-2.4, 0, 2.2],
  qVertex: null,
  lastCandidate: null,
  accepted: null
};

function fopt(x, y) {
  return (
    2.8 * Math.exp(-((x - 1.6) ** 2 + (y - 1.1) ** 2) / 3) +
    2.0 * Math.exp(-((x + 1.5) ** 2 + (y + 1.3) ** 2) / 1.1) +
    0.35 * Math.sin(2 * x) * Math.cos(1.8 * y)
  );
}

function f1d(x) {
  return Math.sin(2 * x) + 0.5 * Math.cos(4 * x) - 0.13 * (x - 0.8) ** 2 + 2;
}

function gradOpt(x, y) {
  const e = 0.001;
  return {
    x: (fopt(x + e, y) - fopt(x - e, y)) / (2 * e),
    y: (fopt(x, y + e) - fopt(x, y - e)) / (2 * e)
  };
}

function optReset() {
  optState = {
    x: -2.6,
    y: -2,
    path: [[-2.6, -2]],
    temp: 1,
    interval: [-3, 3],
    qpts: [-2.4, 0, 2.2],
    qVertex: null,
    lastCandidate: null,
    accepted: null
  };

  if ($("#optMethod").value === "quad") {
    optState.qVertex = quadVertex(optState.qpts);
  }

  updateOpt();
}

function optStep() {
  const m = $("#optMethod").value;
  const scale = +$("#optScale").value;

  if (m === "ascent") {
    const g = gradOpt(optState.x, optState.y);
    const l = Math.hypot(g.x, g.y) || 1;

    optState.x = clamp(optState.x + 0.33 * scale * g.x / l, -3, 3);
    optState.y = clamp(optState.y + 0.33 * scale * g.y / l, -3, 3);

    optState.path.push([optState.x, optState.y]);
  }

  else if (m === "anneal") {
    const ang = Math.random() * Math.PI * 2;
    const step = 0.55 * scale * optState.temp;

    const nx = clamp(optState.x + Math.cos(ang) * step, -3, 3);
    const ny = clamp(optState.y + Math.sin(ang) * step, -3, 3);

    const old = fopt(optState.x, optState.y);
    const neu = fopt(nx, ny);

    const T = Math.max(0.05, optState.temp);
    const prob = Math.exp((neu - old) / T);

    const accept = neu > old || Math.random() < prob;

    optState.lastCandidate = [nx, ny];
    optState.accepted = accept;

    if (accept) {
      optState.x = nx;
      optState.y = ny;
      optState.path.push([nx, ny]);
    }

    optState.temp *= 0.92;
  }

  else if (m === "golden") {
    let [L, U] = optState.interval;

    const R = (Math.sqrt(5) - 1) / 2;

    /*
      正确的一维黄金分割内部点：
      xL 在左侧，xU 在右侧。
      对最大化问题：
      如果 f(xL) < f(xU)，说明右边更有希望，丢掉左段。
      如果 f(xL) >= f(xU)，说明左边更有希望，丢掉右段。
    */
    const xL = U - R * (U - L);
    const xU = L + R * (U - L);

    if (f1d(xL) < f1d(xU)) {
      L = xL;
    } else {
      U = xU;
    }

    optState.interval = [L, U];

    /*
      防止区间小到肉眼看不出变化。
      不是重置算法，而是视觉上保留一个最小可见宽度。
    */
    if (Math.abs(U - L) < 0.012) {
      const mid = (L + U) / 2;
      optState.interval = [mid - 0.006, mid + 0.006];
    }
  }

  else if (m === "quad") {
    let q = optState.qpts.slice().sort((a, b) => a - b);

    const x3 = quadVertex(q);
    optState.qVertex = x3;

    /*
      二次插值的核心：
      三个点拟合抛物线，得到顶点估计 x3。
      下一步保留“当前最好的三个点”，让采样点逐渐靠近峰值。
    */
    q.push(x3);

    q = q
      .filter(x => Number.isFinite(x))
      .map(x => clamp(x, -3, 3))
      .sort((a, b) => f1d(b) - f1d(a))
      .slice(0, 3)
      .sort((a, b) => a - b);

    if (q.length === 3) {
      optState.qpts = q;
    }

    optState.qVertex = quadVertex(optState.qpts);
  }

  updateOpt();
}

function quadVertex(points) {
  const q = points.slice().sort((a, b) => a - b);
  const [x0, x1, x2] = q;
  const [y0, y1, y2] = q.map(f1d);

  const num =
    y0 * (x1 * x1 - x2 * x2) +
    y1 * (x2 * x2 - x0 * x0) +
    y2 * (x0 * x0 - x1 * x1);

  const den =
    2 * (
      y0 * (x1 - x2) +
      y1 * (x2 - x0) +
      y2 * (x0 - x1)
    );

  if (Math.abs(den) < 1e-9) return x1;

  return clamp(num / den, -3, 3);
}

function updateOpt() {
  const m = $("#optMethod").value;
  const scale = +$("#optScale").value;

  $("#optScaleL").textContent = fmt(scale, 2);

  updateOptCards(m);

  const ctx = ctx2("optCanvas");
  clear(ctx);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = 60;

  if (m === "golden" || m === "quad") {
    draw1DOptimization(ctx, W, H, p, m);
    return;
  }

  draw2DOptimization(ctx, W, H, p, m);
}

function updateOptCards(m) {
  const title = $("#optVisualTitle");
  const mathNote = $("#optMathNote");
  const methodTitle = $("#optMethodTitle");
  const methodExplain = $("#optMethodExplain");
  const difference = $("#optDifference");
  const howToRead = $("#optHowToRead");

  if (m === "ascent") {
    title.textContent = "2D Contour View";

    mathNote.textContent =
      "最速上升法使用梯度 ∇f。梯度方向就是函数值上升最快的方向。";

    methodTitle.textContent = "最速上升法";

    methodExplain.textContent =
      "从当前点出发，计算梯度方向，然后沿着这个方向移动。它适合光滑曲面，但可能停在局部最优点。";

    difference.textContent =
      "这是二维优化方法，所以用等高线图最合适。点在平面上移动，颜色越亮通常表示函数值越高。";

    howToRead.textContent =
      "黄色点是当前位置，黄色箭头是梯度方向。绿色轨迹表示已经走过的路径。";
  }

  else if (m === "anneal") {
    title.textContent = "2D Probabilistic Search";

    mathNote.textContent =
      "模拟退火不是梯度法。它随机尝试候选点，并且有时会接受较差结果。";

    methodTitle.textContent = "模拟退火";

    methodExplain.textContent =
      "模拟退火会随机产生候选点。更好的点会被接受；较差的点也可能被接受，用来跳出局部最优。";

    difference.textContent =
      "它和最速上升法不同：最速上升法方向明确，而模拟退火带有随机性。温度越高，越愿意探索。";

    howToRead.textContent =
      "橙色点是当前位置。红色点是刚刚尝试的候选点。如果被接受，路径会移动过去；如果被拒绝，当前位置不变。";
  }

  else if (m === "golden") {
    title.textContent = "1D Golden Section Search";

    mathNote.textContent =
      "黄金分割法是一维区间搜索。它不断缩小 [L, U]，不是在二维地形上移动。";

    methodTitle.textContent = "黄金分割法";

    methodExplain.textContent =
      "在区间内部放两个点 xL 和 xU，比较它们的函数值，然后丢掉不可能包含最优点的一侧。";

    difference.textContent =
      "这个方法只适用于一维搜索，所以正确画法是一条函数曲线，而不是二维地形图。";

    howToRead.textContent =
      "黄色两端是当前搜索区间 [L, U]，紫色点是内部比较点。每点一步后，搜索区间会变窄。";
  }

  else if (m === "quad") {
    title.textContent = "1D Quadratic Interpolation";

    mathNote.textContent =
      "二次插值法用三个点拟合一条抛物线，再用抛物线顶点估计最优位置。";

    methodTitle.textContent = "二次插值法";

    methodExplain.textContent =
      "先取三个采样点，根据这三个点拟合一个二次函数。抛物线的顶点就是下一步的最优估计。";

    difference.textContent =
      "它也是一维方法。紫色点必须落在真实函数曲线上，虚线抛物线表示局部近似模型。";

    howToRead.textContent =
      "紫色点是三个采样点，紫色虚线是拟合抛物线，黄色点是抛物线顶点估计。";
  }
}

function draw1DOptimization(ctx, W, H, p, m) {
  const X = x => p + (x + 3) / 6 * (W - 2 * p);

  let yMin = Infinity;
  let yMax = -Infinity;

  for (let x = -3; x <= 3; x += 0.01) {
    const y = f1d(x);
    yMin = Math.min(yMin, y);
    yMax = Math.max(yMax, y);
  }

  yMin -= 0.25;
  yMax += 0.25;

  const Y = y => H - p - (y - yMin) / (yMax - yMin) * (H - 2 * p);

  grid(ctx, 60);

  drawFunctionCurve(ctx, X, Y);

  if (m === "golden") {
    drawGolden(ctx, X, Y, H, p);
  }

  if (m === "quad") {
    drawQuad(ctx, X, Y, H, p);
  }
}

function drawFunctionCurve(ctx, X, Y) {
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();

  for (let x = -3; x <= 3.001; x += 0.02) {
    const px = X(x);
    const py = Y(f1d(x));

    if (x <= -2.999) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }

  ctx.stroke();
}

function drawGolden(ctx, X, Y, H, p) {
  const [L, U] = optState.interval;
  const R = (Math.sqrt(5) - 1) / 2;

  const xL = U - R * (U - L);
  const xU = L + R * (U - L);

  const yL = f1d(L);
  const yU = f1d(U);
  const yxL = f1d(xL);
  const yxU = f1d(xU);

  line(ctx, X(L), Y(yL), X(U), Y(yU), "rgba(255,212,90,.35)", 8);

  line(ctx, X(L), p, X(L), H - p, "rgba(255,212,90,.45)", 2, [6, 6]);
  line(ctx, X(U), p, X(U), H - p, "rgba(255,212,90,.45)", 2, [6, 6]);

  line(ctx, X(xL), p, X(xL), H - p, "rgba(169,139,255,.45)", 1.5, [5, 5]);
  line(ctx, X(xU), p, X(xU), H - p, "rgba(169,139,255,.45)", 1.5, [5, 5]);

  circle(ctx, X(L), Y(yL), 8, "#ffd45a");
  circle(ctx, X(U), Y(yU), 8, "#ffd45a");

  circle(ctx, X(xL), Y(yxL), 9, "#a98bff");
  circle(ctx, X(xU), Y(yxU), 9, "#a98bff");

  text(ctx, `L=${fmt(L,2)}   U=${fmt(U,2)}`, p, 42, "#ffd45a", 16);
  text(ctx, `xL=${fmt(xL,2)}   xU=${fmt(xU,2)}`, p, 66, "#a98bff", 16);

  $("#optStats").innerHTML = `
    <div class="stat"><small>method</small><b>golden</b></div>
    <div class="stat"><small>interval width</small><b>${fmt(U - L, 4)}</b></div>
    <div class="stat"><small>best estimate</small><b>${fmt((L + U) / 2, 3)}</b></div>
    <div class="stat"><small>mode</small><b>1D</b></div>
  `;
}

function drawQuad(ctx, X, Y, H, p) {
  const pts = optState.qpts.slice().sort((a, b) => a - b);
  const xv = optState.qVertex ?? quadVertex(pts);

  drawFittedParabola(ctx, X, Y, pts);

  pts.forEach((x, i) => {
    const y = f1d(x);

    line(ctx, X(x), Y(y), X(x), H - p, "rgba(169,139,255,.45)", 1.5, [5, 5]);
    circle(ctx, X(x), Y(y), 9, "#a98bff");

    text(ctx, `x${i}`, X(x) - 8, Y(y) - 18, "#a98bff", 14);
  });

  line(ctx, X(xv), p, X(xv), H - p, "rgba(255,212,90,.65)", 2, [7, 7]);
  circle(ctx, X(xv), Y(f1d(xv)), 11, "#ffd45a");

  text(ctx, "三个点 → 拟合抛物线 → 顶点估计", p, 42, "#a98bff", 16);
  text(ctx, `vertex x=${fmt(xv, 3)}`, p, 66, "#ffd45a", 16);

  $("#optStats").innerHTML = `
    <div class="stat"><small>method</small><b>quad</b></div>
    <div class="stat"><small>vertex x</small><b>${fmt(xv, 4)}</b></div>
    <div class="stat"><small>f(vertex)</small><b>${fmt(f1d(xv), 4)}</b></div>
    <div class="stat"><small>mode</small><b>1D</b></div>
  `;
}

function drawFittedParabola(ctx, X, Y, pts) {
  const [x0, x1, x2] = pts;
  const y0 = f1d(x0);
  const y1 = f1d(x1);
  const y2 = f1d(x2);

  function L(x, xa, xb, xc) {
    return ((x - xb) * (x - xc)) / ((xa - xb) * (xa - xc));
  }

  function q(x) {
    return (
      y0 * L(x, x0, x1, x2) +
      y1 * L(x, x1, x0, x2) +
      y2 * L(x, x2, x0, x1)
    );
  }

  const left = Math.max(-3, Math.min(x0, x1, x2) - 0.6);
  const right = Math.min(3, Math.max(x0, x1, x2) + 0.6);

  ctx.save();
  ctx.strokeStyle = "rgba(169,139,255,.65)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();

  for (let x = left; x <= right; x += 0.02) {
    const px = X(x);
    const py = Y(q(x));

    if (x <= left + 0.001) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }

  ctx.stroke();
  ctx.restore();
}

function draw2DOptimization(ctx, W, H, p, m) {
  const X = x => p + (x + 3) / 6 * (W - 2 * p);
  const Y = y => H - p - (y + 3) / 6 * (H - 2 * p);

  grid(ctx, 60);

  for (let ix = 0; ix < 80; ix++) {
    for (let iy = 0; iy < 44; iy++) {
      const x = -3 + ix * 6 / 80;
      const y = -3 + iy * 6 / 44;
      const z = fopt(x, y);
      const alpha = clamp(z / 3.4, 0.05, 0.55);

      ctx.fillStyle = `rgba(76,198,255,${alpha})`;
      ctx.fillRect(X(x), Y(y), 7, 7);
    }
  }

  for (let i = 0; i < optState.path.length - 1; i++) {
    line(
      ctx,
      X(optState.path[i][0]),
      Y(optState.path[i][1]),
      X(optState.path[i + 1][0]),
      Y(optState.path[i + 1][1]),
      "#5ee38a",
      2
    );
  }

  if (m === "anneal" && optState.lastCandidate) {
    const [cx, cy] = optState.lastCandidate;
    const c = optState.accepted ? "#5ee38a" : "#ff6b91";

    line(
      ctx,
      X(optState.x),
      Y(optState.y),
      X(cx),
      Y(cy),
      c,
      2,
      [5, 5]
    );

    circle(ctx, X(cx), Y(cy), 8, c);
  }

  circle(
    ctx,
    X(optState.x),
    Y(optState.y),
    10,
    m === "anneal" ? "#ff9a57" : "#ffd45a"
  );

  if (m === "ascent") {
    const g = gradOpt(optState.x, optState.y);
    const l = Math.hypot(g.x, g.y) || 1;

    line(
      ctx,
      X(optState.x),
      Y(optState.y),
      X(optState.x + g.x / l * 0.65),
      Y(optState.y + g.y / l * 0.65),
      "#ffd45a",
      4
    );
  }

  $("#optStats").innerHTML = `
    <div class="stat"><small>x</small><b>${fmt(optState.x, 3)}</b></div>
    <div class="stat"><small>y</small><b>${fmt(optState.y, 3)}</b></div>
    <div class="stat"><small>f(x,y)</small><b>${fmt(fopt(optState.x, optState.y), 4)}</b></div>
    <div class="stat"><small>${m === "anneal" ? "temperature" : "mode"}</small><b>${m === "anneal" ? fmt(optState.temp, 3) : "2D"}</b></div>
  `;
}

$("#optStep").addEventListener("click", optStep);
$("#optReset").addEventListener("click", optReset);

$("#optScale").addEventListener("input", updateOpt);

/*
  切换方法时必须 reset。
  不然 golden 的 interval、quad 的 qpts、ascent 的 path 会互相残留，
  视觉上就会出现“下面在变，上面没关系”的错觉。
*/
$("#optMethod").addEventListener("change", optReset);

optReset();