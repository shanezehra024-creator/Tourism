import http from "../../services/http";

// Person 2 owns getSettings() (features/content/contentApi.js). We use theirs when the file exists,
// and fall back to the public GET /api/settings so the Home page works either way.
const contentApis = import.meta.glob("../content/contentApi.js", { eager: true });
const contentApi = Object.values(contentApis)[0];

export const loadSettings = () =>
  Promise.resolve()
    .then(() => (contentApi?.getSettings ? contentApi.getSettings() : http.get("/settings")))
    .then((s) => (s && typeof s === "object" ? s : {}))
    .catch(() => ({})); // if settings fail, the Home page just skips the numbers
