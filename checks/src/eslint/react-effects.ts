import type { ESLint, Linter, Rule } from "eslint";
import tseslint from "typescript-eslint";
import { lintedFiles } from "../eslint-rule.ts";

export const reactEffectsMessage =
  'React effects, effect hook libraries and browser timers are banned. Use a reviewed hook from @repo/react-effects instead (packages/react-effects is the only place they may appear), derive the value during render, or do the work in the event handler, for example `import { useInterval } from "@repo/react-effects"`.';

const bannedNames = new Set([
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
  "useEffectEvent",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "setImmediate",
  "clearImmediate",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "requestIdleCallback",
  "cancelIdleCallback",
  "queueMicrotask",
]);

const bannedLibraries = [
  "react-use",
  "usehooks-ts",
  "ahooks",
  "@react-hookz/web",
  "@uidotdev/usehooks",
  "@mantine/hooks",
  "use-debounce",
  "react-timer-hook",
];

function isBannedLibrary(source: unknown): boolean {
  return (
    typeof source === "string" &&
    bannedLibraries.some((library) => source === library || source.startsWith(`${library}/`))
  );
}

const noEffects: Rule.RuleModule = {
  meta: {
    type: "problem",
    messages: { banned: reactEffectsMessage },
    schema: [],
  },
  create: (context) => {
    const reportedStarts = new Set<number>();
    const reportSource = (node: Rule.Node, source: unknown) => {
      if (isBannedLibrary(source)) {
        context.report({ node, messageId: "banned" });
      }
    };
    return {
      Identifier: (node) => {
        const start = node.range?.[0] ?? -1;
        if (bannedNames.has(node.name) && !reportedStarts.has(start)) {
          reportedStarts.add(start);
          context.report({ node, messageId: "banned" });
        }
      },
      MemberExpression: (node) => {
        if (
          node.computed &&
          node.property.type === "Literal" &&
          typeof node.property.value === "string" &&
          bannedNames.has(node.property.value)
        ) {
          context.report({ node, messageId: "banned" });
        }
      },
      ImportDeclaration: (node) => {
        reportSource(node, node.source.value);
      },
      ExportNamedDeclaration: (node) => {
        reportSource(node, node.source?.value);
      },
      ExportAllDeclaration: (node) => {
        reportSource(node, node.source.value);
      },
      ImportExpression: (node) => {
        reportSource(node, node.source.type === "Literal" ? node.source.value : undefined);
      },
      CallExpression: (node) => {
        const [firstArgument] = node.arguments;
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "require" &&
          firstArgument?.type === "Literal"
        ) {
          reportSource(node, firstArgument.value);
        }
      },
    };
  },
};

const reactEffectsPlugin: ESLint.Plugin = {
  rules: { "no-effects": noEffects },
};

export const reactEffectsConfig: Linter.Config[] = [
  {
    name: "react-effects",
    files: [lintedFiles],
    ignores: ["packages/react-effects/**"],
    languageOptions: { parser: tseslint.parser },
    plugins: { "react-effects": reactEffectsPlugin },
    rules: { "react-effects/no-effects": "error" },
  },
];
