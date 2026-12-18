// The 404 page's toy: drag the plug into the outlet, dolphins leap out of the router to say goodbye, and it
// sends you somewhere at random: a project's home page, or a blog post or research page on the maker's site. Nothing on the page says so: it is there to be found.
// Everything is drawn in the page's SVG; this only moves the plug and redraws the cord.
(() => {
  const svg = document.querySelector(".unplugged svg");
  if (!svg) return;
  const plug = svg.querySelector(".plug");
  const cord = svg.querySelector(".cord");
  const say = document.querySelector(".unplugged .say");
  const pod = svg.querySelector(".pod");
  const halo = svg.querySelector(".halo");
  // Lists of pages, one per kind (the 404 page writes them at build time: src/data/destinations.ts).
  const KINDS = JSON.parse(svg.dataset.pages || "[]");
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const somewhere = () => (KINDS.length ? any(any(KINDS)) : "/");
  const PORT = { x: 262, y: 188 }; // where the cord leaves the router
  const SOCKETS = [{ x: 572, y: 152 }, { x: 572, y: 202 }]; // either one works
  const HALF = 27; // half the plug's width: the cord joins its left edge
  const FLOOR = 250;
  const REACH = 400; // cord length
  const SNAP = 44;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let at = { x: 372, y: FLOOR };
  let grab = null;
  let done = false;
  let falling = 0;

  const draw = () => {
    plug.setAttribute("transform", `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`);
    const end = { x: at.x - HALF, y: at.y };
    const d = Math.hypot(end.x - PORT.x, end.y - PORT.y);
    const sag = Math.min(Math.max(Math.sqrt(Math.max(REACH * REACH - d * d, 0)) * 0.42, 6), 170);
    const low = (y) => Math.min(y + sag, 284);
    cord.setAttribute("d", `M${PORT.x} ${PORT.y} C${PORT.x + 46} ${low(PORT.y)} ${end.x - 70} ${low(end.y)} ${end.x} ${end.y}`);
  };
  const move = (x, y) => {
    x = Math.min(Math.max(x, 40), 612);
    y = Math.min(Math.max(y, 30), FLOOR);
    const dx = x - HALF - PORT.x;
    const dy = y - PORT.y;
    const d = Math.hypot(dx, dy);
    if (d > REACH) {
      x = PORT.x + HALF + (dx / d) * REACH;
      y = PORT.y + (dy / d) * REACH;
    }
    at = { x, y };
    const s = nearest();
    halo.setAttribute("cy", s.y);
    svg.classList.toggle("near", near());
    draw();
  };
  const gap = (s) => Math.hypot(at.x - s.x, at.y - s.y);
  const nearest = () => (gap(SOCKETS[1]) < gap(SOCKETS[0]) ? SOCKETS[1] : SOCKETS[0]);
  const near = () => gap(nearest()) < SNAP;
  const point = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());

  const connect = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(falling);
    at = { ...(near() ? nearest() : SOCKETS[0]) };
    draw();
    svg.classList.remove("near", "held");
    svg.classList.add("on");
    plug.removeAttribute("tabindex");
    farewell("“So long, and thanks for all the fish.”");
    if (!calm) leap();
    setTimeout(() => location.assign(somewhere()), calm ? 1800 : 2900);
  };
  // The goodbye, with a wave running through it: each letter hops a little after the one before. Screen readers
  // get the plain sentence, and the letters are hidden from them.
  const farewell = (text) => {
    say.classList.add("bye");
    if (calm) return void (say.textContent = text);
    const plain = document.createElement("span");
    plain.className = "plain";
    plain.textContent = text;
    const wave = document.createElement("span");
    wave.setAttribute("aria-hidden", "true");
    let i = 0;
    text.split(" ").forEach((word, n) => {
      if (n) wave.append(" ");
      const w = document.createElement("span");
      w.className = "word";
      for (const ch of word) {
        const l = document.createElement("span");
        l.textContent = ch;
        l.style.animationDelay = `${i++ * 45}ms`;
        w.append(l);
      }
      wave.append(w);
    });
    say.replaceChildren(plain, wave);
  };
  // Each dolphin leaves the top of the router on its own arc, nose first, and dives out of sight below the floor.
  const leap = () => {
    const G = 880;
    const jumps = [
      { x: 150, vx: 150, vy: -500, at: 350 },
      { x: 120, vx: -95, vy: -455, at: 520 },
      { x: 185, vx: 215, vy: -535, at: 700 },
      { x: 140, vx: 60, vy: -560, at: 900 },
      { x: 200, vx: 265, vy: -470, at: 1080 },
      { x: 105, vx: -60, vy: -520, at: 1260 },
    ].map((j) => {
      const el = svg.querySelector("#dolphin").cloneNode(true);
      el.removeAttribute("id");
      pod.append(el);
      return { ...j, el };
    });
    const t0 = performance.now();
    const frame = (now) => {
      let busy = false;
      for (const j of jumps) {
        const t = (now - t0 - j.at) / 1000;
        if (t < 0) { busy = true; continue; }
        const x = j.x + j.vx * t;
        const y = 168 + j.vy * t + (G * t * t) / 2;
        if (y > 330) { j.el.remove(); continue; }
        busy = true;
        const tilt = (Math.atan2(j.vy + G * t, Math.abs(j.vx)) * 180) / Math.PI;
        j.el.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${j.vx < 0 ? -1 : 1} 1) rotate(${tilt.toFixed(1)})`);
        j.el.classList.add("out");
      }
      if (busy) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  const drop = () => {
    if (calm) return move(at.x, FLOOR);
    let v = 0;
    const step = () => {
      v += 1.4;
      move(at.x, at.y + v);
      if (at.y < FLOOR) falling = requestAnimationFrame(step);
    };
    falling = requestAnimationFrame(step);
  };

  plug.addEventListener("pointerdown", (e) => {
    if (done) return;
    cancelAnimationFrame(falling);
    const p = point(e);
    grab = { dx: at.x - p.x, dy: at.y - p.y };
    plug.setPointerCapture(e.pointerId);
    svg.classList.add("held");
    e.preventDefault();
  });
  plug.addEventListener("pointermove", (e) => {
    if (!grab) return;
    const p = point(e);
    move(p.x + grab.dx, p.y + grab.dy);
  });
  const release = () => {
    if (!grab) return;
    grab = null;
    svg.classList.remove("held");
    if (near()) connect();
    else drop();
  };
  // A finger that starts on the plug drags it; without this the browser scrolls the page and cancels the drag.
  plug.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
  plug.addEventListener("pointerup", release);
  plug.addEventListener("pointercancel", release);
  // Keyboard: the plug is a button. Enter or Space plugs it in.
  plug.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    connect();
  });

  document.documentElement.classList.add("js");
  draw();
})();
