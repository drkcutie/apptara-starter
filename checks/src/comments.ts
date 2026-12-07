import ts from "typescript";

export type Comment = {
  start: number;
  text: string;
};

type Language = {
  findComments: (file: string, text: string) => Comment[];
  isAllowed: (comment: Comment) => boolean;
};

const slashExternal = /^\/\/ external: https:\/\/\S+$/;
const dashExternal = /^-- external: https:\/\/\S+$/;
const sqlxNoTransaction = "-- no-transaction";
const identifierCharacter = /[A-Za-z0-9_]/;

function findTypescriptComments(file: string, text: string, kind: ts.ScriptKind): Comment[] {
  const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const found = new Map<number, Comment>();
  const collect = (start: number, end: number): void => {
    found.set(start, { start, text: text.slice(start, end) });
  };
  const visit = (node: ts.Node): void => {
    if (ts.isJsxText(node)) {
      return;
    }
    ts.forEachTrailingCommentRange(text, node.pos, collect);
    ts.forEachLeadingCommentRange(text, node.pos, collect);
    for (const child of node.getChildren(sourceFile)) {
      visit(child);
    }
  };
  visit(sourceFile);
  return [...found.values()].sort((left, right) => left.start - right.start);
}

function lineEnd(text: string, start: number): number {
  const newline = text.indexOf("\n", start);
  return newline === -1 ? text.length : newline;
}

function nestedBlockEnd(text: string, start: number): number {
  let depth = 0;
  let index = start;
  while (index < text.length) {
    if (text.startsWith("/*", index)) {
      depth += 1;
      index += 2;
    } else if (text.startsWith("*/", index)) {
      depth -= 1;
      index += 2;
      if (depth === 0) {
        return index;
      }
    } else {
      index += 1;
    }
  }
  return text.length;
}

function escapedQuoteEnd(text: string, start: number, quote: string): number {
  let index = start + 1;
  while (index < text.length) {
    if (text[index] === "\\") {
      index += 2;
    } else if (text[index] === quote) {
      return index + 1;
    } else {
      index += 1;
    }
  }
  return text.length;
}

function doubledQuoteEnd(text: string, start: number, quote: string): number {
  let index = start + 1;
  while (index < text.length) {
    if (text[index] === quote && text[index + 1] === quote) {
      index += 2;
    } else if (text[index] === quote) {
      return index + 1;
    } else {
      index += 1;
    }
  }
  return text.length;
}

function closingEnd(text: string, from: number, closing: string): number {
  const found = text.indexOf(closing, from);
  return found === -1 ? text.length : found + closing.length;
}

function identifierEnd(text: string, start: number): number {
  let index = start;
  while (index < text.length && identifierCharacter.test(text[index] ?? "")) {
    index += 1;
  }
  return index;
}

function rustRawStringEnd(text: string, start: number): number | undefined {
  const opening = /(?:br|cr|r)(#*)"/y;
  opening.lastIndex = start;
  const match = opening.exec(text);
  if (match === null) {
    return undefined;
  }
  return closingEnd(text, start + match[0].length, `"${match[1] ?? ""}`);
}

function rustQuoteEnd(text: string, start: number): number {
  if (text[start + 1] === "\\") {
    return closingEnd(text, start + 3, "'");
  }
  const codePoint = text.codePointAt(start + 1);
  const width = codePoint !== undefined && codePoint > 0xffff ? 2 : 1;
  return text[start + 1 + width] === "'" ? start + 2 + width : start + 1;
}

function findRustComments(text: string): Comment[] {
  const comments: Comment[] = [];
  let index = 0;
  while (index < text.length) {
    const character = text[index] ?? "";
    if (text.startsWith("//", index)) {
      const end = lineEnd(text, index);
      comments.push({ start: index, text: text.slice(index, end) });
      index = end;
    } else if (text.startsWith("/*", index)) {
      const end = nestedBlockEnd(text, index);
      comments.push({ start: index, text: text.slice(index, end) });
      index = end;
    } else if (character === '"') {
      index = escapedQuoteEnd(text, index, '"');
    } else if (character === "'") {
      index = rustQuoteEnd(text, index);
    } else if (identifierCharacter.test(character)) {
      index = rustRawStringEnd(text, index) ?? identifierEnd(text, index);
    } else {
      index += 1;
    }
  }
  return comments;
}

function sqlDollarQuoteEnd(text: string, start: number): number | undefined {
  const opening = /\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/y;
  opening.lastIndex = start;
  const match = opening.exec(text);
  return match === null ? undefined : closingEnd(text, start + match[0].length, match[0]);
}

function findSqlComments(text: string): Comment[] {
  const comments: Comment[] = [];
  let index = 0;
  while (index < text.length) {
    const character = text[index] ?? "";
    if (text.startsWith("--", index)) {
      const end = lineEnd(text, index);
      comments.push({ start: index, text: text.slice(index, end) });
      index = end;
    } else if (text.startsWith("/*", index)) {
      const end = nestedBlockEnd(text, index);
      comments.push({ start: index, text: text.slice(index, end) });
      index = end;
    } else if (character === "'" || character === '"') {
      index = doubledQuoteEnd(text, index, character);
    } else if (character === "$") {
      index = sqlDollarQuoteEnd(text, index) ?? index + 1;
    } else if (identifierCharacter.test(character)) {
      const end = identifierEnd(text, index);
      const isEscapeString = end === index + 1 && /[eE]/.test(character) && text[end] === "'";
      index = isEscapeString ? escapedQuoteEnd(text, end, "'") : end;
    } else {
      index += 1;
    }
  }
  return comments;
}

function typescript(kind: ts.ScriptKind): Language {
  return {
    findComments: (file, text) => findTypescriptComments(file, text, kind),
    isAllowed: (comment) => slashExternal.test(comment.text),
  };
}

const rust: Language = {
  findComments: (_file, text) => findRustComments(text),
  isAllowed: (comment) => slashExternal.test(comment.text),
};

const sql: Language = {
  findComments: (_file, text) => findSqlComments(text),
  isAllowed: (comment) =>
    dashExternal.test(comment.text) || (comment.start === 0 && comment.text === sqlxNoTransaction),
};

const languages: Record<string, Language> = {
  ".ts": typescript(ts.ScriptKind.TS),
  ".mts": typescript(ts.ScriptKind.TS),
  ".cts": typescript(ts.ScriptKind.TS),
  ".tsx": typescript(ts.ScriptKind.TSX),
  ".js": typescript(ts.ScriptKind.JS),
  ".mjs": typescript(ts.ScriptKind.JS),
  ".cjs": typescript(ts.ScriptKind.JS),
  ".jsx": typescript(ts.ScriptKind.JSX),
  ".rs": rust,
  ".sql": sql,
};

export function findBannedComments(file: string, text: string): Comment[] {
  const dot = file.lastIndexOf(".");
  const language = dot === -1 ? undefined : languages[file.slice(dot)];
  if (language === undefined) {
    return [];
  }
  return language.findComments(file, text).filter((comment) => !language.isAllowed(comment));
}
