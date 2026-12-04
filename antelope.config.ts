import { defineConfig } from "@antelopejs/interface-core/config";

const UNDELIVERABLE_SMTP_HOST = "no-smtp-host-set.invalid";
const SMTP_SUBMISSION_PORT = 587;

export default defineConfig({
  name: "template-dms",
  envOverrides: {
    DATABASE_URL: "modules.postgres.config.url",
    JWT_SECRET: "modules.dms.config.auth.jwtSecret",
    AUTH_JWT_SECRET: "modules.auth-jwt.config.secret",
    DMS_BOOTSTRAP_SECRET: "modules.dms.config.frontend.bootstrapSecret",
    DMS_CLIENT_BASE_URL: "modules.dms.config.clientBaseUrl",
    API_PUBLIC_BASE_URL: "modules.api.config.publicBaseUrl",
    DMS_HTML_RENDER_SECRET: "modules.dms.config.htmlRender.serviceSecret",
    FILE_STORAGE_PATH: "modules.file-storage-local.config.storagePath",
    ANTELOPE_CLOUD_SECRET_KEY: "modules.dms-antelope-cloud.config.secretKey",
    ANTELOPE_CLOUD_API_URL: "modules.dms-antelope-cloud.config.apiUrl",
    ANTELOPE_CLOUD_TOKEN: "modules.dms-antelope-cloud.config.managed.token",
    ANTELOPE_CLOUD_PROJECT_ID:
      "modules.dms-antelope-cloud.config.managed.projectId",
  },
  environments: {
    production: {
      envOverrides: {
        SMTP_HOST: [
          "modules.nodemailer.config.host",
          "modules.template-dms.config.smtpHost",
        ],
        SMTP_USER: "modules.nodemailer.config.auth.user",
        SMTP_PASSWORD: "modules.nodemailer.config.auth.pass",
        SMTP_FROM: "modules.nodemailer.config.defaults.from",
      },
      modules: {
        "auth-jwt": { config: { secret: "" } },
        "template-dms": { config: { smtpHost: "" } },
        nodemailer: {
          config: {
            ethereal: false,
            host: UNDELIVERABLE_SMTP_HOST,
            port: SMTP_SUBMISSION_PORT,
          },
        },
      },
    },
  },
  modules: {
    "template-dms": {
      source: {
        type: "local",
        path: ".",
        watchDir: ["src"],
        installCommand: ["pnpm install", "pnpm exec tsc"],
        reloadCommand: ["pnpm exec tsc"],
      },
    },

    dms: {
      source: {
        type: "package",
        package: "@antelopejs/dms",
        version: ">=0.25.0 <0.26.0",
      },
      config: {
        apiBaseUrl: "${@api.API_PUBLIC_BASE_URL}",
        mcp: { backendUrl: "${@api.API_LOCAL_BASE_URL}" },
        builder: { projectRoot: __dirname },
        homepage: "/home",
        meta: {
          title: "AntelopeJS DMS",
          description: "AntelopeJS DMS template",
        },
        auth: {
          jwtSecret: "dev",
        },
        frontend: {
          bootstrapSecret: "",
        },
      },
    },
    "dms-assistant": {
      source: {
        type: "package",
        package: "@antelopejs/dms-assistant",
        version: "<0.5.0",
      },
      config: {
        backendUrl: "${@api.API_LOCAL_BASE_URL}",
      },
    },
    "dms-antelope-cloud": {
      source: {
        type: "package",
        package: "@antelopejs/dms-antelope-cloud",
        version: ">=0.1.2 <0.2.0",
      },
      config: {
        repositoryPath: __dirname,
      },
    },

    postgres: {
      source: {
        type: "package",
        package: "@antelopejs/postgres",
        version: ">=0.4.6 <0.5.0",
      },
      config: {
        url: "postgres://postgres:postgres@localhost:5432/dms",
      },
    },
    "auth-jwt": {
      source: {
        type: "package",
        package: "@antelopejs/auth-jwt",
        version: "~1.1.3",
      },
      config: {
        secret: "dev",
      },
    },
    api: {
      source: {
        type: "package",
        package: "@antelopejs/api",
        version: "~1.7.10",
      },
      config: {
        servers: [{ protocol: "http", port: 5010 }],
      },
    },
    "file-storage-local": {
      source: {
        type: "package",
        package: "@antelopejs/file-storage-local",
        version: ">=0.2.3 <0.3.0",
      },
      config: {
        storagePath: ".antelope/file-storage",
        baseUrl: "${@api.API_PUBLIC_BASE_URL}",
        defaultVisibility: "private",
      },
    },
    nodemailer: {
      source: {
        type: "package",
        package: "@antelopejs/nodemailer",
        version: ">=0.0.15 <0.1.0",
      },
      config: {
        ethereal: true,
      },
    },
  },
});
