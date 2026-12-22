/* Điền link thật vào đây. Nút nào chưa có link sẽ tự ẩn trên website. */
const LINKS = {
  "upstock-live": "https://play.google.com/store/apps/details?id=com.bolt.upstock&pcampaignid=web_share",        // nút "Live Website" – trang Upstock
  "up-securities-live": "https://trade.upstock.com.vn/#/home",  // nút "Live Website" – trang UP Securities
  "cert-psychology": "",     // Uxcel – User Psychology
  "cert-mobile": "",         // Uxcel – Mobile Design
  "cert-foundations": ""     // Uxcel – UX Design Foundations
};

document.querySelectorAll("[data-link]").forEach((a) => {
  const url = LINKS[a.dataset.link];
  if (!url) return;
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  a.hidden = false;
});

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
