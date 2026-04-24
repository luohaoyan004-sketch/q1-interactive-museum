/* =========================================================
   Floating Point Lab
   Sign / Exponent / Mantissa / Hidden Bit Visualizer
   ========================================================= */

let hiddenBit = true;

function binFrac(fr, max = 80) {
  let out = "";

  for (let i = 0; i < max; i++) {
    fr *= 2;

    if (fr >= 1) {
      out += "1";
      fr -= 1;
    } else {
      out += "0";
    }

    if (fr < 1e-15) break;
  }

  return out || "0";
}

function normalize(v) {
  if (v === 0) {
    return {
      int: "0",
      frac: "0",
      e: 0,
      bits: "",
      norm: "0"
    };
  }

  const ip = Math.floor(v);
  const fr = v - ip;
  const int = ip.toString(2);
  const frac = binFrac(fr);

  if (ip > 0) {
    return {
      int,
      frac,
      e: int.length - 1,
      bits: int.slice(1) + frac,
      norm: "1." + int.slice(1) + frac
    };
  }

  const k = frac.indexOf("1");

  if (k === -1) {
    return {
      int,
      frac,
      e: 0,
      bits: "",
      norm: "0"
    };
  }

  return {
    int,
    frac,
    e: -(k + 1),
    bits: frac.slice(k + 1),
    norm: "1." + frac.slice(k + 1)
  };
}

function bitsToFrac(bits) {
  let s = 0;

  [...bits].forEach((b, i) => {
    if (b === "1") {
      s += 2 ** (-(i + 1));
    }
  });

  return s;
}

function bitsToValue(bits) {
  let s = 0;

  [...bits].forEach((b, i) => {
    if (b === "1") {
      s += 2 ** (-i);
    }
  });

  return s;
}

/*
  返回：
  bits: 保留后的 mantissa bits
  carry: 是否发生类似 1.111... round -> 10.000... 的进位
*/
function roundMantissaBits(rawBits, n, mode) {
  rawBits = String(rawBits || "").padEnd(n + 2, "0");

  if (mode !== "round") {
    return {
      bits: rawBits.slice(0, n).padEnd(n, "0"),
      carry: false
    };
  }

  const keep = rawBits.slice(0, n).split("");
  const guard = rawBits[n];

  if (guard !== "1") {
    return {
      bits: keep.join("").padEnd(n, "0"),
      carry: false
    };
  }

  for (let i = n - 1; i >= 0; i--) {
    if (keep[i] === "0") {
      keep[i] = "1";

      return {
        bits: keep.join("").padEnd(n, "0"),
        carry: false
      };
    }

    keep[i] = "0";
  }

  return {
    bits: keep.join("").padEnd(n, "0"),
    carry: true
  };
}

function fpBinaryPreview(val, n) {
  if (val === 0) return "0.0";

  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
  const data = normalize(abs);

  return `${sign}${data.int}.${data.frac.slice(0, n)}${data.frac.length > n ? "..." : ""}`;
}

function updateFloating() {
  const val = parseFloat($("#fpVal").value || 0);

  const mant = Math.max(1, +$("#fpMant").value);
  const eb = Math.max(1, +$("#fpExp").value);
  const bias = +$("#fpBias").value;
  const mode = $("#fpRound").value;

  $("#fpMant").value = mant;
  $("#fpExp").value = eb;

  $("#fpMantL").textContent = mant;
  $("#fpExpL").textContent = eb;
  $("#fpBiasL").textContent = bias;

  const sign = val < 0 ? 1 : 0;
  const abs = Math.abs(val);
  const n = normalize(abs);

  const maxStoredExp = 2 ** eb - 1;
  let storedExp = n.e + bias;

  let status = "normal";
  let overflow = false;
  let underflow = false;

  if (abs === 0) {
    storedExp = 0;
    status = "zero";
  } else if (storedExp > maxStoredExp) {
    storedExp = maxStoredExp;
    overflow = true;
    status = "overflow";
  } else if (storedExp < 0) {
    storedExp = 0;
    underflow = true;
    status = "underflow";
  }

  /*
    hiddenBit = true:
      normalized number is 1.xxxx × 2^e
      stored mantissa only saves xxxx

    hiddenBit = false:
      mantissa field must store 1xxxx...
      so one bit is spent storing the leading 1
  */
  const rawMantissaBits = hiddenBit ? n.bits : "1" + n.bits;

  let rounded = roundMantissaBits(rawMantissaBits, mant, mode);
  let mBits = rounded.bits;

  /*
    Hidden-bit mode rounding overflow:
    1.111... round -> 10.000...
    Equivalent to mantissa = 1.000... and exponent + 1.
  */
  if (hiddenBit && rounded.carry && !overflow && !underflow && abs !== 0) {
    storedExp += 1;

    if (storedExp > maxStoredExp) {
      storedExp = maxStoredExp;
      overflow = true;
      status = "overflow";
    }

    mBits = "0".repeat(mant);
  }

  const expBits = storedExp
    .toString(2)
    .padStart(eb, "0")
    .slice(-eb);

  let M = 0;

  if (abs === 0 || underflow) {
    M = 0;
  } else if (overflow) {
    M = hiddenBit ? 1 + bitsToFrac("1".repeat(mant)) : bitsToValue("1".repeat(mant));
  } else if (hiddenBit) {
    M = 1 + bitsToFrac(mBits);
  } else {
    M = bitsToValue(mBits);
  }

  const rebuilt =
    abs === 0 || underflow
      ? 0
      : (sign ? -1 : 1) * M * 2 ** (storedExp - bias);

  const err = rebuilt - val;

  const ulp =
    abs === 0 || underflow
      ? 0
      : hiddenBit
        ? 2 ** (storedExp - bias - mant)
        : 2 ** (storedExp - bias - mant + 1);

  updateFloatingPipeline({
    val,
    sign,
    abs,
    n,
    mant,
    eb,
    bias,
    mode,
    storedExp,
    expBits,
    mBits,
    M,
    rebuilt,
    err,
    ulp,
    status,
    hiddenBit,
    overflow,
    underflow
  });

  drawFloatingCanvas(val, rebuilt, err, ulp, status);
}

function updateFloatingPipeline(data) {
  const {
    val,
    sign,
    n,
    bias,
    storedExp,
    expBits,
    mBits,
    M,
    rebuilt,
    err,
    ulp,
    status
  } = data;

  const signText = sign ? "negative → sign bit = 1" : "positive → sign bit = 0";

  const normalizedText =
    val === 0
      ? "0"
      : `${sign ? "-" : ""}${n.norm.slice(0, 22)}${n.norm.length > 22 ? "..." : ""} × 2^${n.e}`;

  $("#fpPipe").innerHTML = `
    <div class="pipe-box">
      <small>1. Decimal input</small>
      <b>${val}</b>
      <span>${signText}</span>
    </div>

    <div class="pipe-box">
      <small>2. Binary form</small>
      <b>${fpBinaryPreview(val, 20)}</b>
      <span>先转成二进制，再移动小数点。</span>
    </div>

    <div class="pipe-box">
      <small>3. Normalize</small>
      <b>${normalizedText}</b>
      <span>标准形式：±M × 2^E。</span>
    </div>

    <div class="pipe-box">
      <small>4. Stored exponent</small>
      <b>${n.e} + ${bias} = ${storedExp} = ${expBits}₂</b>
      <span>bias 用来把正负指数存成 unsigned bits。</span>
    </div>

    <div class="pipe-box">
      <small>5. Stored mantissa</small>
      <b>${mBits || "0"}</b>
      <span>${hiddenBit ? "hidden bit ON：leading 1 不存。" : "hidden bit OFF：leading 1 也要占 mantissa bit。"}</span>
    </div>

    <div class="pipe-box">
      <small>6. Rebuild</small>
      <b>${fmt(rebuilt, 9)}</b>
      <span>状态：${status}；M = ${fmt(M, 8)}</span>
    </div>
  `;

  $("#fpBits").innerHTML =
    `<span class="bit sign" title="sign">${sign}</span>` +
    [...expBits].map(b => `<span class="bit exp" title="exponent">${b}</span>`).join("") +
    [...mBits].map(b => `<span class="bit man" title="mantissa">${b}</span>`).join("");

  $("#fpStats").innerHTML = `
    <div class="stat">
      <small>actual exponent</small>
      <b>${n.e}</b>
    </div>

    <div class="stat">
      <small>stored exponent</small>
      <b>${storedExp}</b>
    </div>

    <div class="stat">
      <small>stored value</small>
      <b>${fmt(rebuilt, 8)}</b>
    </div>

    <div class="stat">
      <small>absolute error</small>
      <b>${fmt(Math.abs(err), 9)}</b>
    </div>

    <div class="stat">
      <small>signed error</small>
      <b>${fmt(err, 9)}</b>
    </div>

    <div class="stat">
      <small>ULP</small>
      <b>${fmt(ulp, 9)}</b>
    </div>
  `;
}

function drawFloatingCanvas(val, rebuilt, err, ulp, status) {
  const ctx = ctx2("fpCanvas");

  clear(ctx);
  grid(ctx, 50);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = 70;

  let min = Math.min(val, rebuilt) - 1;
  let max = Math.max(val, rebuilt) + 1;

  if (Math.abs(err) > 1) {
    min = Math.min(val, rebuilt) - Math.abs(err) * 0.25;
    max = Math.max(val, rebuilt) + Math.abs(err) * 0.25;
  }

  if (Math.abs(max - min) < 1e-9) {
    min -= 1;
    max += 1;
  }

  const X = x => p + ((x - min) / (max - min)) * (W - 2 * p);

  line(ctx, p, H / 2, W - p, H / 2, "rgba(160,180,220,.28)", 2);

  /*
    ULP window
  */
  if (ulp > 0 && Number.isFinite(ulp)) {
    const left = rebuilt - ulp / 2;
    const right = rebuilt + ulp / 2;

    line(ctx, X(left), H / 2 + 68, X(right), H / 2 + 68, "#ffd45a", 5);
    text(ctx, "1 ULP neighborhood", X(rebuilt), H / 2 + 95, "#ffd45a", 13, "center");
  }

  /*
    original and stored
  */
  circle(ctx, X(val), H / 2, 10, "#4cc6ff", {
    shadow: 12,
    stroke: "#ffffff",
    strokeWidth: 1.5
  });

  circle(ctx, X(rebuilt), H / 2 + 50, 10, "#ff6e86", {
    shadow: 12,
    stroke: "#ffffff",
    strokeWidth: 1.5
  });

  line(ctx, X(val), H / 2, X(rebuilt), H / 2 + 50, "#ff6e86", 3, [8, 6]);

  text(ctx, "Original", X(val), H / 2 - 18, "#4cc6ff", 15, "center");
  text(ctx, "Stored", X(rebuilt), H / 2 + 83, "#ff6e86", 15, "center");

  text(ctx, "Precision Lens：红色距离 = 浮点表示误差", p, 42, "#ffd45a", 16);

  text(ctx, `Original: ${fmt(val, 9)}`, p, 82, "#eaf0ff");
  text(ctx, `Stored:   ${fmt(rebuilt, 9)}`, p, 108, "#eaf0ff");
  text(ctx, `Error:    ${fmt(err, 9)}`, p, 134, "#ffb4c0");
  text(ctx, `Status:   ${status}`, p, 160, status === "normal" ? "#5ee38a" : "#ff6e86");

  if (status === "overflow") {
    text(ctx, "Overflow：exponent bits 不够，数值超出可表示范围。", p, 190, "#ff6e86", 14);
  }

  if (status === "underflow") {
    text(ctx, "Underflow：exponent 太小，在此简化模型中被压成 0。", p, 190, "#ff6e86", 14);
  }
}

function resetFloating() {
  $("#fpVal").value = -25.16;
  $("#fpMant").value = 12;
  $("#fpExp").value = 4;
  $("#fpBias").value = 7;
  $("#fpRound").value = "chop";

  hiddenBit = true;
  $("#fpHidden").textContent = "Hidden bit: ON";

  updateFloating();
}

["fpVal", "fpMant", "fpExp", "fpBias", "fpRound"].forEach(id => {
  $("#" + id).addEventListener("input", updateFloating);
});

$("#fpHidden").addEventListener("click", () => {
  hiddenBit = !hiddenBit;

  $("#fpHidden").textContent = hiddenBit
    ? "Hidden bit: ON"
    : "Hidden bit: OFF";

  updateFloating();

  toast(
    hiddenBit
      ? "Hidden bit ON：leading 1 不需要存，可以多保留一位精度。"
      : "Hidden bit OFF：leading 1 也要存，会占用 mantissa 位数。"
  );
});

$("#fpReset").addEventListener("click", resetFloating);

resetFloating();