import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const checkEntry = fileURLToPath(new URL("../../../checks/src/main.ts", import.meta.url));
const noticePrefix = "notice unlisted-markdown: ";

function unlistedMarkdownFiles(): string[] {
  const check = spawnSync(process.execPath, [checkEntry, "--only", "unlisted-markdown"], {
    encoding: "utf8",
  });
  if (check.status !== 0) {
    throw new Error(`pnpm check --only unlisted-markdown failed:\n${check.stdout}${check.stderr}`);
  }
  return check.stdout
    .split("\n")
    .filter((line) => line.startsWith(noticePrefix))
    .map((line) => line.slice(noticePrefix.length, line.indexOf(": ", noticePrefix.length)));
}

function tableCell(text: string): string {
  return text.replaceAll("|", "\\|");
}

function origin(file: string): { addedIn: string; author: string } {
  const log = spawnSync(
    "git",
    ["log", "--follow", "--diff-filter=A", "--format=%h%x09%s%x09%as%x09%an", "--", file],
    { encoding: "utf8" },
  );
  const earliest = log.stdout.trim().split("\n").at(-1) ?? "";
  const [hash, subject, date, author] = earliest.split("\t");
  if (log.status !== 0 || hash === undefined || hash === "" || author === undefined) {
    return { addedIn: "not committed", author: "unknown" };
  }
  return { addedIn: `${hash} ${subject ?? ""} (${date ?? ""})`, author };
}

const files = unlistedMarkdownFiles();
if (files.length > 0) {
  const rows = files.map((file) => {
    const { addedIn, author } = origin(file);
    return `| \`${tableCell(file)}\` | ${tableCell(addedIn)} | ${tableCell(author)} |`;
  });
  process.stdout.write(
    ["| File | Added in | Author |", "| --- | --- | --- |", ...rows].join("\n") + "\n",
  );
}
