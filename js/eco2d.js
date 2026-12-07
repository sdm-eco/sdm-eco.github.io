// 그림(2D)으로 보여 주는 체험 장면 장치
// 3D 장면(eco3d.js createView)과 같은 약속을 지켜 체험 창의 단계 버튼·자동 진행·효과음이 그대로 동작함
//  - def.kind === "2d", def.states / def.moves: 3D 장면과 같은 형식(단계별 값, 단계로 넘어갈 때 움직이는 값과 시간)
//  - def.images: { 이름: 주소 } — 장면을 만들기 전에 모두 불러옴
//  - def.draw(ctx, v, s): 그리는 일은 장면 파일이 맡음. s = { img, dt, t, mem, side }, 좌표는 아래 설계 크기(W×H) 기준
//    s.side: 설계 폭(0~W) 바깥으로 양옆에 더 보이는 폭. 가로로 긴 칸(창 폭 701~1200px)은 설계 x 1340쯤까지 보여,
//    화면 밖에서 들어오는 것(수거함 · 수도꼭지 · 트럭)은 대기 자리에 이 값을 더해야 화면 안에서 불쑥 나타나지 않음
//  - 돌려주는 view: goTo(n, instant), busy(), destroy() — eco3d.js의 initLab이 쓰는 것과 같음
// 3D와 달리 Three.js·WebGL이 필요 없어 빨리 뜨고, 드래그 회전은 없음
import { marksReady } from "./eco2d-util.js?v=20261207a";
const W = 820, H = 760; // 설계 크기: 장면은 이 안에 그리고, 화면 칸에 맞춰 비율을 지켜 줄이거나 늘림 (아래쪽 맞춤)
const motion = matchMedia("(prefers-reduced-motion: reduce)"); // 방문 중에 설정을 바꿔도 따르도록 그때그때 읽음

function loadImages(map) {
  const out = {};
  return Promise.all(Object.keys(map).map(function (k) {
    return new Promise(function (ok, fail) {
      const im = new Image();
      im.onload = function () { out[k] = im; ok(); };
      im.onerror = function () { fail(new Error("그림을 불러오지 못함: " + map[k])); };
      im.src = map[k];
    });
  })).then(function () { return out; });
}

export async function create2DView(stage, canvas, def, opts) {
  // 장면 그림과 수거함 이름표의 공식 도안을 모두 받은 뒤 시작(도안은 eco2d-util.js가 미리 받기 시작함)
  const img = (await Promise.all([loadImages(def.images), marksReady]))[0];
  const ctx = canvas.getContext("2d");
  const states = def.states, moves = def.moves;
  // 단계 진행 (eco3d.js createView와 같은 방식): 값을 차례로 0~1 사이에서 직선으로 바꾸고 부드럽게 보이는 처리는 장면이 맡음
  // $sound: 체험 창에서만 효과음, $k0·$p0: 이번 그림 직전 진행 상태(효과음 순간 판단용, eco3d-sound.js hit)
  const v = Object.assign({ $key: null, $p: 0, $k0: null, $p0: 0, $sound: !!opts.interactive }, states[0]);
  const mem = {}; // 장면이 그림 사이에 기억할 것(물방울 등)
  let shown = 0, active = null;
  const queue = [];
  // 그 단계의 완성 모습으로 곧장 바꿈(남은 움직임·물방울 등은 버림)
  function snap(n) {
    queue.length = 0;
    active = null;
    // $k0 · $p0(직전 그림의 진행 상태)도 지움: 남겨 두면 그리기가 멈춘 동안(그림이 화면 밖) 끊긴 움직임의 값이 그대로 남아,
    //   그 뒤 그릴 때마다 hit()이 같은 순간을 또 지났다고 보고 지나간 효과음이 다시 남
    Object.assign(v, states[n], { $key: null, $p: 0, $k0: null, $p0: 0 });
    for (const k in mem) delete mem[k];
    shown = n;
  }
  function goTo(n, instant) {
    if (instant || motion.matches || n < shown) { snap(n); return; }
    // 여러 단계를 건너뛰면(예: 1단계에서 3단계를 누름) 바로 앞 단계(2단계) 모습으로 곧장 바꾸고 마지막 단계(2→3) 움직임만 보여 줌
    //   (구청 요청: 예전에는 1→2, 2→3 움직임을 차례로 모두 보여 줌). 한 단계씩 넘어가면(자동 진행·다음 단계 버튼) 지금처럼 이어서 움직임
    if (n > shown + 1) snap(n - 1);
    for (let s = shown + 1; s <= n; s++) {
      moves[s].forEach(function (m) { queue.push({ key: m[0], from: states[s - 1][m[0]], to: states[s][m[0]], dur: m[1], t: 0 }); });
    }
    shown = Math.max(shown, n);
  }
  function runTweens(dt) {
    if (!active) active = queue.shift() || null;
    if (!active) return;
    active.t += dt;
    const p = Math.min(1, active.t / active.dur);
    v[active.key] = active.from + (active.to - active.from) * p;
    v.$key = active.key;
    v.$p = p;
    if (p >= 1) { v.$key = null; v.$p = 0; active = null; }
  }

  // 화면 크기: 칸 크기 × 화면 배율로 캔버스를 맞추고, 설계 크기를 비율 지켜 넣음(가로 가운데, 아래쪽 맞춤)
  let scale = 1, ox = 0, oy = 0, dpr = 1;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(w / W, h / H) * (opts.zoom || 1);
    ox = (w - W * scale) / 2;
    oy = h - H * scale - h * 0.04;
    redraw();
  }
  let t = 0;
  function draw(dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    def.draw(ctx, v, { img: img, dt: dt, t: t, mem: mem, W: W, H: H, side: Math.max(0, ox / scale) });
  }
  // 움직임 없이 지금 모습만 다시 그림(크기 · 언어가 바뀌었을 때, 멈춘 채로 단계를 바꿨을 때).
  //   update()를 거치지 않는 그림에는 '방금 지난 순간'이 없어야 하므로 직전 진행 상태를 지금과 같게 맞춘 뒤 그림(효과음이 다시 나지 않게)
  function redraw() { v.$k0 = v.$key; v.$p0 = v.$p; draw(0); }
  function update(dt) {
    v.$k0 = v.$key;
    v.$p0 = v.$p;
    runTweens(dt);
    t += dt;
    draw(dt);
  }

  // 화면에 보이고 움직일 것이 있을 때만 그림: 단계 움직임과 남은 물방울 등이 끝나고 잠깐(SETTLE초) 지나면 멈추고,
  //   단계를 바꾸거나 다시 보이면 다시 시작. 크기·언어가 바뀌면 멈춘 채로 한 번 다시 그림
  //   (장면은 단계 움직임 동안에만 s.t로 흔들리므로 멈춘 장면은 늘 같은 그림)
  const SETTLE = 0.5;
  let visible = false, running = false, prev = 0, dead = false, idle = 0;
  function moving() {
    if (active || queue.length) return true;
    for (const k in mem) if (Array.isArray(mem[k]) && mem[k].length) return true; // 떨어지는 물방울·우유 방울
    return false;
  }
  function frame(now) {
    if (dead || !visible || document.hidden) { running = false; return; }
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    update(dt);
    idle = moving() ? 0 : idle + dt;
    if (idle > SETTLE) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function start() {
    idle = 0;
    if (dead || running || !visible || document.hidden) return;
    running = true;
    prev = performance.now();
    requestAnimationFrame(frame);
  }
  const sizer = new ResizeObserver(resize);
  sizer.observe(stage);
  const watcher = new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; start(); });
  watcher.observe(stage);
  document.addEventListener("visibilitychange", start);
  // 언어를 바꾸면(i18n.js가 <html lang>을 바꿈) 장면 속 글자도 새 언어로
  const langWatch = new MutationObserver(function () { if (!running) redraw(); });
  langWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  // 움직이는 중에 움직임 줄이기를 켜면 남은 움직임을 버리고 그 단계의 완성 모습으로
  function calm() { if (motion.matches && (active || queue.length)) { snap(shown); if (!running) redraw(); } }
  motion.addEventListener("change", calm);
  resize();

  return {
    goTo: function (n, instant) { goTo(n, instant); if (!running) redraw(); start(); },
    destroy: function () {
      dead = true;
      sizer.disconnect();
      watcher.disconnect();
      langWatch.disconnect();
      motion.removeEventListener("change", calm);
      document.removeEventListener("visibilitychange", start);
    },
    busy: function () {
      // 화면 밖이면(휴대폰에서 설명을 읽으려 내린 경우 등) 남은 움직임을 건너뛰고 그 단계의 완성 모습으로
      if (opts.interactive && (!visible || document.hidden) && (active || queue.length)) goTo(shown, true);
      return !!active || queue.length > 0;
    }
  };
}
