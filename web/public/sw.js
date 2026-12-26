self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  const { title, body, url, tag } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      renotify: true,
      icon: "/static/icons/icon-192.png",
      data: { url },
    }),
  );
});

async function openPage(url) {
  const [page] = await self.clients.matchAll({ type: "window" });
  if (!page) {
    return self.clients.openWindow(url);
  }
  page.postMessage({ url });
  return page.focus();
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openPage(event.notification.data.url));
});
