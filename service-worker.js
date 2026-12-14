const CACHE_NAME = "smart-pg-timemate-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const action = event.action;

  let bathroomAction = "";

  if (action === "going") {
    bathroomAction = "going";
  } else if (action === "done") {
    bathroomAction = "done";
  }

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.postMessage({
            type: "BATHROOM_ACTION",
            action: bathroomAction
          });

          return client.focus();
        }
      }

      return self.clients.openWindow(
        "/?bathroomAction=" + (bathroomAction || "open")
      );
    })
  );
});
