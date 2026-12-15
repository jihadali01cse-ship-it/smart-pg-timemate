 importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js"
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

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  let url = "/";

  if (event.action === "going") {
    url = "/?bathroomAction=going";
  } else if (event.action === "done") {
    url = "/?bathroomAction=done";
  }

  event.waitUntil(
    self.clients.openWindow(url)
  );
});
