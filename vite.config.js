import { readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import { createAltchaChallenge } from "./api/altcha-core.js";

const API_ENV_KEYS = [
  "ALTCHA_HMAC_KEY",
  "SKIP_ALTCHA_LOCALHOST",
  "SKIP_RECAPTCHA_LOCALHOST",
  "EMAIL_USER",
  "EMAIL_PASS",
  "CLIENT_ID",
  "CLIENT_SECRET",
  "REFRESH_TOKEN",
  "REDIRECT_URI",
  "CV_BASE_URL",
  "CV_FILENAME_PREFIX",
];

function applyApiEnv(mode) {
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of API_ENV_KEYS) {
    if (env[key] && !process.env[key]) {
      process.env[key] = env[key];
    }
  }
}

// Puts the English texts from src/i18n/en.json into the page, so crawlers and
// visitors without JavaScript get a complete page and the texts live in one place.
function staticTexts() {
  const escape = (text) =>
    text.replace(/&(?!\w+;)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  return {
    name: "static-texts",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const file = new URL("./src/i18n/en.json", import.meta.url);
        const dictionary = JSON.parse(readFileSync(file, "utf8"));
        const text = (path) => {
          const value = path.split(".").reduce((node, key) => node?.[key], dictionary);
          if (typeof value !== "string") throw new Error(`Missing text in en.json: ${path}`);
          return value;
        };

        return html
          .replace(/%([a-z]\w*(?:\.\w+)+)%/gi, (_, path) => escape(text(path)))
          .replace(/(<[^>]*\sdata-i18n="([^"]+)"[^>]*>)(?=<\/)/g, (tag, _, path) => tag + escape(text(path)))
          .replace(/(<[^>]*\sdata-i18n-html="([^"]+)"[^>]*>)(?=<\/)/g, (tag, _, path) => tag + text(path))
          .replace(/\sdata-i18n-(aria|alt|placeholder)="([^"]+)"/g, (attribute, kind, path) => {
            const name = kind === "aria" ? "aria-label" : kind;
            return `${attribute} ${name}="${escape(text(path))}"`;
          });
      },
    },
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function vercelLikeResponse(res) {
  return {
    status(code) {
      res.statusCode = code;
      return this;
    },
    json(data) {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
      return this;
    },
  };
}

async function apiDevMiddleware(req, res, next) {
  const url = req.url?.split("?")[0];

  if (url === "/api/altcha") {
    if (req.method !== "GET") {
      res.statusCode = 405;
      res.end();
      return;
    }

    try {
      const challenge = await createAltchaChallenge();
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify(challenge));
    } catch (error) {
      console.error("ALTCHA challenge error:", error);
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "ALTCHA challenge failed" }));
    }
    return;
  }

  if (url === "/api/cv") {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.statusCode = 405;
      res.end();
      return;
    }

    try {
      const { default: handler } = await import(`${process.cwd()}/api/cv.js`);
      await handler(req, res);
    } catch (error) {
      console.error("CV API error:", error);
      if (!res.writableEnded) {
        res.statusCode = 502;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "CV is temporarily unavailable." }));
      }
    }
    return;
  }

  if (url === "/api/send") {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.end();
      return;
    }

    try {
      req.body = await readJsonBody(req);
      const sendSpecifier = `${process.cwd()}/api/send.js`;
      const { default: handler } = await import(sendSpecifier);
      await handler(req, vercelLikeResponse(res));
    } catch (error) {
      console.error("Send API error:", error);
      if (!res.writableEnded) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "Submit error." }));
      }
    }
    return;
  }

  next();
}

function apiDevPlugin() {
  return {
    name: "api-dev-endpoints",
    config(_, { mode }) {
      applyApiEnv(mode);
    },
    configureServer(server) {
      server.middlewares.use(apiDevMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(apiDevMiddleware);
    },
  };
}

export default defineConfig(({ command }) => ({
  build: {
    rollupOptions: {
      input: ["index.html", "privacy/index.html"],
    },
  },
  plugins: command === "serve" ? [staticTexts(), apiDevPlugin()] : [staticTexts()],
}));
