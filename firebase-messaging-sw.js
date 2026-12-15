 importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyC0rCbCKcm4YXKTD2ga0Ff-7rqXoW1cfC8",
  authDomain: "smart-pg-timemate.firebaseapp.com",
  projectId: "smart-pg-timemate",
  storageBucket: "smart-pg-timemate.firebasestorage.app",
  messagingSenderId: "583356848501",
  appId: "1:583356848501:web:e03511c030ce4d59ca5b3c"
});

const messaging = firebase.messaging();

// Activate the new service worker immediately
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Background push notification
messaging.onBackgroundMessage((payload) => {
  const title =
    payload.data?.title || "Smart PG TimeMate";

  const options = {
    body: payload.data?.body || "Bathroom status update",
    icon: "/icons/icon-192.png",
    data: { url: "/" },
    actions: [
      { action: "going", title: "I'm Going" },
      { action: "done", title: "I'm Done" }
    ]
  };

  return self.registration.showNotification(title, options);
});

// Notification click handling
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  let action = "";

  if (event.action === "going") {
    action = "going";
  } else if (event.action === "done") {
    action = "done";
  }

  const url = action
    ? "/?bathroomAction=" + action
    : "/";

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((clients) => {

      for (const client of clients) {
        if ("focus" in client) {

          if (action) {
            client.postMessage({
              type: "BATHROOM_ACTION",
              action: action
            });
          }

          return client.focus();
        }
      }

      return self.clients.openWindow(url);
    })
  );
});
