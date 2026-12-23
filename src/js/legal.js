import "../css/styles.css";
import { initI18n, t } from "./i18n.js";
import { initIcons } from "./icons.js";
import { initTheme } from "./theme.js";
import { setStatisticsAllowed, statisticsAllowed } from "./consent.js";

initI18n();
initIcons();
initTheme();

document.getElementById("current-year").textContent = new Date().getFullYear();

const button = document.getElementById("statistics-toggle");
const state = document.getElementById("statistics-state");

function showStatistics() {
  const isAllowed = statisticsAllowed();
  state.textContent = t(isAllowed ? "legal.statsOn" : "legal.statsOff");
  button.textContent = t(isAllowed ? "legal.turnOff" : "legal.turnOn");
}

if (button) {
  button.addEventListener("click", () => {
    setStatisticsAllowed(!statisticsAllowed());
    showStatistics();
  });
  document.addEventListener("localechange", showStatistics);
  showStatistics();
}
