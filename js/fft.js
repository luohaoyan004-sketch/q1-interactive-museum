/* =========================================================
   FFT Lab
   Fast Fourier Transform recursive split visualizer
   ========================================================= */

function nearestPowerOfTwo(n) {
  const value = Number(n);

  if (!Number.isFinite(value) || value < 2) return 2;

  const powers = [2, 4, 8, 16, 32, 64];

  let best = powers[0];

  for (const p of powers) {
    if (Math.abs(p - value) < Math.abs(best - value)) {
      best = p;
    }
  }

  return best;
}

function updateFFT() {
  let N = nearestPowerOfTwo(+$("#fftN").value);

  /*
    FFT radix-2 split 要求 N 是 2 的幂。
    如果用户输入了非 2 的幂，这里自动修正。
  */
  $("#fftN").value = N;

  let level = Math.round(+$("#fftLevel").value);
  const maxL = Math.log2(N);

  $("#fftLevel").max = maxL;

  level = clamp(level, 0, maxL);
  $("#fftLevel").value = level;
  $("#fftLevelL").textContent = level;

  const ctx = ctx2("fftCanvas");
  clear(ctx);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  grid(ctx, {
    padding: 58,
    step: 60,
    color: "rgba(160,180,220,.08)"
  });

  drawFFTTitle(ctx, N, level);
  drawFFTSplitTree(ctx, W, H, N, level, maxL);
  drawFFTCostChart(ctx, W, H, N);
  updateFFTStats(N, level);
}

function drawFFTTitle(ctx, N, level) {
  text(ctx, "FFT：把一个大 DFT 拆成 even / odd 两个小 DFT", 60, 42, "#ffd45a", 18);
  text(
    ctx,
    `当前 N = ${N}，展示到第 ${level} 层。每深入一层，问题数量翻倍，单个问题规模减半。`,
    60,
    68,
    "rgba(234,240,255,.72)",
    14
  );
}

function drawFFTSplitTree(ctx, W, H, N, level, maxL) {
  const top = 112;
  const bottom = Math.min(360, H - 150);
  const treeH = bottom - top;

  const levels = [];

  for (let l = 0; l <= level; l++) {
    const count = 2 ** l;
    const size = N / count;

    const y = top + (maxL === 0 ? 0 : l * treeH / maxL);

    const arr = [];

    for (let i = 0; i < count; i++) {
      arr.push({
        x: (i + 1) * W / (count + 1),
        y,
        size,
        index: i,
        label: buildFFTNodeLabel(l, i, size)
      });
    }

    levels.push(arr);
  }

  /*
    画连接线：
    左分支 = even
    右分支 = odd
  */
  for (let l = 0; l < levels.length - 1; l++) {
    levels[l].forEach((parent, i) => {
      const evenChild = levels[l + 1][2 * i];
      const oddChild = levels[l + 1][2 * i + 1];

      line(
        ctx,
        parent.x,
        parent.y + 23,
        evenChild.x,
        evenChild.y - 23,
        "rgba(76,198,255,.42)",
        2
      );

      line(
        ctx,
        parent.x,
        parent.y + 23,
        oddChild.x,
        oddChild.y - 23,
        "rgba(169,139,255,.42)",
        2
      );

      const midEvenX = (parent.x + evenChild.x) / 2;
      const midEvenY = (parent.y + evenChild.y) / 2;

      const midOddX = (parent.x + oddChild.x) / 2;
      const midOddY = (parent.y + oddChild.y) / 2;

      text(ctx, "even", midEvenX - 10, midEvenY - 4, "rgba(76,198,255,.75)", 11, "center");
      text(ctx, "odd", midOddX + 10, midOddY - 4, "rgba(169,139,255,.75)", 11, "center");
    });
  }

  /*
    画节点。
  */
  levels.forEach((lev, l) => {
    lev.forEach((nd, i) => {
      const isEvenBranch = i % 2 === 0;
      const color = l === 0
        ? "#ffd45a"
        : isEvenBranch
          ? "#4cc6ff"
          : "#a98bff";

      drawFFTNode(ctx, nd.x, nd.y, nd.size, nd.label, color);
    });

    /*
      左侧标注每层含义。
    */
    const count = 2 ** l;
    const size = N / count;

    text(
      ctx,
      `Level ${l}: ${count} group${count > 1 ? "s" : ""} × size ${size}`,
      58,
      lev[0].y + 5,
      "rgba(234,240,255,.62)",
      12
    );
  });

  if (level === maxL) {
    text(
      ctx,
      "最底层变成 size 1，递归分解结束，然后向上合并 butterfly。",
      60,
      bottom + 36,
      "rgba(94,227,138,.85)",
      14
    );
  } else {
    text(
      ctx,
      "点击 Next Split：继续把每个子问题拆成 even 和 odd。",
      60,
      bottom + 36,
      "rgba(234,240,255,.68)",
      14
    );
  }
}

function buildFFTNodeLabel(level, index, size) {
  if (level === 0) return `N=${size}`;

  if (level === 1) {
    return index === 0 ? `even\n${size}` : `odd\n${size}`;
  }

  return `N=${size}`;
}

function drawFFTNode(ctx, x, y, size, label, color) {
  const r = 25;

  circle(ctx, x, y, r, color, {
    shadow: 12,
    stroke: "rgba(255,255,255,.75)",
    strokeWidth: 1.5
  });

  const parts = String(label).split("\n");

  if (parts.length === 1) {
    text(ctx, parts[0], x, y + 5, "#061020", 13, "center", {
      weight: 700
    });
  } else {
    text(ctx, parts[0], x, y - 2, "#061020", 11, "center", {
      weight: 700
    });

    text(ctx, parts[1], x, y + 13, "#061020", 13, "center", {
      weight: 700
    });
  }
}

function drawFFTCostChart(ctx, W, H, N) {
  const dft = N * N;
  const fft = Math.round(N * Math.log2(N));

  const chartX = W - 280;
  const chartY = H - 72;
  const chartW = 210;
  const chartH = 120;

  const dftH = chartH;
  const fftH = Math.max(6, chartH * fft / dft);

  /*
    chart background
  */
  roundRectFill(
    ctx,
    chartX - 18,
    chartY - chartH - 28,
    chartW + 36,
    chartH + 66,
    18,
    "rgba(255,255,255,.045)"
  );

  roundRectStroke(
    ctx,
    chartX - 18,
    chartY - chartH - 28,
    chartW + 36,
    chartH + 66,
    18,
    "rgba(255,255,255,.12)",
    1
  );

  text(ctx, "计算量对比", chartX + chartW / 2, chartY - chartH - 8, "#ffd45a", 15, "center");

  /*
    DFT bar
  */
  rect(ctx, chartX + 18, chartY - dftH, 58, dftH, "rgba(255,110,134,.42)");
  roundRectStroke(ctx, chartX + 18, chartY - dftH, 58, dftH, 8, "rgba(255,110,134,.8)", 1);

  /*
    FFT bar
  */
  rect(ctx, chartX + 132, chartY - fftH, 58, fftH, "rgba(94,227,138,.50)");
  roundRectStroke(ctx, chartX + 132, chartY - fftH, 58, fftH, 8, "rgba(94,227,138,.85)", 1);

  text(ctx, "DFT", chartX + 47, chartY + 22, "#ffffff", 13, "center");
  text(ctx, "FFT", chartX + 161, chartY + 22, "#ffffff", 13, "center");

  text(ctx, `${dft}`, chartX + 47, chartY - dftH - 8, "#ff9aac", 12, "center");
  text(ctx, `${fft}`, chartX + 161, chartY - fftH - 8, "#9dffba", 12, "center");

  const speedup = dft / fft;

  text(
    ctx,
    `约快 ${fmt(speedup, 1)}×`,
    chartX + chartW / 2,
    chartY + 48,
    "rgba(234,240,255,.78)",
    13,
    "center"
  );
}

function updateFFTStats(N, level) {
  const dft = N * N;
  const fft = Math.round(N * Math.log2(N));
  const speedup = dft / fft;

  const groups = 2 ** level;
  const size = N / groups;

  $("#fftStats").innerHTML = `
    <div class="stat">
      <small>DFT cost</small>
      <b>${dft}</b>
    </div>

    <div class="stat">
      <small>FFT cost</small>
      <b>${fft}</b>
    </div>

    <div class="stat">
      <small>split level</small>
      <b>${level}</b>
    </div>

    <div class="stat">
      <small>groups × size</small>
      <b>${groups} × ${size}</b>
    </div>

    <div class="stat">
      <small>speedup</small>
      <b>${fmt(speedup, 2)}×</b>
    </div>
  `;
}

function fftNext() {
  let v = +$("#fftLevel").value;
  const max = +$("#fftLevel").max;

  $("#fftLevel").value = Math.min(max, v + 1);

  updateFFT();
}

function resetFFT() {
  $("#fftLevel").value = 0;
  updateFFT();
}

$("#fftNext").addEventListener("click", fftNext);

$("#fftReset").addEventListener("click", resetFFT);

$("#fftN").addEventListener("input", () => {
  /*
    N 改变时，重新从第 0 层开始展示，避免旧 split level 超过新 N 的最大层数。
  */
  $("#fftLevel").value = 0;
  updateFFT();
});

$("#fftLevel").addEventListener("input", updateFFT);

updateFFT();