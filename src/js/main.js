import "../css/styles.css";
import { inject } from "@vercel/analytics";
import { injectSpeedInsights } from "@vercel/speed-insights";
import { initChat } from "./chat.js";
import { initI18n } from "./i18n.js";
import { initIcons } from "./icons.js";
import { statisticsAllowed } from "./consent.js";
import { initTheme } from "./theme.js";
import { startTracking } from "./tracking.js";
import { initWires } from "./wires.js";
import "./modal.js";

clearLegacyClientCaches().catch(() => {});
if (statisticsAllowed()) {
  inject();
  injectSpeedInsights();
  startTracking();
}

initI18n();
initIcons();
initTheme();
initWires();
initNavigation();
initChat();

document.getElementById("current-year").textContent = new Date().getFullYear();

// Older versions of the site registered a service worker. Remove it and its caches.
async function clearLegacyClientCaches() {
  const hadController = Boolean(navigator.serviceWorker?.controller);
  const registrations = "serviceWorker" in navigator
    ? await navigator.serviceWorker.getRegistrations()
    : [];
  const cacheKeys = "caches" in window ? await caches.keys() : [];

  await Promise.all(registrations.map((registration) => registration.unregister()));
  await Promise.all(cacheKeys.map((key) => caches.delete(key)));

  if ((hadController || registrations.length > 0) && !sessionStorage.getItem("portfolio-sw-cleared")) {
    sessionStorage.setItem("portfolio-sw-cleared", "1");
    window.location.reload();
  }
}

function initNavigation() {
  const nav = document.getElementById("nav");
  const toggle = document.getElementById("nav-toggle");
  const links = [...nav.querySelectorAll(".nav__link")];

  const setOpen = (isOpen) => {
    nav.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
  };

  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".header")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  // The glider sits under the active link and follows the pointer or the focus.
  const moveGlider = (link) => {
    nav.classList.toggle("has-glider", Boolean(link));
    if (link) nav.style.setProperty("--index", links.indexOf(link));
  };
  const showActive = () => moveGlider(links.find((link) => link.classList.contains("is-active")));

  links.forEach((link) => {
    link.addEventListener("pointerenter", () => moveGlider(link));
    link.addEventListener("focus", () => moveGlider(link));
  });
  nav.addEventListener("pointerleave", showActive);
  nav.addEventListener("focusout", showActive);

  const header = document.querySelector(".header");
  const markScrolled = () => header.classList.toggle("is-scrolled", window.scrollY > 10);
  window.addEventListener("scroll", markScrolled, { passive: true });
  markScrolled();

  // The active section is the last one that starts above the middle of the screen.
  const sections = [...document.querySelectorAll("main > section")];
  const markActive = () => {
    const middle = window.innerHeight * 0.45;
    const current = sections.findLast((section) => section.getBoundingClientRect().top <= middle);
    links.forEach((link) => link.classList.toggle("is-active", link.hash === `#${current?.id}`));
    if (!nav.matches(":hover")) showActive();
  };
  window.addEventListener("scroll", markActive, { passive: true });
  window.addEventListener("resize", markActive);
  markActive();
}
