import { AST_NODE_TYPES, ESLintUtils, type TSESTree } from "@typescript-eslint/utils";
import { hackyFixMessages } from "./hacky-fix-messages.ts";

const createRule = ESLintUtils.RuleCreator.withoutDocs;
const globalObjects = new Set(["window", "globalThis", "self"]);
const unstableValueCalls = new Set([
  "Math.random",
  "Date.now",
  "performance.now",
  "crypto.randomUUID",
]);

function isIdentifierNamed(node: TSESTree.Node, names: Set<string>): boolean {
  return node.type === AST_NODE_TYPES.Identifier && names.has(node.name);
}

function propertyName(node: TSESTree.MemberExpression): string | undefined {
  return !node.computed && node.property.type === AST_NODE_TYPES.Identifier
    ? node.property.name
    : undefined;
}

function calleeName(node: TSESTree.CallExpression): string | undefined {
  const { callee } = node;
  if (callee.type !== AST_NODE_TYPES.MemberExpression) {
    return undefined;
  }
  const property = propertyName(callee);
  return callee.object.type === AST_NODE_TYPES.Identifier && property !== undefined
    ? `${callee.object.name}.${property}`
    : undefined;
}

function isUnstableValue(node: TSESTree.Node): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.CallExpression:
      return unstableValueCalls.has(calleeName(node) ?? "");
    case AST_NODE_TYPES.NewExpression:
      return isIdentifierNamed(node.callee, new Set(["Date"]));
    case AST_NODE_TYPES.TemplateLiteral:
      return node.expressions.some(isUnstableValue);
    case AST_NODE_TYPES.BinaryExpression:
      return isUnstableValue(node.left) || isUnstableValue(node.right);
    default:
      return false;
  }
}

function jsxAttributeName(node: TSESTree.JSXAttribute): string {
  return node.name.type === AST_NODE_TYPES.JSXIdentifier ? node.name.name : node.name.name.name;
}

export const noDomAccess = createRule({
  meta: {
    type: "problem",
    messages: { banned: hackyFixMessages.domAccess },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    return {
      "Program:exit"() {
        const globalScope = context.sourceCode.scopeManager?.globalScope;
        if (globalScope === null || globalScope === undefined) {
          return;
        }
        const resolved = globalScope.set.get("document")?.references ?? [];
        const unresolved = globalScope.through.filter(
          (reference) => reference.identifier.name === "document",
        );
        for (const reference of new Set([...resolved, ...unresolved])) {
          context.report({ node: reference.identifier, messageId: "banned" });
        }
      },
      MemberExpression(node) {
        if (isIdentifierNamed(node.object, globalObjects) && propertyName(node) === "document") {
          context.report({ node, messageId: "banned" });
        }
      },
    };
  },
});

export const noPageReload = createRule({
  meta: {
    type: "problem",
    messages: { banned: hackyFixMessages.pageReload },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression || propertyName(callee) !== "reload") {
          return;
        }
        const target = callee.object;
        const isLocation =
          isIdentifierNamed(target, new Set(["location"])) ||
          (target.type === AST_NODE_TYPES.MemberExpression && propertyName(target) === "location");
        if (isLocation) {
          context.report({ node, messageId: "banned" });
        }
      },
    };
  },
});

export const noForcedRerender = createRule({
  meta: {
    type: "problem",
    messages: { banned: hackyFixMessages.forcedRerender },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    return {
      JSXAttribute(node) {
        const { value } = node;
        if (
          jsxAttributeName(node) === "key" &&
          value?.type === AST_NODE_TYPES.JSXExpressionContainer &&
          isUnstableValue(value.expression)
        ) {
          context.report({ node, messageId: "banned" });
        }
      },
      CallExpression(node) {
        if (
          node.callee.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(node.callee) === "forceUpdate"
        ) {
          context.report({ node, messageId: "banned" });
        }
      },
    };
  },
});

export const noHydrationSuppression = createRule({
  meta: {
    type: "problem",
    messages: { banned: hackyFixMessages.hydrationSuppression },
    schema: [],
    defaultOptions: [],
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (jsxAttributeName(node) === "suppressHydrationWarning") {
          context.report({ node, messageId: "banned" });
        }
      },
    };
  },
});
