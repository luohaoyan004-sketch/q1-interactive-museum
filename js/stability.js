/* =========================================================
   Stability Lab
   Ill-conditioning / Stability / Convergence Visualizer
   ========================================================= */

function stabStatus(amp) {
  if (amp < 1) return "stable";
  if (Math.abs(amp - 1) < 1e-9) return "neutral";
  return "unstable";
}

function stabColor(amp) {
  if (amp < 1) return "#5ee38a";
  if (Math.abs(amp - 1) < 1e-9) return "#ffd45a";
  return "#ff6e86";
}

function stabMessage(amp) {
  if (amp < 1) {
    return "stable：每一步误差都会缩小，算法不会放大扰动。";
  }

  if (Math.abs(amp - 1) < 1e-9) {
    return "neutral：误差大致保持不变，既不明显缩小，也不明显放大。";
  }

  return "unstable：每一步误差都会被放大，迭代越多误差越明显。";
}

function conditioningMessage(cond, pert, out) {
  if (cond < 10) {
    return `condition number 较小：输入扰动 ${fmt(pert, 3)} 只造成约 ${fmt(out, 3)} 的输出变化。`;
  }

  if (cond < 100) {
    return `condition number 中等：输入的小扰动会被明显放大，输出变化约为 ${fmt(out, 3)}。`;
  }

  return `ill-conditioned：问题本身很敏感，输入扰动会被放大很多倍，输出变化约为 ${fmt(out, 3)}。`;
}

function buildErrorHistory(initialError, amp, iterations) {
  const hist = [];
  let e = initialError;

  for (let i = 0; i <= iterations; i++) {
    hist.push(e);
    e *= amp;
  }

  return hist;
}

function updateStability() {
  const pert = +$("#stabPert").value;
  const cond = +$("#stabCond").value;
  const amp = +$("#stabAmp").value;
  const it = +$("#stabIter").value;

  $("#stabPertL").textContent = fmt(pert, 3);
  $("#stabCondL").textContent = fmt(cond, 0);
  $("#stabAmpL").textContent = fmt(amp, 2);
  $("#stabIterL").textContent = it;

  const out = pert * cond;

  $("#illIn").textContent = fmt(pert, 3);
  $("#illOut").textContent = fmt(out, 3);

  const hist = buildErrorHistory(0.08, amp, it);

  drawStabilityMain(hist, amp, pert, cond, out, it);
  drawStabilityMini(hist, amp);
  drawConvergenceMini(it, amp);

  updateStabilityStats({
    pert,
    cond,
    amp,
    it,
    out,
    hist
  });
}

/* =========================================================
   Main Canvas
   ========================================================= */

function drawStabilityMain(hist, amp, pert, cond, out, iterations) {
  const ctx = ctx2("stabCanvas");

  clear(ctx);
  grid(ctx, 55);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = 60;

  const maxIter = Math.max(1, Math.max(22, iterations));
  const maxAbs = Math.max(0.1, ...hist.map(v => Math.abs(v))) * 1.18;

  const X = i => p + i / maxIter * (W - 2 * p);
  const Y = y => H - p - y / maxAbs * (H - 2 * p);

  drawStabilityAxes(ctx, W, H, p, X, Y, maxIter, maxAbs);

  const color = stabColor(amp);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();

  hist.forEach((v, i) => {
    const px = X(i);
    const py = Y(v);

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });

  ctx.stroke();
  ctx.restore();

  hist.forEach((v, i) => {
    circle(ctx, X(i), Y(v), i === hist.length - 1 ? 7 : 4.5, color, {
      shadow: i === hist.length - 1 ? 12 : 4,
      stroke: "#061020",
      strokeWidth: 1
    });
  });

  text(ctx, stabMessage(amp), p, 42, color, 17);

  text(
    ctx,
    "stability 看的是：计算过程中误差是否被算法放大",
    p,
    68,
    "rgba(234,240,255,.72)",
    13
  );

  text(
    ctx,
    conditioningMessage(cond, pert, out),
    p,
    92,
    "rgba(255,212,90,.78)",
    13
  );

  drawConditioningGauge(ctx, W - 260, 42, cond);
}

function drawStabilityAxes(ctx, W, H, p, X, Y, maxIter, maxAbs) {
  line(ctx, p, H - p, W - p, H - p, "rgba(255,255,255,.18)", 1.5);
  line(ctx, p, p, p, H - p, "rgba(255,255,255,.18)", 1.5);

  const tickCount = 5;

  for (let i = 0; i <= tickCount; i++) {
    const k = Math.round(maxIter * i / tickCount);
    const x = X(k);

    line(ctx, x, H - p - 5, x, H - p + 5, "rgba(255,255,255,.22)", 1);
    text(ctx, k, x, H - p + 22, "rgba(234,240,255,.62)", 12, "center");
  }

  for (let i = 0; i <= 4; i++) {
    const yv = maxAbs * i / 4;
    const y = Y(yv);

    line(ctx, p - 5, y, p + 5, y, "rgba(255,255,255,.22)", 1);
    text(ctx, fmt(yv, 2), p - 12, y + 4, "rgba(234,240,255,.62)", 12, "right");
    line(ctx, p, y, W - p, y, "rgba(255,255,255,.055)", 1);
  }

  text(ctx, "iteration", W - p + 24, H - p + 4, "rgba(234,240,255,.72)", 13);
  text(ctx, "error", p - 6, p - 18, "rgba(234,240,255,.72)", 13, "center");
}

function drawConditioningGauge(ctx, x, y, cond) {
  const width = 190;
  const height = 16;

  roundRectFill(ctx, x, y, width, height, 8, "rgba(255,255,255,.08)");

  const t = clamp(Math.log10(Math.max(cond, 1)) / 3, 0, 1);
  const fillW = width * t;

  const color =
    cond < 10
      ? "#5ee38a"
      : cond < 100
        ? "#ffd45a"
        : "#ff6e86";

  roundRectFill(ctx, x, y, fillW, height, 8, color);

  text(ctx, "condition number", x, y - 8, "rgba(234,240,255,.68)", 12);
  text(ctx, fmt(cond, 0), x + width + 10, y + 13, color, 12);
}

/* =========================================================
   Mini Canvas 1: Error Bubble
   ========================================================= */

function drawStabilityMini(hist, amp) {
  const sm = ctx2("stabMini");

  clear(sm);

  const W = sm.canvas.width;
  const H = sm.canvas.height;

  const maxAbs = Math.max(0.1, ...hist.map(Math.abs));
  const color = amp < 1 ? "rgba(94,227,138,.76)" :
                Math.abs(amp - 1) < 1e-9 ? "rgba(255,212,90,.76)" :
                "rgba(255,110,134,.76)";

  text(sm, "error bubble", 14, 22, "rgba(234,240,255,.75)", 13);

  const startX = 25;
  const endX = W - 25;
  const y = H / 2 + 10;

  for (let i = 0; i < hist.length; i++) {
    const t = hist.length === 1 ? 0 : i / (hist.length - 1);
    const x = startX + t * (endX - startX);

    const r = clamp(4 + Math.abs(hist[i]) / maxAbs * 34, 4, 42);

    circle(sm, x, y, r, color, {
      shadow: 8,
      stroke: "rgba(255,255,255,.35)",
      strokeWidth: 1
    });
  }

  text(
    sm,
    amp < 1 ? "shrinks" : amp > 1 ? "grows" : "same size",
    W / 2,
    H - 14,
    stabColor(amp),
    13,
    "center"
  );
}

/* =========================================================
   Mini Canvas 2: Convergence Spiral
   ========================================================= */

function drawConvergenceMini(iterations, amp) {
  const cv = ctx2("convMini");

  clear(cv);

  const W = cv.canvas.width;
  const H = cv.canvas.height;

  const cx = W / 2;
  const cy = H / 2 + 5;

  text(cv, "convergence", 14, 22, "rgba(234,240,255,.75)", 13);

  circle(cv, cx, cy, 54, "rgba(76,198,255,.10)", {
    stroke: "rgba(76,198,255,.28)",
    strokeWidth: 1
  });

  circle(cv, cx, cy, 7, "#4cc6ff", {
    shadow: 10,
    stroke: "#ffffff",
    strokeWidth: 1
  });

  /*
    用 amp 影响收敛半径：
    amp < 1: 半径逐渐缩小
    amp >= 1: 半径不缩小甚至变大，表示不收敛
  */
  const shrink = amp < 1 ? 0.82 : amp === 1 ? 1 : 1.04;

  let rr = 90;

  for (let i = 0; i <= iterations; i++) {
    const angle = i * 0.75;

    const x = cx + rr * Math.cos(angle);
    const y = cy + rr * Math.sin(angle);

    circle(cv, x, y, 4.2, "#ffd45a");

    rr *= shrink;
  }

  text(
    cv,
    amp < 1 ? "towards target" : "not towards target",
    cx,
    H - 14,
    amp < 1 ? "#5ee38a" : "#ff6e86",
    13,
    "center"
  );
}

/* =========================================================
   Stats
   ========================================================= */

function updateStabilityStats(data) {
  const { pert, cond, amp, it, out, hist } = data;

  const finalError = hist[hist.length - 1];
  const status = stabStatus(amp);

  const see = $("#stabSee");
  if (see) {
    if (status === "stable") {
      see.textContent = "稳定性关注算法本身：如果每一步误差缩小，算法就是 stable。";
    } else if (status === "neutral") {
      see.textContent = "neutral 表示误差没有明显放大或缩小，长期表现取决于具体问题。";
    } else {
      see.textContent = "unstable 表示算法会放大误差，即使初始误差很小，迭代后也可能变大。";
    }
  }

  $("#stabStats").innerHTML = `
    <div class="stat">
      <small>input perturbation</small>
      <b>${fmt(pert, 4)}</b>
    </div>

    <div class="stat">
      <small>condition number</small>
      <b>${fmt(cond, 2)}</b>
    </div>

    <div class="stat">
      <small>output change</small>
      <b>${fmt(out, 4)}</b>
    </div>

    <div class="stat">
      <small>amplification / step</small>
      <b>${fmt(amp, 3)}</b>
    </div>

    <div class="stat">
      <small>final error</small>
      <b>${fmt(finalError, 6)}</b>
    </div>

    <div class="stat">
      <small>status</small>
      <b>${status}</b>
    </div>

    <div class="stat">
      <small>iterations</small>
      <b>${it}</b>
    </div>
  `;
}

/* =========================================================
   Events
   ========================================================= */

["stabPert", "stabCond", "stabAmp", "stabIter"].forEach(id => {
  $("#" + id).addEventListener("input", updateStability);
});

updateStability();