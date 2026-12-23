// Visit and click statistics, stored by the /api/save* functions.
// The random visit id lives in memory only. Nothing is written to the browser,
// so a reload counts as a new visit.
const sessionId = crypto.randomUUID();
let visitorId = null;

function post(path, data, options = {}) {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    ...options,
  });
}

export async function startTracking() {
  removeOldIds();

  try {
    const response = await post("/api/saveVisit", {
      session_id: sessionId,
      visit_start: new Date().toISOString(),
      referrer: document.referrer || "direct",
    });
    if (!response.ok) return;
    visitorId = (await response.json()).visitor_id;
  } catch {
    return; // Statistics must never disturb the page.
  }

  document.body.addEventListener("click", saveClick);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveEnd();
  });
}

function saveClick(event) {
  const element = event.target.closest("a, button");
  if (!element) return;

  post("/api/saveClickData", {
    visitor_id: visitorId,
    elementTag: element.tagName,
    elementId: element.id || null,
    elementText: element.textContent.trim().slice(0, 100),
    timestamp: new Date().toISOString(),
  }, { keepalive: true }).catch(() => {});
}

function saveEnd() {
  post("/api/saveVisitEnd", {
    session_id: sessionId,
    visit_end: new Date().toISOString(),
  }, { keepalive: true }).catch(() => {});
}

// Earlier versions kept these in the browser.
function removeOldIds() {
  ["visit_start", "session_id", "visitor_id", "visit_end_saved"].forEach((key) => sessionStorage.removeItem(key));
}
