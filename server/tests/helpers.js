import http from "node:http";

// A fake n8n: records every POST it gets. mode "ok" | "slow" | "error"
export function fakeN8n(mode = "ok") {
  const calls = [];
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      calls.push({ path: req.url, headers: req.headers, body: body ? JSON.parse(body) : null });
      if (mode === "slow") return; // never answers
      res.statusCode = mode === "error" ? 500 : 200;
      res.end("{}");
    });
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () =>
      resolve({ calls, url: `http://127.0.0.1:${server.address().port}/webhook/northern-trails`, close: () => { server.closeAllConnections(); server.close(); } })
    )
  );
}

export function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () =>
      resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } })
    );
  });
}

export const waitFor = async (fn, ms = 2000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return true; await new Promise((r) => setTimeout(r, 20)); }
  return false;
};
