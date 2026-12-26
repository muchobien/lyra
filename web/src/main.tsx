import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { queryClient, router } from "./router";
import "./tokens.css";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Missing application root");
}
document.head.querySelector("title")?.remove();

navigator.serviceWorker?.addEventListener("message", (event: MessageEvent<{ url: string }>) => {
  router.history.push(event.data.url);
});

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
