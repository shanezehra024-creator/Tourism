import http from "../../services/http";

// Person 2 owns getSettings() (features/content/contentApi.js). We use theirs when the file exists,
// and fall back to the public GET /api/settings so the Home page works either way.
const contentApis = import.meta.glob("../content/contentApi.js", { eager: true });
const contentApi = Object.values(contentApis)[0];

export const loadSettings = () => (contentApi?.getSettings ? contentApi.getSettings() : http.get("/settings"));
