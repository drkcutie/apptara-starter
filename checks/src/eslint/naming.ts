import type { Linter } from "eslint";
import tseslint from "typescript-eslint";

export const typeScriptFiles = "**/*.{ts,tsx,mts,cts}";

const generatedFiles = ["packages/api-client/src/schema.ts"];

const nextJsDefaultExportFiles = [
  "**/*.config.{js,mjs,cjs,ts,mts,cts}",
  "**/app/**/{page,layout,template,loading,error,global-error,not-found,forbidden,unauthorized,default}.{ts,tsx}",
  "**/app/**/{icon,apple-icon,opengraph-image,twitter-image,sitemap,robots,manifest}.{ts,tsx}",
];

export const tsEnumsMessage =
  'Enums are banned. Use a union of string literals instead, for example type Status = "draft" | "published".';

export const tsDefaultExportsMessage =
  "Default exports are banned. Use a named export instead, for example export function NoteList(); only Next.js files such as page.tsx and *.config.ts may default-export.";

export const tsVagueNamesMessage =
  "Vague names such as data, temp, result and item are banned. Use a name that says what the value is instead, for example notes instead of data.";

export const tsIdentifierCaseMessage =
  "UPPER_CASE, snake_case and underscore-prefixed identifiers are banned. Use camelCase instead, or PascalCase for types and React components, for example maxRetries instead of MAX_RETRIES.";

export const tsBooleanPrefixMessage =
  "Boolean variables without an is, has, can or should prefix are banned. Use a prefixed name instead, for example isLoading instead of loading.";

function typeScriptConfig(name: string, rules: Linter.RulesRecord): Linter.Config {
  return {
    name,
    files: [typeScriptFiles],
    ignores: generatedFiles,
    languageOptions: { parser: tseslint.parser },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules,
  };
}

export const tsEnumsConfig: Linter.Config[] = [
  typeScriptConfig("ts-enums", {
    "no-restricted-syntax": ["error", { selector: "TSEnumDeclaration", message: tsEnumsMessage }],
  }),
];

export const tsDefaultExportsConfig: Linter.Config[] = [
  typeScriptConfig("ts-default-exports", {
    "no-restricted-exports": [
      "error",
      {
        restrictDefaultExports: {
          direct: true,
          named: true,
          defaultFrom: true,
          namedFrom: true,
          namespaceFrom: true,
        },
      },
    ],
  }),
  {
    name: "ts-default-exports/next-js-files",
    files: nextJsDefaultExportFiles,
    rules: { "no-restricted-exports": "off" },
  },
];

export const tsVagueNamesConfig: Linter.Config[] = [
  typeScriptConfig("ts-vague-names", {
    "id-denylist": [
      "error",
      "data",
      "temp",
      "tmp",
      "result",
      "results",
      "item",
      "items",
      "info",
      "stuff",
      "obj",
      "val",
    ],
  }),
];

const identifierCaseOptions = [
  {
    selector: "default",
    format: ["camelCase"],
    leadingUnderscore: "forbid",
    trailingUnderscore: "forbid",
  },
  { selector: "import", format: ["camelCase", "PascalCase"] },
  { selector: ["variable", "function"], format: ["camelCase", "PascalCase"] },
  { selector: "typeLike", format: ["PascalCase"] },
  { selector: "objectLiteralProperty", format: ["camelCase", "PascalCase", "UPPER_CASE"] },
  { selector: "objectLiteralMethod", format: ["camelCase", "PascalCase"] },
  {
    selector: ["objectLiteralProperty", "objectLiteralMethod", "typeProperty"],
    modifiers: ["requiresQuotes"],
    format: null,
  },
];

const formatAfterPrefixIsStripped = ["PascalCase"];

const booleanPrefixOptions = {
  selector: "variable",
  types: ["boolean"],
  format: formatAfterPrefixIsStripped,
  prefix: ["is", "has", "can", "should"],
};

export const missingBooleanPrefixText = "must have one of the following prefixes";

const namingConventionConfig: Linter.Config = {
  ...typeScriptConfig("ts-naming", {
    "@typescript-eslint/naming-convention": [
      "error",
      ...identifierCaseOptions,
      booleanPrefixOptions,
    ],
  }),
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { projectService: { allowDefaultProject: ["*.ts"] } },
  },
};

export const tsIdentifierCaseConfig: Linter.Config[] = [namingConventionConfig];

export const tsBooleanPrefixConfig: Linter.Config[] = [namingConventionConfig];
