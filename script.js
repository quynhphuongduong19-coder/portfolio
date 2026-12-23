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

/* Home and case pages: contents that follow the reader */
if (document.body.matches(".home, .case")) {
  const items = [...document.querySelectorAll("main > section")].flatMap((s) => {
    const h = s.querySelector("h2");
    if (!h || h.textContent === "More Case Studies" || s.id === "contact") return [];
    const label = (s.querySelector(".chip") || h).textContent.trim();
    s.id ||= label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return [{ s, label }];
  });
  const list = () => {
    const ol = document.createElement("ol");
    items.forEach(({ s, label }) => {
      const a = document.createElement("a");
      a.href = "#" + s.id;
      a.textContent = label;
      ol.appendChild(document.createElement("li")).append(a);
    });
    return ol;
  };
  const toc = document.createElement("nav");
  toc.className = "toc";
  toc.setAttribute("aria-label", "On this page");
  toc.append(list());
  document.querySelector(".side-info").after(toc);

  const mini = document.createElement("details");
  mini.className = "toc-mini";
  const title = document.createElement("summary");
  mini.append(title, list());
  document.body.append(mini);
  mini.addEventListener("toggle", () => {
    const now = mini.open && mini.querySelector("[aria-current]");
    if (now) now.closest("ol").scrollTop = now.offsetTop - 80;
  });
  mini.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => { mini.open = false; }));
  document.addEventListener("click", (e) => { if (!mini.contains(e.target)) mini.open = false; });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mini.open) { mini.open = false; title.focus(); }
  });

  const bar = document.createElement("span");
  bar.className = "progress";
  menu.append(bar);
  const last = items[items.length - 1].s;
  const links = [toc, mini].map((n) => [...n.querySelectorAll("a")]);
  let shown = null;
  const read = () => {
    const end = last.getBoundingClientRect().bottom;
    let now = -1;
    items.forEach(({ s }, i) => { if (s.getBoundingClientRect().top <= innerHeight * .35) now = i; });
    bar.style.setProperty("--read", clamp(scrollY / Math.max(1, scrollY + end - innerHeight), 0, 1));
    const on = now >= 0 && end > innerHeight * .35;
    mini.classList.toggle("on", on);
    if (!on) mini.open = false;
    if (now === shown) return;
    shown = now;
    title.textContent = items[Math.max(0, now)].label;
    toc.scrollTop = Math.max(0, now) * 25 - toc.clientHeight / 2 + 12;
    links.forEach((group) => group.forEach((a, i) => i === now
      ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  };
  addEventListener("scroll", read, { passive: true });
  addEventListener("resize", read);
  read();
}

/* Case pages: open a screen larger */
const shots = [...document.querySelectorAll(".case main .shot, .case .bleed, .case .concepts img")]
  .filter((img) => !img.closest("a"));
if (shots.length) {
  const icon = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
  const viewer = document.createElement("dialog");
  viewer.className = "viewer";
  viewer.setAttribute("aria-label", "Image viewer");
  viewer.innerHTML = `<div class="viewer-stage"><img alt=""></div>
    <button type="button" class="viewer-close" aria-label="Close">${icon("M5 5l10 10M15 5L5 15")}</button>
    <div class="viewer-nav"><button type="button" aria-label="Previous image">${icon("M12 4.5L6.5 10l5.5 5.5")}</button><span aria-live="polite"></span><button type="button" aria-label="Next image">${icon("M8 4.5l5.5 5.5L8 15.5")}</button></div>`;
  document.body.append(viewer);
  const area = viewer.querySelector(".viewer-stage");
  const big = area.querySelector("img");
  const [prev, next] = viewer.querySelectorAll(".viewer-nav button");
  let at = 0;
  const center = () => { area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2; area.scrollTop = 0; };
  const show = (i) => {
    at = (i + shots.length) % shots.length;
    viewer.classList.remove("fit");
    big.width = shots[at].getAttribute("width");
    big.height = shots[at].getAttribute("height");
    big.src = shots[at].src;
    big.alt = shots[at].alt;
    viewer.querySelector(".viewer-nav span").textContent = `${at + 1} / ${shots.length}`;
    center();
  };
  const open = (i) => { viewer.showModal(); show(i); };
  shots.forEach((img, i) => {
    img.dataset.zoom = "";
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "View larger: " + img.alt);
    img.addEventListener("click", () => open(i));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
    });
  });
  big.addEventListener("click", () => { viewer.classList.toggle("fit"); center(); });
  area.addEventListener("click", (e) => { if (e.target === area) viewer.close(); });
  viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
  prev.addEventListener("click", () => show(at - 1));
  next.addEventListener("click", () => show(at + 1));
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
  });
}

/* MobiGames: numbers count up once */
if (!calm) {
  document.querySelectorAll(".stats b").forEach((b) => {
    const text = b.textContent, end = parseInt(text, 10);
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      const start = performance.now();
      const step = (now) => {
        const t = clamp((now - start) / 1100, 0, 1);
        b.textContent = t < 1 ? Math.round(end * (1 - (1 - t) ** 3)) + "+" : text;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: .8 });
    seen.observe(b);
  });
}

/* Contact: copy the email address */
document.querySelectorAll('.contact li a[href^="mailto:"]').forEach((a) => {
  const address = a.getAttribute("href").slice(7);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy";
  btn.setAttribute("aria-label", "Copy email address");
  btn.title = "Copy email address";
  btn.innerHTML = '<svg class="idle" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 5.5v-3h8v8h-3M2.5 5.5h8v8h-8z"/></svg><svg class="done" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 4.5"/></svg>';
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  document.body.append(toast);
  a.after(btn);
  let timer;
  btn.addEventListener("click", async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(address); } catch { ok = false; }
    btn.classList.toggle("copied", ok);
    toast.textContent = ok ? "Email copied" : "Couldn’t copy, please select the address";
    toast.classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => { btn.classList.remove("copied"); toast.classList.remove("on"); }, 2000);
  });
});
