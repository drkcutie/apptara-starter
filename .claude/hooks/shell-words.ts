type Token = { kind: "word" | "separator" | "redirect"; value: string };

export type Segment = { words: string[]; writtenFiles: string[] };

const wrapperCommands = new Set(["sudo", "env", "command", "nohup", "time", "xargs", "exec"]);

export function splitCommand(command: string): Segment[] {
  const segments: Segment[] = [];
  let current: Segment = { words: [], writtenFiles: [] };
  const tokens = tokenize(command);
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token === undefined) {
      continue;
    }
    if (token.kind === "redirect") {
      const target = tokens[index + 1];
      if (target?.kind === "word") {
        index += 1;
        if (token.value !== "<") {
          current.writtenFiles.push(target.value);
        }
      }
    } else if (token.kind === "separator") {
      segments.push(current);
      current = { words: [], writtenFiles: [] };
    } else {
      current.words.push(token.value);
    }
  }
  segments.push(current);
  return segments.filter((segment) => segment.words.length > 0 || segment.writtenFiles.length > 0);
}

export function programWords(words: string[]): string[] {
  const start = words.findIndex(
    (word) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(word) && !wrapperCommands.has(word),
  );
  return start === -1 ? [] : words.slice(start);
}

function tokenize(command: string): Token[] {
  const tokens: Token[] = [];
  let word = "";
  let hasWord = false;
  let quote = "";
  const flush = (): void => {
    if (hasWord) {
      tokens.push({ kind: "word", value: word });
    }
    word = "";
    hasWord = false;
  };
  for (let index = 0; index < command.length; index += 1) {
    const char = command.charAt(index);
    const next = command.charAt(index + 1);
    if (quote !== "") {
      if (char === quote) {
        quote = "";
      } else if (char === "\\" && quote === '"') {
        word += next;
        index += 1;
      } else {
        word += char;
      }
    } else if (char === "'" || char === '"') {
      quote = char;
      hasWord = true;
    } else if (char === "\\") {
      word += next;
      hasWord = true;
      index += 1;
    } else if (/\s/.test(char) && char !== "\n") {
      flush();
    } else if (char === ">" || (char === "&" && next === ">")) {
      if (/^\d+$/.test(word)) {
        word = "";
        hasWord = false;
      }
      flush();
      let operator = char;
      while (/[>&|]/.test(command.charAt(index + 1))) {
        index += 1;
        operator += command.charAt(index);
      }
      if (operator === ">&" && /[\d-]/.test(command.charAt(index + 1))) {
        while (/[\d-]/.test(command.charAt(index + 1))) {
          index += 1;
        }
      } else {
        tokens.push({ kind: "redirect", value: operator });
      }
    } else if (char === "<") {
      flush();
      while (command.charAt(index + 1) === "<") {
        index += 1;
      }
      tokens.push({ kind: "redirect", value: "<" });
    } else if (/[;&|\n()]/.test(char)) {
      flush();
      tokens.push({ kind: "separator", value: char });
    } else {
      word += char;
      hasWord = true;
    }
  }
  flush();
  return tokens;
}
