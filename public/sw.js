// ForFit Service Worker: VAPID Web Push + origin-validated notification clicks.
// Strictly avoids caching /api/** responses or authenticated HTML pages.

const DEFAULT_TITLE = "ForFit — spokojny przypominacz";
const DEFAULT_BODY =
  "Dziś masz zaplanowany ruch. Krótka sesja w Twoim tempie też świetnie się liczy.";
const DEFAULT_TAG = "forfit-reminder";

function normalizeNotificationUrl(rawUrl) {
  const homeUrl = self.location.origin + "/";
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return homeUrl;
  }

  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (
      parsed.origin !== self.location.origin ||
      (parsed.protocol !== "http:" && parsed.protocol !== "https:")
    ) {
      return homeUrl;
    }
    return parsed.href;
  } catch {
    return homeUrl;
  }
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      try {
        payload = { body: event.data.text() };
      } catch {
        payload = {};
      }
    }
  }

  const title =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title.trim()
      : DEFAULT_TITLE;
  const body =
    typeof payload.body === "string" && payload.body.trim()
      ? payload.body.trim()
      : DEFAULT_BODY;
  const tag =
    typeof payload.tag === "string" && payload.tag.trim()
      ? payload.tag.trim()
      : DEFAULT_TAG;
  const safeUrl = normalizeNotificationUrl(payload.url);

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon/192",
      badge: "/icon/192",
      tag,
      data: { url: safeUrl },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const rawUrl =
    event.notification &&
    event.notification.data &&
    event.notification.data.url;
  const targetUrl = normalizeNotificationUrl(rawUrl);

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (
            client.url &&
            new URL(client.url).origin === self.location.origin &&
            "focus" in client
          ) {
            if ("navigate" in client && typeof client.navigate === "function") {
              return client.navigate(targetUrl).then(() => client.focus());
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
