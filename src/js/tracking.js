// Visit and click statistics, stored by the /api/save* functions.
function getVisitStart() {
  let visitStart = sessionStorage.getItem("visit_start");

  if (!visitStart) {
    visitStart = new Date().toISOString();
    sessionStorage.setItem("visit_start", visitStart);
  }

  return visitStart;
}

const visitStart = getVisitStart();
const sessionId = sessionStorage.getItem("session_id") || crypto.randomUUID();
sessionStorage.setItem("session_id", sessionId);
const referrer = document.referrer || "direct";

let visitorId = sessionStorage.getItem("visitor_id");

async function saveVisitData(visitStart, sessionId, referrer) {
  if (visitorId) {
    trackElementClicks();
    return;
  }

  try {
    const response = await fetch("/api/saveVisit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        visit_start: visitStart,
        referrer: referrer,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      visitorId = data.visitor_id;
      sessionStorage.setItem("visitor_id", visitorId);

      trackElementClicks();
    } else {
      console.error("Failed to save visit data");
    }
  } catch (error) {
    console.error("Error sending visit data:", error);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  saveVisitData(visitStart, sessionId, referrer);
});

function trackElementClicks() {
  if (!visitorId) {
    console.warn("visitorId is not available yet, click tracking is delayed.");
    return;
  }

  document.body.addEventListener("click", (event) => {
    const clickedElement = event.target.closest("a, button");
    if (!clickedElement) return;

    sendClickDataToServer(clickedElement);
  });
}

function sendClickDataToServer(element) {
  if (!visitorId) return;

  const data = {
    visitor_id: visitorId,
    elementTag: element.tagName,
    elementId: element.id || null,
    elementText: element.textContent.trim().slice(0, 100),
    timestamp: new Date().toISOString(),
  };

  fetch("/api/saveClickData", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
    .then((response) => {
      if (response.ok) {
        // Click data saved successfully
      } else {
        console.error("Failed to save click data");
      }
    })
    .catch((error) => {
      console.error("Error sending click data:", error);
    });
}

async function saveVisitEnd(sessionId) {
  try {
    const visitEnd = new Date().toISOString();
    const response = await fetch("/api/saveVisitEnd", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        visit_end: visitEnd,
      }),
    });
    if (response.ok) {
      // silently ignored
    }
  } catch (error) {
    // silently ignored
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    const isVisitEndSaved = sessionStorage.getItem("visit_end_saved");

    if (!isVisitEndSaved) {
      saveVisitEnd(sessionId);
      sessionStorage.setItem("visit_end_saved", "true");
    }
  }
});

window.addEventListener("pagehide", () => {
  sessionStorage.removeItem("visit_end_saved");
});
