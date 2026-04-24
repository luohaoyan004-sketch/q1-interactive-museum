let algo = "postfix";

$$(".algo-tab").forEach(b =>
  b.addEventListener("click", () => {
    algo = b.dataset.algo;

    $$(".algo-tab").forEach(x => {
      x.classList.toggle("active", x === b);
    });

    renderAlgo();
  })
);

function renderAlgo() {
  if (algo === "postfix") renderPostfix();
  if (algo === "binary") renderBinary();
  if (algo === "hash") renderHash();
  if (algo === "insert") renderInsert();
}

/* =========================================================
   1. POSTFIX NOTATION
   ========================================================= */

function renderPostfix() {
  const tokens = "15 2 * 8 4 - 3 ^ +".split(" ");

  let stack = [];
  let i = 0;
  let finished = false;

  $("#algoContent").innerHTML = `
    <div class="two-col">
      <div>
        <h3>Token Conveyor Belt</h3>

        <div class="tokens" id="postTokens">
          ${tokens.map(t => `<button class="token">${t}</button>`).join("")}
        </div>

        <div class="btn-row">
          <button class="btn primary" id="postStep">Step</button>
          <button class="btn" id="postReset">Reset</button>
        </div>

        <div class="formula">
          number → push；operator → pop b → pop a → calculate a operator b → push result
        </div>

        <div class="summary">
          注意：先弹出的是右操作数 b，后弹出的是左操作数 a。  
          所以减法、除法、幂运算的顺序不能反。
        </div>
      </div>

      <div>
        <h3>Stack</h3>
        <div class="stackbox" id="postStack"></div>
        <div class="summary" id="postLog">
          后缀表达式不需要括号和优先级，stack 会自动保存计算顺序。
        </div>
      </div>
    </div>
  `;

  function draw() {
    $$("#postTokens .token").forEach((b, idx) => {
      b.classList.toggle("used", idx < i);
      b.classList.toggle("active", idx === i && !finished);
    });

    $("#postStack").innerHTML = stack
      .map(v => `<div class="stackitem">${fmt(v, 3)}</div>`)
      .join("");
  }

  function step() {
    if (finished) {
      $("#postLog").textContent = `计算已经完成，最终结果是 ${fmt(stack[0], 3)}。`;
      return;
    }

    if (i >= tokens.length) {
      finished = true;
      $("#postLog").textContent = `计算完成，最终结果是 ${fmt(stack[0], 3)}。`;
      draw();
      return;
    }

    const t = tokens[i++];

    if (!"+-*/^".includes(t)) {
      stack.push(+t);
      $("#postLog").textContent = `遇到数字 ${t}：直接 push 到 stack。`;
    } else {
      const b = stack.pop();
      const a = stack.pop();

      let r;

      if (t === "+") r = a + b;
      else if (t === "-") r = a - b;
      else if (t === "*") r = a * b;
      else if (t === "/") r = a / b;
      else r = a ** b;

      stack.push(r);

      $("#postLog").textContent =
        `遇到运算符 ${t}：先 pop 出 b=${fmt(b, 3)}，再 pop 出 a=${fmt(a, 3)}，计算 a ${t} b = ${fmt(r, 3)}，再 push 结果。`;
    }

    if (i >= tokens.length) {
      finished = true;
    }

    draw();
  }

  $("#postStep").addEventListener("click", step);
  $("#postReset").addEventListener("click", renderPostfix);

  draw();
}

/* =========================================================
   2. BINARY SEARCH
   ========================================================= */

function renderBinary() {
  const arr = [2, 5, 8, 12, 18, 23, 31, 44, 57];

  let lo = 0;
  let hi = arr.length - 1;
  let found = false;
  let failed = false;
  let foundIndex = -1;
  let lastMid = Math.floor((lo + hi) / 2);

  $("#algoContent").innerHTML = `
    <div class="two-col">
      <div>
        <label>Target</label>
        <input id="binTar" value="23" type="number">

        <div class="btn-row">
          <button class="btn primary" id="binStep">Step</button>
          <button class="btn" id="binReset">Reset</button>
        </div>

        <div class="formula">
          mid = floor((lo + hi) / 2)
        </div>

        <div class="summary" id="binLog">
          每一步检查 mid。如果 target 更小，就丢掉右半边；如果 target 更大，就丢掉左半边。
        </div>
      </div>

      <div>
        <h3>Sorted Array</h3>
        <div id="binArr"></div>
        <div class="stats two" id="binStats"></div>
      </div>
    </div>
  `;

  function draw() {
    const target = +$("#binTar").value;

    if (lo <= hi && !found && !failed) {
      lastMid = Math.floor((lo + hi) / 2);
    }

    $("#binArr").innerHTML = arr
      .map((v, i) => {
        const outside = i < lo || i > hi;
        const isMid = i === lastMid && !failed;
        const isFound = i === foundIndex;

        return `
          <span class="array-cell 
            ${outside ? "gone" : ""} 
            ${isMid ? "active" : ""} 
            ${isFound ? "good" : ""}">
            ${v}
          </span>
        `;
      })
      .join("");

    const space = failed || lo > hi ? 0 : Math.max(0, hi - lo + 1);

    let status = "searching";
    if (found) status = "found";
    if (failed || lo > hi) status = "not found";

    $("#binStats").innerHTML = `
      <div class="stat">
        <small>search space</small>
        <b>${space}</b>
      </div>

      <div class="stat">
        <small>mid</small>
        <b>${arr[lastMid] ?? "-"}</b>
      </div>

      <div class="stat">
        <small>lo / hi</small>
        <b>${lo} / ${hi}</b>
      </div>

      <div class="stat">
        <small>status</small>
        <b>${status}</b>
      </div>
    `;
  }

  function resetSearchOnly() {
    lo = 0;
    hi = arr.length - 1;
    found = false;
    failed = false;
    foundIndex = -1;
    lastMid = Math.floor((lo + hi) / 2);

    $("#binLog").textContent =
      "目标值改变后，搜索状态已重置。点击 Step 从完整数组重新开始。";

    draw();
  }

  function step() {
    const target = +$("#binTar").value;

    if (found) {
      $("#binLog").textContent =
        `已经找到 target=${target}，位置是 index ${foundIndex}。`;
      return;
    }

    if (failed || lo > hi) {
      failed = true;
      $("#binLog").textContent =
        `搜索区间已经为空，target=${target} 不在数组中。`;
      draw();
      return;
    }

    const mid = Math.floor((lo + hi) / 2);
    lastMid = mid;

    if (arr[mid] === target) {
      found = true;
      foundIndex = mid;

      $("#binLog").textContent =
        `arr[mid] = ${arr[mid]}，正好等于 target=${target}，搜索成功。`;

      if (typeof toast === "function") toast("Target found.");
    } else if (target < arr[mid]) {
      hi = mid - 1;

      $("#binLog").textContent =
        `target=${target} 小于 arr[mid]=${arr[mid]}，所以丢掉右半边，更新 hi = ${hi}。`;
    } else {
      lo = mid + 1;

      $("#binLog").textContent =
        `target=${target} 大于 arr[mid]=${arr[mid]}，所以丢掉左半边，更新 lo = ${lo}。`;
    }

    if (!found && lo > hi) {
      failed = true;
      $("#binLog").textContent =
        `搜索区间已经被缩小为空，target=${target} 不在数组中。`;
    }

    draw();
  }

  $("#binStep").addEventListener("click", step);
  $("#binReset").addEventListener("click", renderBinary);
  $("#binTar").addEventListener("input", resetSearchOnly);

  draw();
}

/* =========================================================
   3. HASH TABLE
   ========================================================= */

function renderHash() {
  let size = 8;
  let table = Array.from({ length: size }, () => []);

  $("#algoContent").innerHTML = `
    <div class="two-col">
      <div>
        <label>Key</label>
        <input id="hashKey" value="23" type="number">

        <label>Table size</label>
        <input id="hashSize" value="8" min="3" max="12" type="number">

        <div class="btn-row">
          <button class="btn primary" id="hashInsert">Insert</button>
          <button class="btn" id="hashReset">Reset</button>
        </div>

        <div class="formula">
          index = key mod table_size
        </div>

        <div class="summary">
          Hash table 把 key 映射到 bucket。不同 key 可能得到同一个 index，这就叫 collision。
        </div>
      </div>

      <div>
        <h3>Buckets</h3>
        <div class="bucket-grid" id="bucketGrid"></div>
        <div class="summary" id="hashLog">
          输入 key 后点击 Insert，观察 key 会落入哪个 bucket。
        </div>
      </div>
    </div>
  `;

  function normalizeSize(v) {
    let n = Number(v);

    if (!Number.isFinite(n)) n = 8;

    n = Math.round(n);
    n = clamp(n, 3, 12);

    return n;
  }

  function draw(shake = -1) {
    $("#bucketGrid").style.gridTemplateColumns = `repeat(${size}, 1fr)`;

    $("#bucketGrid").innerHTML = table
      .map((bucket, i) => {
        return `
          <div class="bucket ${i === shake ? "shake" : ""}">
            <b>${i}</b>
            ${bucket.map(x => `<span class="item">${x}</span>`).join("")}
          </div>
        `;
      })
      .join("");
  }

  function insert() {
    const newSize = normalizeSize($("#hashSize").value);
    $("#hashSize").value = newSize;

    if (newSize !== size) {
      size = newSize;
      table = Array.from({ length: size }, () => []);

      $("#hashLog").textContent =
        `Table size 改成 ${size}，表已重建。之前插入的 key 会被清空。`;
    }

    const k = Number($("#hashKey").value);

    if (!Number.isFinite(k)) {
      $("#hashLog").textContent = "请输入一个有效数字 key。";
      draw();
      return;
    }

    const idx = ((k % size) + size) % size;
    const collision = table[idx].length > 0;

    table[idx].push(k);

    if (collision) {
      $("#hashLog").textContent =
        `${k} mod ${size} = ${idx}。这个 bucket 里已经有 key，所以发生 collision。`;
    } else {
      $("#hashLog").textContent =
        `${k} mod ${size} = ${idx}。这个 key 被放入 bucket ${idx}。`;
    }

    draw(idx);
  }

  $("#hashInsert").addEventListener("click", insert);
  $("#hashReset").addEventListener("click", renderHash);

  $("#hashSize").addEventListener("input", () => {
    const newSize = normalizeSize($("#hashSize").value);
    $("#hashSize").value = newSize;
  });

  draw();
}

/* =========================================================
   4. INSERTION SORT
   ========================================================= */

function renderInsert() {
  let arr = [9, 4, 7, 3, 8, 2];

  /*
    phase:
    pick    = 取出当前 key
    compare = 比较 arr[j] 和 key
    shift   = 如果 arr[j] > key，把 arr[j] 右移
    insert  = 把 key 插入空位
    done    = 排序完成
  */
  let i = 1;
  let j = 0;
  let key = null;
  let phase = "pick";
  let comparingIndex = -1;
  let emptyIndex = -1;

  $("#algoContent").innerHTML = `
    <div class="two-col">
      <div>
        <div class="btn-row">
          <button class="btn primary" id="insStep">Step</button>
          <button class="btn" id="insReset">Reset</button>
        </div>

        <div class="formula">
          while j ≥ 0 and arr[j] > key: arr[j+1] = arr[j]
        </div>

        <div class="summary" id="insLog">
          插入排序像整理扑克牌：左边是 sorted region，右边是 unsorted region。
        </div>
      </div>

      <div>
        <h3>Cards</h3>
        <div id="insArr"></div>
        <div class="stats two" id="insStats"></div>
      </div>
    </div>
  `;

  function draw() {
    $("#insArr").innerHTML = arr
      .map((v, idx) => {
        const sorted = idx < i;
        const active = idx === i && phase === "pick";
        const comparing = idx === comparingIndex;
        const empty = idx === emptyIndex;

        let label = v;

        if (empty) {
          label = "□";
        }

        return `
          <span class="array-cell 
            ${sorted ? "good" : ""} 
            ${active ? "active" : ""} 
            ${comparing ? "active" : ""}">
            ${label}
          </span>
        `;
      })
      .join("");

    let status = phase;

    if (phase === "done") {
      status = "sorted";
    }

    $("#insStats").innerHTML = `
      <div class="stat">
        <small>sorted region</small>
        <b>${Math.min(i, arr.length)} / ${arr.length}</b>
      </div>

      <div class="stat">
        <small>key</small>
        <b>${key === null ? "-" : key}</b>
      </div>

      <div class="stat">
        <small>compare index</small>
        <b>${comparingIndex === -1 ? "-" : comparingIndex}</b>
      </div>

      <div class="stat">
        <small>status</small>
        <b>${status}</b>
      </div>
    `;
  }

  function step() {
    if (phase === "done") {
      $("#insLog").textContent = "排序已经完成。左边整个数组都变成 sorted region。";
      draw();
      return;
    }

    if (i >= arr.length) {
      phase = "done";
      comparingIndex = -1;
      emptyIndex = -1;
      key = null;

      $("#insLog").textContent = "排序完成。";
      draw();
      return;
    }

    if (phase === "pick") {
      key = arr[i];
      j = i - 1;
      comparingIndex = j;
      emptyIndex = i;
      phase = "compare";

      $("#insLog").textContent =
        `取出 key=${key}。现在从左边 sorted region 的最后一个元素 arr[${j}] 开始比较。`;

      draw();
      return;
    }

    if (phase === "compare") {
      if (j >= 0 && arr[j] > key) {
        comparingIndex = j;
        phase = "shift";

        $("#insLog").textContent =
          `比较 arr[${j}]=${arr[j]} 和 key=${key}。因为 ${arr[j]} > ${key}，所以 arr[${j}] 要右移。`;

        draw();
        return;
      }

      phase = "insert";
      comparingIndex = j;

      if (j >= 0) {
        $("#insLog").textContent =
          `比较 arr[${j}]=${arr[j]} 和 key=${key}。因为 ${arr[j]} ≤ ${key}，停止右移，准备插入 key。`;
      } else {
        $("#insLog").textContent =
          `已经比较到数组最左边，准备把 key=${key} 插入最前面。`;
      }

      draw();
      return;
    }

    if (phase === "shift") {
      arr[j + 1] = arr[j];
      emptyIndex = j;
      j--;
      comparingIndex = j;
      phase = "compare";

      $("#insLog").textContent =
        `右移完成：把元素移动到右边，空位向左移动。继续比较下一个元素。`;

      draw();
      return;
    }

    if (phase === "insert") {
      arr[j + 1] = key;

      $("#insLog").textContent =
        `把 key=${key} 插入 index ${j + 1}。这一轮结束，sorted region 扩大一格。`;

      i++;
      key = null;
      comparingIndex = -1;
      emptyIndex = -1;

      if (i >= arr.length) {
        phase = "done";
      } else {
        phase = "pick";
      }

      draw();
      return;
    }
  }

  $("#insStep").addEventListener("click", step);
  $("#insReset").addEventListener("click", renderInsert);

  draw();
}

renderAlgo();