/* Mobile menu */
const menu = document.querySelector(".menu");
const toggle = document.querySelector(".menu-toggle");
const setMenu = (open) => {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open);
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};
toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("nav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); toggle.focus(); }
});

/* Highlight the section being read on the home page */
if (document.body.classList.contains("home")) {
  const links = [...menu.querySelectorAll('nav a[href^="#"]:not(.btn)')];
  const update = () => {
    let current = null;
    document.querySelectorAll(".content > section").forEach((s) => {
      if (s.getBoundingClientRect().top <= 160) current = s.id;
    });
    links.forEach((a) => a.hash === "#" + current
      ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  };
  addEventListener("scroll", update, { passive: true });
  update();
}

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/* My Work: draw a selection frame around the cover */
const cards = document.querySelectorAll(".card");
cards.forEach((card) => {
  const frame = document.createElement("span");
  frame.className = "frame";
  frame.innerHTML = '<i></i><i></i><i></i><i></i><b></b><svg viewBox="0 0 18 20" aria-hidden="true"><path d="M2 2l13.5 6.4-6 1.9-2.6 6.2z" fill="#205ca4" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  frame.querySelector("b").textContent = card.querySelector("h2").textContent;
  card.querySelector("a").append(frame);
  const pick = (on) => card.classList.toggle("picked", on);
  card.addEventListener("focusin", () => pick(true));
  card.addEventListener("focusout", () => pick(false));
  if (matchMedia("(hover: hover)").matches) {
    card.addEventListener("pointerenter", () => pick(true));
    card.addEventListener("pointerleave", () => pick(false));
  } else {
    /* Touch screens: pick the cover that crosses the middle of the screen */
    new IntersectionObserver(([e]) => pick(e.isIntersecting), { rootMargin: "-45% 0px -45% 0px" })
      .observe(card.querySelector("a"));
  }
});

/* Upstock: drag to compare dark and light mode */
document.querySelectorAll(".compare").forEach((box) => {
  box.classList.add("live");
  box.insertAdjacentHTML("beforeend", '<span class="compare-tag dark" aria-hidden="true">Dark</span><span class="compare-tag light" aria-hidden="true">Light</span><div class="compare-bar" role="slider" tabindex="0" aria-label="Compare dark and light mode" aria-valuemin="0" aria-valuemax="100"></div>');
  const bar = box.querySelector(".compare-bar");
  let pos = 50, touched = false;
  const set = (v) => {
    pos = clamp(v, 0, 100);
    box.style.setProperty("--p", pos + "%");
    bar.setAttribute("aria-valuenow", Math.round(pos));
    bar.setAttribute("aria-valuetext", Math.round(pos) + "% dark mode");
    box.querySelector(".dark").style.opacity = pos < 14 ? 0 : 1;
    box.querySelector(".light").style.opacity = pos > 86 ? 0 : 1;
  };
  const follow = (e) => {
    const r = box.getBoundingClientRect();
    set((e.clientX - r.left) / r.width * 100);
  };
  box.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    touched = true;
    box.setPointerCapture(e.pointerId);
    if (e.pointerType === "mouse") { e.preventDefault(); follow(e); }
  });
  box.addEventListener("pointermove", (e) => { if (box.hasPointerCapture(e.pointerId)) follow(e); });
  box.addEventListener("click", follow);
  bar.addEventListener("keydown", (e) => {
    const next = { ArrowLeft: pos - 5, ArrowDown: pos - 5, ArrowRight: pos + 5, ArrowUp: pos + 5, Home: 0, End: 100 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    touched = true;
    set(next);
  });
  set(50);
  /* A short nudge the first time it is seen, to show that it moves */
  if (!calm) {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      const start = performance.now();
      const step = (now) => {
        const t = clamp((now - start) / 1600, 0, 1);
        if (touched) return;
        set(50 + Math.sin(t * Math.PI * 2) * 14 * (1 - t * .4));
        if (t < 1) requestAnimationFrame(step); else set(50);
      };
      requestAnimationFrame(step);
    }, { threshold: .6 });
    seen.observe(box);
  }
});

/* MobiGames: Gami hops and changes expression, stickers can be dragged */
const stage = document.querySelector(".stage");
if (stage) {
  const gami = stage.querySelector(".gami");
  const face = gami.querySelector("img");
  const tiles = [...document.querySelectorAll(".poses button")];
  const src = (i) => `assets/work/gami-large-${i + 1}.webp`;
  let now = 2;
  const hop = (img) => {
    img.classList.remove("hop");
    void img.offsetWidth;
    img.classList.add("hop");
  };
  const show = (i) => { now = i; face.src = src(i); hop(face); };
  gami.addEventListener("click", () => show((now + 1) % tiles.length));
  tiles.forEach((tile, i) => tile.addEventListener("click", () => { show(i); hop(tile.firstElementChild); }));
  /* Load the other expressions once the stage is near, so a tap never flickers */
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    tiles.forEach((_, i) => { new Image().src = src(i); });
  }, { rootMargin: "400px" });
  near.observe(stage);

  stage.querySelectorAll(".sticker").forEach((s) => {
    let x = 0, y = 0, from = null;
    const drop = () => { from = null; s.classList.remove("held"); };
    s.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      e.preventDefault();
      s.setPointerCapture(e.pointerId);
      from = { x: e.clientX - x, y: e.clientY - y };
      s.classList.add("held");
    });
    s.addEventListener("pointermove", (e) => {
      if (!from) return;
      x = clamp(e.clientX - from.x, -s.offsetLeft, stage.clientWidth - s.offsetWidth - s.offsetLeft);
      y = clamp(e.clientY - from.y, -s.offsetTop, stage.clientHeight - s.offsetHeight - s.offsetTop);
      s.style.setProperty("--x", x + "px");
      s.style.setProperty("--y", y + "px");
    });
    s.addEventListener("pointerup", drop);
    s.addEventListener("pointercancel", drop);
  });
}
