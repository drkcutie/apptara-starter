import { parse } from "shell-quote";

export type Segment = { words: string[]; writtenFiles: string[] };

const wrapperCommands = new Set(["sudo", "env", "command", "nohup", "time", "xargs", "exec"]);
const writeRedirects = new Set([">", ">>", ">|", "&>", "&>>", ">&"]);
const readRedirects = new Set(["<", "<<", "<<<", "<&"]);

export function splitCommand(command: string): Segment[] {
  const segments: Segment[] = [];
  for (const line of command.split("\n")) {
    let current: Segment = { words: [], writtenFiles: [] };
    const entries = parse(line, (name) => `$${name}`);
    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];
      if (entry === undefined) {
        continue;
      }
      if (typeof entry === "string") {
        current.words.push(entry);
      } else if ("comment" in entry) {
        break;
      } else if (entry.op === "glob") {
        current.words.push(entry.pattern);
      } else if (writeRedirects.has(entry.op) || readRedirects.has(entry.op)) {
        const target = entries[index + 1];
        if (typeof target === "string") {
          index += 1;
          const isDescriptor = entry.op === ">&" && /^(\d+|-)$/.test(target);
          if (writeRedirects.has(entry.op) && !isDescriptor) {
            current.writtenFiles.push(target);
          }
        }
        if (/^\d+$/.test(current.words.at(-1) ?? "")) {
          current.words.pop();
        }
      } else {
        segments.push(current);
        current = { words: [], writtenFiles: [] };
      }
    }
    segments.push(current);
  }
  return segments.filter((segment) => segment.words.length > 0 || segment.writtenFiles.length > 0);
}

export function programWords(words: string[]): string[] {
  const start = words.findIndex(
    (word) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(word) && !wrapperCommands.has(word),
  );
  return start === -1 ? [] : words.slice(start);
}
