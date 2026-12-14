importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js"
);

// Firebase configuration
// এখানে পরে তোমার Firebase-এর আসল তথ্য বসাতে হবে।
firebase.initializeApp({
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title =
    payload.data?.title || "Smart PG TimeMate";

  const options = {
    body:
      payload.data?.body || "Bathroom status update",
    icon: "/icons/icon-192.png",
    data: {
      url: "/"
    },
    actions: [
      {
        action: "going",
        title: "I'm Going"
      },
      {
        action: "done",
        title: "I'm Done"
      }
    ]
  };

  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const action = event.action;

  let url = "/";

  if (action === "going") {
    url = "/?bathroomAction=going";
  } else if (action === "done") {
    url = "/?bathroomAction=done";
  }

  event.waitUntil(
    self.clients.openWindow(url)
  );
});
