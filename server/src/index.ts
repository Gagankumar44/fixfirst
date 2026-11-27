import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import { createApp } from "./app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const candidateRoots = [
  process.cwd(),
  path.resolve(__dirname, "../.."),
  path.resolve(__dirname, "../../.."),
  path.resolve(__dirname, "../../../.."),
];

const envPath = candidateRoots
  .map((root) => path.join(root, ".env"))
  .find((file) => fs.existsSync(file));

if (envPath) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

const app = createApp();

// Serve built frontend assets when running production bundle.
const candidateClientDist = candidateRoots
  .map((root) => path.join(root, "dist/client"))
  .find((dir) => fs.existsSync(path.join(dir, "index.html")));

if (candidateClientDist) {
  app.use(express.static(candidateClientDist));
  app.get("/{*splat}", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(candidateClientDist, "index.html"));
  });
}

const port = Number(process.env.PORT || 3001);

app.listen(port, () => {
  console.log(`FixFirst server listening on http://localhost:${port}`);
});
