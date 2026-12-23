import en from "../i18n/en.json";
import de from "../i18n/de.json";

const dictionaries = { en, de };
const STORAGE_KEY = "portfolio-lang";

let currentLocale = "en";

export function t(path) {
  const dict = dictionaries[currentLocale] || dictionaries.en;
  return path.split(".").reduce((value, key) => value?.[key], dict) ?? path;
}

export function getLocale() {
  return currentLocale;
}

function detectLocale() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "en" || stored === "de") return stored;

  const browser = navigator.language?.toLowerCase() || "";
  return browser.startsWith("de") ? "de" : "en";
}

function applyMeta() {
  // Legal pages name their title in <html data-title="...">.
  const { title } = document.documentElement.dataset;
  if (title) {
    document.title = `${t(title)} — Amal Yuldashev`;
    return;
  }

  document.title = t("meta.title");

  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", t("meta.description"));

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", t("meta.title"));

  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute("content", t("meta.ogDescription"));

  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) twitterTitle.setAttribute("content", t("meta.title"));

  const twitterDescription = document.querySelector('meta[name="twitter:description"]');
  if (twitterDescription) twitterDescription.setAttribute("content", t("meta.ogDescription"));
}

function applyCvLink() {
  const link = document.querySelector("[data-cv-link]");
  if (!link) return;

  link.setAttribute("href", `/api/cv?lang=${currentLocale}`);
  link.removeAttribute("download");
  link.setAttribute("target", "_blank");
  link.setAttribute("rel", "noopener noreferrer");
}

function applyTexts() {
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-html]").forEach((element) => {
    element.innerHTML = t(element.dataset.i18nHtml);
  });
}

// Keeps buttons and tags the same size when the language changes: each gets the
// width that the longer of its translations needs.
function reserveSpace() {
  const targets = new Set();
  document.querySelectorAll("main [data-i18n], main [data-i18n-html]").forEach((element) => {
    const box = element.closest(".btn, .text-link, .tags li");
    if (box) targets.add(box);
  });

  targets.forEach((element) => {
    element.style.minWidth = "";
  });

  // Phones show one section at a time, and a hidden section has no size to measure.
  if (matchMedia("(max-width: 640px)").matches) return;

  const visibleLocale = currentLocale;
  const needed = new Map();
  for (const locale of Object.keys(dictionaries)) {
    currentLocale = locale;
    applyTexts();
    targets.forEach((element) => {
      needed.set(element, Math.max(needed.get(element) || 0, element.getBoundingClientRect().width));
    });
  }
  currentLocale = visibleLocale;
  applyTexts();

  targets.forEach((element) => {
    element.style.minWidth = `${needed.get(element)}px`;
  });
}

function keepSpaceReserved() {
  reserveSpace();
  document.fonts?.ready.then(reserveSpace);

  let width = window.innerWidth;
  let timer;
  window.addEventListener("resize", () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(reserveSpace, 100);
  });
}

function applyTranslations() {
  document.documentElement.lang = currentLocale;
  applyMeta();
  applyCvLink();

  applyTexts();

  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
  });

  document.querySelectorAll("[data-i18n-title]").forEach((element) => {
    element.setAttribute("title", t(element.dataset.i18nTitle));
  });

  document.querySelectorAll("[data-i18n-alt]").forEach((element) => {
    element.setAttribute("alt", t(element.dataset.i18nAlt));
  });

  document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
    element.setAttribute("aria-label", t(element.dataset.i18nAria));
  });


  document.querySelectorAll(".lang-switch__btn").forEach((button) => {
    const isActive = button.dataset.lang === currentLocale;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

export function setLocale(locale) {
  if (!dictionaries[locale]) return;

  currentLocale = locale;
  localStorage.setItem(STORAGE_KEY, locale);
  applyTranslations();
  document.dispatchEvent(new CustomEvent("localechange", { detail: { locale } }));
}

export function initI18n() {
  currentLocale = detectLocale();
  applyTranslations();
  keepSpaceReserved();
}

function openCvPreview(href) {
  const preview = window.open("about:blank", "_blank");

  fetch(href, { headers: { Accept: "application/pdf" }, cache: "no-store" })
    .then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));

      const buffer = await response.arrayBuffer();
      const signature = String.fromCharCode(...new Uint8Array(buffer.slice(0, 5)));
      if (!signature.startsWith("%PDF")) {
        throw new Error("not-pdf");
      }

      const url = URL.createObjectURL(new Blob([buffer], { type: "application/pdf" }));

      if (preview && !preview.closed) {
        preview.location.replace(url);
        return;
      }

      window.open(url, "_blank");
    })
    .catch(() => {
      if (preview && !preview.closed) preview.close();
    });
}

document.addEventListener("click", (event) => {
  const cvLink = event.target.closest("[data-cv-link]");
  if (cvLink && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    openCvPreview(cvLink.href);
    return;
  }

  const button = event.target.closest(".lang-switch__btn");
  if (!button?.dataset.lang) return;
  setLocale(button.dataset.lang);
});
