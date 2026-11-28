const http = require("http");

const PORT = process.env.PROXY_PORT || 80;
const TARGET_PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  const targetUrl = `http://localhost:${TARGET_PORT}${req.url}`;
  res.writeHead(302, { Location: targetUrl });
  res.end();
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    // Port 80 already in use, silent fallback
  } else {
    console.warn("[Kashier Proxy] Warning:", err.message);
  }
});

server.listen(PORT, () => {
  console.log(`[Kashier Local Proxy] Active on port ${PORT} -> redirecting to ${TARGET_PORT}`);
});
