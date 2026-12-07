import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { commandName } from "@repo/verify";
import ts from "typescript";
import type { Project } from "./project.ts";

export const driverDefinitionName = "defineFeatureMap";

export type FeatureDriver = {
  path: string;
  commands: string[] | undefined;
};

function propertyKeys(objectLiteral: ts.ObjectLiteralExpression): string[] {
  return objectLiteral.properties.flatMap((property) => {
    const name = property.name;
    if (name === undefined) {
      return [];
    }
    return ts.isIdentifier(name) || ts.isStringLiteral(name) ? [name.text] : [];
  });
}

function findDefinition(node: ts.Node): ts.ObjectLiteralExpression | undefined {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === driverDefinitionName
  ) {
    const [definition] = node.arguments;
    return definition !== undefined && ts.isObjectLiteralExpression(definition)
      ? definition
      : undefined;
  }
  return ts.forEachChild(node, findDefinition);
}

function commandsIn(definition: ts.ObjectLiteralExpression): string[] {
  return definition.properties.flatMap((property) => {
    if (
      !ts.isPropertyAssignment(property) ||
      !ts.isIdentifier(property.name) ||
      !["actions", "invariants"].includes(property.name.text) ||
      !ts.isObjectLiteralExpression(property.initializer)
    ) {
      return [];
    }
    return propertyKeys(property.initializer).map(commandName);
  });
}

export function readFeatureDriver(project: Project, featureRoot: string): FeatureDriver {
  const path = `${featureRoot}/verify.ts`;
  const absolutePath = join(project.root, path);
  if (!existsSync(absolutePath)) {
    return { path, commands: [] };
  }
  const source = ts.createSourceFile(
    path,
    readFileSync(absolutePath, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const definition = findDefinition(source);
  return { path, commands: definition === undefined ? undefined : commandsIn(definition) };
}
