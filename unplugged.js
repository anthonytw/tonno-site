// The 404 page's toy: drag the plug into the outlet, and the router sends you to a project page at random.
// Everything is drawn in the page's SVG; this only moves the plug and redraws the cord.
(() => {
  const svg = document.querySelector(".unplugged svg");
  if (!svg) return;
  const plug = svg.querySelector(".plug");
  const cord = svg.querySelector(".cord");
  const say = document.querySelector(".unplugged .say");
  const PAGES = ["/fil/", "/sempere/", "/matine/", "/kidsplay/"];
  const PORT = { x: 262, y: 188 }; // where the cord leaves the router
  const SOCKET = { x: 572, y: 152 }; // centre of the outlet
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
    svg.classList.toggle("near", near());
    draw();
  };
  const near = () => Math.hypot(at.x - SOCKET.x, at.y - SOCKET.y) < SNAP;
  const point = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());

  const connect = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(falling);
    at = { ...SOCKET };
    draw();
    svg.classList.remove("near", "held");
    svg.classList.add("on");
    plug.removeAttribute("tabindex");
    say.textContent = "So long, and thanks for all the fish.";
    setTimeout(() => location.assign(PAGES[Math.floor(Math.random() * PAGES.length)]), 1600);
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
