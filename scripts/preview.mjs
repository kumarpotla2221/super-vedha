import { createPreviewServer } from "./preview-server.mjs";
const port = Number(process.env.PREVIEW_PORT ?? 8081);
createPreviewServer().listen(port, "127.0.0.1", () =>
  console.log("Super Vedha preview: http://localhost:" + port),
);
