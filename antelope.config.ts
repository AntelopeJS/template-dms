import { defineConfig } from "@antelopejs/interface-core/config";

export default defineConfig({
  name: "template-dms",
  envOverrides: {
    DATABASE_URL: "modules.postgres.config.url",
    JWT_SECRET: "modules.dms.config.auth.jwtSecret",
    AUTH_JWT_SECRET: "modules.auth-jwt.config.secret",
    DMS_BOOTSTRAP_SECRET: "modules.dms.config.frontend.bootstrapSecret",
    DMS_CLIENT_BASE_URL: "modules.dms.config.clientBaseUrl",
    DMS_CLIENT_IP_HEADER: "modules.dms.config.auth.clientIpHeader",
    API_PUBLIC_BASE_URL: "modules.api.config.publicBaseUrl",
    DMS_HTML_RENDER_SECRET: "modules.dms.config.htmlRender.serviceSecret",
    SMTP_HOST: "modules.nodemailer.config.host",
    SMTP_USER: "modules.nodemailer.config.auth.user",
    SMTP_PASSWORD: "modules.nodemailer.config.auth.pass",
    SMTP_FROM: "modules.nodemailer.config.defaults.from",
    FILE_STORAGE_PATH: "modules.file-storage-local.config.storagePath",
    ANTELOPE_CLOUD_SECRET_KEY: "modules.dms-antelope-cloud.config.secretKey",
    ANTELOPE_CLOUD_API_URL: "modules.dms-antelope-cloud.config.apiUrl",
    ANTELOPE_CLOUD_TOKEN: "modules.dms-antelope-cloud.config.managed.token",
    ANTELOPE_CLOUD_PROJECT_ID:
      "modules.dms-antelope-cloud.config.managed.projectId",
  },
  environments: {
    production: {
      modules: { "auth-jwt": { config: { secret: "" } } },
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
        version: "~0.33.0",
      },
      config: {
        apiBaseUrl: "${@api.API_PUBLIC_BASE_URL}",
        mcp: { backendUrl: "${@api.API_LOCAL_BASE_URL}" },
        builder: { projectRoot: __dirname },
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
        version: "~0.12.0",
      },
      config: {
        backendUrl: "${@api.API_LOCAL_BASE_URL}",
      },
    },
    "dms-antelope-cloud": {
      source: {
        type: "package",
        package: "@antelopejs/dms-antelope-cloud",
        version: "~0.8.0",
      },
      config: {
        repositoryPath: __dirname,
      },
    },

    postgres: {
      source: {
        type: "package",
        package: "@antelopejs/postgres",
        version: ">=0.4.13 <0.5.0",
      },
      config: {
        url: "postgres://postgres:postgres@localhost:5432/dms",
      },
    },
    "event-store-database": {
      source: {
        type: "package",
        package: "@antelopejs/event-store-database",
        version: "~0.1.0",
      },
    },
    "auth-jwt": {
      source: {
        type: "package",
        package: "@antelopejs/auth-jwt",
        version: "~1.3.1",
      },
      config: {
        secret: "dev",
      },
    },
    api: {
      source: {
        type: "package",
        package: "@antelopejs/api",
        version: "~1.10.0",
      },
      config: {
        servers: [{ protocol: "http", port: 5010 }],
      },
    },
    "file-storage-local": {
      source: {
        type: "package",
        package: "@antelopejs/file-storage-local",
        version: ">=0.3.0 <0.4.0",
      },
      config: {
        storagePath: ".antelope/file-storage",
        baseUrl: "${@api.API_PUBLIC_BASE_URL}",
        defaultVisibility: "private",
        stagingExpiration: 24 * 60 * 60,
      },
    },
    nodemailer: {
      source: {
        type: "package",
        package: "@antelopejs/nodemailer",
        version: "~0.1.0",
      },
      config: {
        ethereal: "${@template-dms.MAIL_ETHEREAL}",
        port: "${@template-dms.SMTP_PORT}",
      },
    },
  },
});
