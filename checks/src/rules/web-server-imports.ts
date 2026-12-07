import { describeReference, loadCodeMap } from "../boundaries.ts";
import type { Reference } from "../boundaries.ts";
import type { Rule } from "../rule.ts";

const databaseAndServerModules = new Set([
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
]);

function moduleName(specifier: string): string {
  const segments = specifier.split("/");
  return specifier.startsWith("@") ? segments.slice(0, 2).join("/") : (segments[0] ?? "");
}

export const rule: Rule = {
  id: "web-server-imports",
  message:
    "Database and server code in the web app is banned. Use the generated API client from @repo/api-client instead, called from the Feature's api/ folder.",
  run: (project) => {
    const { references, rustApps, typescriptApps } = loadCodeMap(project);
    const reachesServer = ({ path, specifier, to }: Reference): boolean => {
      if (to?.kind === "crate") {
        return true;
      }
      const targetApp = to !== undefined && "app" in to ? to.app : undefined;
      if (targetApp !== undefined && rustApps.has(targetApp)) {
        return true;
      }
      return path === undefined && databaseAndServerModules.has(moduleName(specifier));
    };
    return references
      .filter(({ from }) => "app" in from && typescriptApps.has(from.app))
      .filter(reachesServer)
      .map((reference) => ({ location: describeReference(reference) }));
  },
};
