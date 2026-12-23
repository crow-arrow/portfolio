import "../css/styles.css";
import { inject } from "@vercel/analytics";
import { injectSpeedInsights } from "@vercel/speed-insights";
import { initI18n } from "./i18n.js";
import { initIcons } from "./icons.js";
import "./tracking.js";
import "./modal.js";

clearLegacyClientCaches().catch(() => {});
inject();
injectSpeedInsights();

initI18n();
initIcons();
initTheme();
initNavigation();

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

// The inline script in index.html sets the theme before the first paint.
function initTheme() {
  document.getElementById("theme-switch").addEventListener("click", () => {
    const isLight = document.documentElement.classList.toggle("litemode");
    localStorage.setItem("theme", isLight ? "light" : "dark");
  });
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

  // Highlight the section in the middle of the screen.
  const observer = new IntersectionObserver(
    (entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
        links.forEach((link) => {
          link.classList.toggle("is-active", link.hash === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  document.querySelectorAll("main > section").forEach((section) => observer.observe(section));
}
