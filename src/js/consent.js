// Visitors can turn statistics off on the privacy page.
const KEY = "statistics";

export function statisticsAllowed() {
  return localStorage.getItem(KEY) !== "off";
}

export function setStatisticsAllowed(isAllowed) {
  if (isAllowed) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, "off");
}
