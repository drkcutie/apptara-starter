export const enumMessage =
  'Enums are banned. Use a union of string literals instead, for example type Status = "draft" | "published".';

const nextJsDefaultExportFiles = [
  "**/*.config.{js,mjs,cjs,ts,mts,cts}",
  "**/app/**/{page,layout,template,loading,error,global-error,not-found,forbidden,unauthorized,default}.{ts,tsx}",
  "**/app/**/{icon,apple-icon,opengraph-image,twitter-image,sitemap,robots,manifest}.{ts,tsx}",
];

const generatedFiles = ["packages/api-client/src/schema.ts"];

export const naming = [
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    ignores: generatedFiles,
    rules: {
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "default",
          format: ["camelCase"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        { selector: "import", format: ["camelCase", "PascalCase"] },
        { selector: ["variable", "function"], format: ["camelCase", "PascalCase"] },
        {
          selector: "variable",
          types: ["boolean"],
          format: ["PascalCase"],
          prefix: ["is", "has", "can", "should"],
        },
        { selector: "typeLike", format: ["PascalCase"] },
        {
          selector: "objectLiteralProperty",
          format: ["camelCase", "PascalCase", "UPPER_CASE"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid",
        },
        {
          selector: ["objectLiteralProperty", "typeProperty"],
          modifiers: ["requiresQuotes"],
          format: null,
        },
      ],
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
      "no-restricted-syntax": ["error", { selector: "TSEnumDeclaration", message: enumMessage }],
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
    },
  },
  {
    files: nextJsDefaultExportFiles,
    rules: { "no-restricted-exports": "off" },
  },
];
