/* 첫 화면: 토끼의 왼쪽 눈으로 들어가 게임 영상에 도착한다. 좌표는 971×1024 기준(그림 파일은 2배 크기). */
(() => {
  const hero = document.querySelector('.stage'), cv = hero.querySelector('canvas'), video = hero.querySelector('video');
  const toggle = hero.querySelector('.toggle'), g = cv.getContext('2d'), bunny = new Image();
  const AT = '/assets/custom/';
  const SEA = '#2fd9cf', INK = '#30161e', FACE = '#fdfafd';
  const HOLD = .9, ZOOM = 3, SETTLE = .7, END = HOLD + ZOOM + SETTLE;
  const eye = { l: 286.7, r: 426.3, t: 495, b: 566.8 }, focus = [357, 523];
  const lid = new Path2D('M274.3 485H440.7C440.7 491.5 436.5 495.3 429 495.3H286C278.5 495.3 274.3 491.5 274.3 485Z');
  const ball = new Path2D('M286.7 494.6C286.7 543 304 566.8 344 566.8H369C409 566.8 426.3 543 426.3 494.6Z');
  const glint = new Path2D('M321.4 495.3H364C364 517.5 357.5 529 342.7 529C328 529 321.4 517.5 321.4 495.3Z');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, p) => a + (b - a) * p;
  const smooth = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
  let W, H, D, k0, k1, x0, y0;

  function measure() {
    W = hero.clientWidth; H = hero.clientHeight; D = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    k0 = Math.min(H * .84 / 1024, W * .96 / 971);
    k1 = Math.max(W / 2 / 44, H / 2 / 26);                 // 눈동자가 화면보다 커지는 배율
    x0 = (W - 971 * k0) / 2; y0 = H - 1018 * k0;
  }

  function draw(t) {
    const p = clamp((t - HOLD) / ZOOM), e = .12 * p + .88 * p ** 2.3, k = k0 * (k1 / k0) ** e;
    const c = smooth(p * 1.25), fx = mix(x0 + focus[0] * k0, W / 2, c), fy = mix(y0 + focus[1] * k0, H / 2, c);
    const a = -.2 * Math.sin(Math.PI * smooth(p)) * p;      // 빨려 들며 살짝 비틀렸다 돌아온다
    const see = smooth((t - HOLD * .7) / 1.1);
    const cos = Math.cos(a) * k, sin = Math.sin(a) * k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = SEA; g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(cos * D, sin * D, -sin * D, cos * D, (fx - focus[0] * cos + focus[1] * sin) * D, (fy - focus[0] * sin - focus[1] * cos) * D);
    g.imageSmoothingQuality = 'high'; g.drawImage(bunny, 0, 0, 971, 1024);
    g.strokeStyle = FACE; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(ball); g.stroke(lid);
    g.fillStyle = INK; g.fill(ball); g.fill(lid);
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = see; g.fill(ball); g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1 - smooth((p - .3) / .3); g.fillStyle = '#fffaf0'; g.fill(glint);
    g.globalAlpha = 1; g.fillStyle = INK; g.fill(lid);
    // 영상은 눈구멍에서 보이는 만큼만 덮는다. 구멍이 화면보다 커지면 저절로 전체 화면이 된다.
    let L = 1e9, R = -1e9, T = 1e9, B = -1e9;
    for (const [x, y] of [[eye.l, eye.t], [eye.r, eye.t], [eye.l, eye.b], [eye.r, eye.b]]) {
      const X = fx + (x - focus[0]) * cos - (y - focus[1]) * sin, Y = fy + (x - focus[0]) * sin + (y - focus[1]) * cos;
      L = Math.min(L, X); R = Math.max(R, X); T = Math.min(T, Y); B = Math.max(B, Y);
    }
    L = clamp(L, 0, W); R = clamp(R, 0, W); T = clamp(T, 0, H); B = clamp(B, 0, H);
    const push = 1.02 + .33 * smooth(p) * (1 - smooth((t - HOLD - ZOOM * .93) / (SETTLE + ZOOM * .07)));
    const s = Math.max((R - L) / W, (B - T) / H) * push;
    video.style.transform = `translate(${(L + R) / 2 - W / 2}px,${(T + B) / 2 - H / 2}px) scale(${s})`;
    hero.classList.toggle('zoom', p > .02 && p < 1);
    cv.style.visibility = p >= 1 ? 'hidden' : 'visible';
  }

  function arrive() { video.style.transform = ''; cv.remove(); hero.classList.remove('zoom'); hero.classList.add('in'); removeEventListener('resize', onResize); }
  let t = 0, last = 0, rate = 1;
  const onResize = () => { measure(); draw(t); };
  function tick(now) {
    t += Math.min(.05, (now - last) / 1000) * rate; last = now;
    if (t >= HOLD + ZOOM) hero.classList.add('in');
    if (t >= END) return arrive();
    draw(t); requestAnimationFrame(tick);
  }
  const hurry = () => { rate = 4; };

  toggle.addEventListener('click', () => { video.paused ? video.play() : video.pause(); });
  const sync = () => { toggle.setAttribute('aria-label', video.paused ? toggle.dataset.play : toggle.dataset.pause); toggle.classList.toggle('paused', video.paused); };
  video.addEventListener('play', sync); video.addEventListener('pause', sync);

  const tall = matchMedia('(max-aspect-ratio: 4/5)').matches ? 'p' : 'w';
  video.poster = `${AT}play-${tall}.webp`; video.src = `${AT}play-${tall}.mp4`;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { sync(); return arrive(); }
  const ready = new Promise((r) => { video.addEventListener('canplay', r, { once: true }); setTimeout(r, 2500); });
  bunny.src = AT + 'bunny.webp';
  bunny.decode().then(() => {
    measure(); draw(0); addEventListener('resize', onResize); hero.classList.add('drawn');
    return ready;
  }).then(() => {
    video.play().catch(() => {});
    for (const n of ['wheel', 'touchmove', 'keydown']) addEventListener(n, hurry, { once: true, passive: true });
    last = performance.now(); requestAnimationFrame(tick);
  }, () => { video.play().catch(() => {}); arrive(); });
})();
