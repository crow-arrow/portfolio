// The inline script in the page sets the theme before the first paint.
export function initTheme() {
  const root = document.documentElement;

  document.getElementById("theme-switch").addEventListener("click", () => {
    root.classList.add("theme-changed");
    const isLight = root.classList.toggle("litemode");
    localStorage.setItem("theme", isLight ? "light" : "dark");
  });
}
