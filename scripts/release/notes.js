// @ts-check
// Release notes from a tuple plus the human-written releases/<v>/notes.md.
//   node scripts/release/notes.js --version=<v> [--tuple=releases/<v>/tuple.json] [--notes=releases/<v>/notes.md] [--out=<file>]
// notes.md has two level-2 sections, "## What's new" and "## Known issues": short plain bullets for players, not developers.
// Component versions go in a collapsed block at the end.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** @typedef {{ name: string, version: string, commit: string }} Component */
/** @typedef {{ product: string, assembly: { name: string, commit: string }, components: Component[] }} TupleLike */

/**
 * Pull the body of a level-2 section out of markdown.
 * @param {string} markdown @param {string} title
 */
export function section(markdown, title) {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.trim().toLowerCase() === `## ${title}`.toLowerCase());
  if (start < 0) return "";
  const end = lines.findIndex((line, index) => index > start && /^##\s/u.test(line));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n").trim();
}

/**
 * @param {TupleLike} tuple @param {string} humanNotes
 * @returns {string}
 */
export function buildNotes(tuple, humanNotes) {
  const rows = [
    { name: tuple.assembly.name, version: tuple.product, commit: tuple.assembly.commit },
    ...tuple.components
  ].map((c) => `| ${c.name} | ${c.version} | \`${c.commit.slice(0, 12)}\` |`);
  return [
    `# AeroBeat ${tuple.product}`,
    "",
    "## What's new",
    "",
    section(humanNotes, "What's new") || "_No notes._",
    "",
    "## Known issues",
    "",
    section(humanNotes, "Known issues") || "None known.",
    "",
    "<details><summary>Component versions</summary>",
    "",
    "| Component | Version | Commit |",
    "|---|---|---|",
    ...rows,
    "",
    "</details>",
    ""
  ].join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  /** @type {Record<string, string>} */
  const options = Object.fromEntries(process.argv.slice(2).map((arg) => /^--([^=]+)=(.*)$/u.exec(arg)).filter((m) => m !== null).map((m) => [m[1], m[2]]));
  const version = options.version;
  if (!version) { console.error("usage: node scripts/release/notes.js --version=<v> [--tuple=] [--notes=] [--out=]"); process.exit(2); }
  const tuplePath = options.tuple ?? `releases/${version}/tuple.json`;
  const notesPath = options.notes ?? `releases/${version}/notes.md`;
  const human = existsSync(notesPath) ? readFileSync(notesPath, "utf8") : "";
  if (!human) console.error(`warning: ${notesPath} not found; notes will be empty`);
  const markdown = buildNotes(JSON.parse(readFileSync(tuplePath, "utf8")), human);
  if (options.out) writeFileSync(options.out, markdown); else process.stdout.write(markdown);
}
