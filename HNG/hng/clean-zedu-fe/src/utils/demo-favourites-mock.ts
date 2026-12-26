// DEMO ONLY: fakes the channel favourites backend so the feature can be recorded
// without a backend that has it. DELETE THIS FILE and its import. Never commit it.
import axios from "axios";

// If your code or the real backend uses different names, change these three lines.
const FAVOURITE_FIELD = "is_favourite";
const FAVOURITE_URL = /\/channels\/([^/?]+)\/favourite\/?$/;
const CHANNEL_LIST_URL = /\/organisations\/[^/?]+\/user-channels\/?(\?.*)?$/;

const STORAGE_KEY = "demoFavouriteChannelIds";

const readIds = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
};

const writeIds = (ids: string[]) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));

const asObject = (data: any) => {
  if (typeof data !== "string") return data || {};
  try {
    return JSON.parse(data);
  } catch {
    return {};
  }
};

if (
  process.env.NEXT_PUBLIC_MOCK_FAVOURITES === "true" &&
  typeof window !== "undefined" &&
  !(window as any).__demoFavouritesMock
) {
  (window as any).__demoFavouritesMock = true;

  // Saving a favourite: answer 200 ourselves and remember it in this browser
  axios.interceptors.request.use((config) => {
    const match = (config.url || "").match(FAVOURITE_URL);
    if (match && ["put", "post", "patch"].includes(config.method || "")) {
      const channelId = decodeURIComponent(match[1]);
      const body = asObject(config.data);
      const ids = readIds().filter((id) => id !== channelId);
      // PUT carries the wanted value; if it is missing, treat the call as a toggle
      const wanted =
        typeof body[FAVOURITE_FIELD] === "boolean"
          ? body[FAVOURITE_FIELD]
          : !readIds().includes(channelId);
      if (wanted) ids.push(channelId);
      writeIds(ids);

      config.adapter = async () => ({
        data: {
          status_code: 200,
          status: "success",
          message: "demo: favourite saved in this browser",
          data: { [FAVOURITE_FIELD]: wanted },
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
        request: {},
      });
    }
    return config;
  });

  // Loading the channel list: mark the favourited channels
  axios.interceptors.response.use((response) => {
    if (
      (response.config.method || "get") === "get" &&
      CHANNEL_LIST_URL.test(response.config.url || "") &&
      Array.isArray(response.data?.data)
    ) {
      const ids = readIds();
      response.data.data = response.data.data.map((channel: any) => ({
        ...channel,
        [FAVOURITE_FIELD]: ids.includes(String(channel?.channels_id)),
      }));
    }
    return response;
  });

  // Visible label so nobody mistakes the recording for the real backend
  const showBadge = () => {
    const badge = document.createElement("div");
    badge.textContent =
      "DEMO: favourites are mocked and saved in this browser only";
    badge.style.cssText =
      "position:fixed;bottom:8px;left:8px;z-index:99999;padding:4px 8px;border-radius:4px;" +
      "background:#fef3c7;color:#78350f;font:600 12px sans-serif;pointer-events:none";
    document.body.appendChild(badge);
  };
  if (document.body) showBadge();
  else window.addEventListener("DOMContentLoaded", showBadge);
}
