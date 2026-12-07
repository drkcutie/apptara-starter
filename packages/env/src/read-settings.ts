import type { z } from "zod";

type SettingsSchema = z.ZodObject<Record<string, z.ZodType<string>>>;

function isBlank(value: string | undefined): boolean {
  return value === undefined || value.trim() === "";
}

export function readSettings<Schema extends SettingsSchema>(
  schema: Schema,
  environment: Record<string, string | undefined>,
): z.output<Schema> {
  const names = Object.keys(schema.shape);
  const missingNames = names.filter((name) => isBlank(environment[name]));
  const parsed = schema.safeParse(
    Object.fromEntries(names.map((name) => [name, environment[name]])),
  );
  if (parsed.success && missingNames.length === 0) {
    return parsed.data;
  }
  const problems: string[] = [];
  if (missingNames.length > 0) {
    problems.push(
      `Missing required settings: ${missingNames.join(", ")}. Set them in the environment; .env.example lists every name`,
    );
  }
  const invalidNames = new Set(
    (parsed.error?.issues ?? [])
      .map((issue) => String(issue.path[0]))
      .filter((name) => !missingNames.includes(name)),
  );
  for (const name of invalidNames) {
    const expected = schema.shape[name]?.description ?? "valid";
    problems.push(`${name} must be ${expected}, got "${environment[name] ?? ""}"`);
  }
  throw new Error(`${problems.join(". ")}.`);
}
