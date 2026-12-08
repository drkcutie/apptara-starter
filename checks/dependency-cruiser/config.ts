import type { IConfiguration, IRegularForbiddenRuleType } from "dependency-cruiser";

const feature = "^apps/([^/]+)/src/features/([^/]+)/";
const sharedHelper = "^apps/([^/]+)/src/shared/([^/]+)/";
const featureEntry = "^apps/[^/]+/src/features/[^/]+/index\\.tsx?$";
const relativeImport = {
  dependencyTypes: ["local" as const],
  dependencyTypesNot: ["aliased" as const],
};
const databaseAndServerModules = [
  "@neondatabase/serverless",
  "@prisma/client",
  "@vercel/postgres",
  "better-sqlite3",
  "drizzle-orm",
  "ioredis",
  "knex",
  "kysely",
  "mongodb",
  "mongoose",
  "mysql",
  "mysql2",
  "pg",
  "pg-pool",
  "postgres",
  "prisma",
  "redis",
  "sequelize",
  "sqlite3",
  "typeorm",
];

const messages = {
  "feature-imports-feature":
    "Importing one Feature from another is banned. Use a Next.js route that composes both Features' index.ts instead, or move the shared code into a Shared helper or its own Feature.",
  "deep-imports":
    "Deep imports into a Feature or package are banned. Use the public entry instead: @/features/<feature> for a Feature or @repo/<package> for a package.",
  "relative-escape":
    "Relative imports that leave a Feature or Shared helper folder are banned. Use an alias import instead, such as @/shared/<purpose>/<file> or @repo/<package>.",
  "app-imports":
    "Imports from one app into another app, or from a package into an app, are banned. Use a package under packages/ that both sides depend on instead, such as the generated @repo/api-client.",
  "web-server-imports":
    "Database and server code in the web app is banned. Use the generated API client from @repo/api-client instead, called from the Feature's api/ folder.",
  "shared-helper-imports":
    "Shared helpers importing a Feature are banned. Use a parameter or callback passed in by the Feature instead, so the helper stays free of business rules.",
} as const;

export type BoundaryRuleId = keyof typeof messages;

function rule(
  name: BoundaryRuleId,
  from: IRegularForbiddenRuleType["from"],
  to: IRegularForbiddenRuleType["to"],
): IRegularForbiddenRuleType {
  return { name, comment: messages[name], severity: "error", from, to };
}

export const boundaryMessages: Record<BoundaryRuleId, string> = messages;

export const importAliases: Record<string, string> = { "@": "apps/web/src" };

export const config: IConfiguration = {
  forbidden: [
    rule(
      "feature-imports-feature",
      { path: feature },
      { path: "^apps/$1/src/features/", pathNot: "^apps/$1/src/features/$2/" },
    ),
    rule(
      "deep-imports",
      { path: feature },
      {
        path: "^apps/$1/src/features/[^/]+/.",
        pathNot: ["^apps/$1/src/features/$2/", featureEntry],
      },
    ),
    rule(
      "deep-imports",
      { pathNot: "^apps/[^/]+/src/features/" },
      { path: "^apps/[^/]+/src/features/[^/]+/.", pathNot: featureEntry },
    ),
    rule("deep-imports", {}, { path: "^@repo/[^/]+/." }),
    rule("deep-imports", { pathNot: "^packages/" }, { path: "^packages/" }),
    rule(
      "deep-imports",
      { path: "^packages/([^/]+)/" },
      { path: "^packages/", pathNot: "^packages/$1/" },
    ),

    rule(
      "relative-escape",
      { path: feature },
      { ...relativeImport, pathNot: "^apps/$1/src/features/$2/" },
    ),
    rule(
      "relative-escape",
      { path: sharedHelper },
      { ...relativeImport, pathNot: "^apps/$1/src/shared/$2/" },
    ),

    rule("app-imports", { path: "^apps/([^/]+)/" }, { path: "^apps/", pathNot: "^apps/$1/" }),
    rule("app-imports", { path: "^packages/" }, { path: "^apps/" }),

    rule(
      "web-server-imports",
      { path: "^apps/" },
      { path: [`(^|/node_modules/)(${databaseAndServerModules.join("|")})(/|$)`, "^crates/"] },
    ),

    rule("shared-helper-imports", { path: sharedHelper }, { path: "^apps/$1/src/features/" }),
  ],
  options: {
    doNotFollow: { path: "node_modules" },
  },
};
