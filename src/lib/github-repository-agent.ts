import "server-only";

import type { ChatCompletionTool } from "openai/resources/chat/completions";

type TreeEntry = { path: string; type: string; size?: number };
type GitHubTree = { tree?: TreeEntry[]; truncated?: boolean };
type GitHubRepo = { default_branch?: string; full_name?: string };

const MAX_FILE_BYTES = 48_000;
const MAX_TOOL_OUTPUT_CHARS = 9_000;
const TEXT_FILE = /\.(?:[cm]?[jt]sx?|json|md|mdx|css|scss|html|ya?ml|toml|sql|sh|py|go|rs|java|kt|swift|php|vue|svelte|graphql|prisma)$/i;

async function githubJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Atlas-AI-Codebase-Agent",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    if (response.status === 404) throw new Error("Repository or file not found. Confirm it is public and the path is correct.");
    if (response.status === 403 || response.status === 429) throw new Error("GitHub's public API rate limit was reached. Try again later.");
    throw new Error("GitHub could not provide repository data (HTTP " + response.status + ").");
  }
  return response.json() as Promise<T>;
}

function parsePublicRepository(input: string): { owner: string; repo: string } {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Enter a valid public GitHub URL, such as https://github.com/owner/repository.");
  }
  if (
    url.protocol !== "https:" ||
    url.hostname.toLowerCase() !== "github.com" ||
    (url.port && url.port !== "443") ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("For safety, Atlas currently supports public repositories hosted on github.com only.");
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length !== 2 || parts.some((part) => part === "." || part === "..")) {
    throw new Error("Enter the repository's main URL only: https://github.com/owner/repository.");
  }
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, "");
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(owner) || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo)) {
    throw new Error("That GitHub repository URL contains an invalid owner or repository name.");
  }
  return { owner, repo };
}

export type PublicRepositoryAgent = {
  label: string;
  tools: ChatCompletionTool[];
  execute: (name: string, rawArguments: string) => Promise<string>;
};

export async function createPublicRepositoryAgent(input: string): Promise<PublicRepositoryAgent> {
  const { owner, repo } = parsePublicRepository(input);
  const api = "https://api.github.com/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);
  const details = await githubJson<GitHubRepo>(api);
  const defaultBranch = details.default_branch;
  if (typeof defaultBranch !== "string" || !defaultBranch) throw new Error("Atlas couldn't determine this repository's default branch.");
  const branch: string = defaultBranch;
  const tree = await githubJson<GitHubTree>(api + "/git/trees/" + encodeURIComponent(branch) + "?recursive=1");
  const entries = (tree.tree ?? []).filter((entry) => entry.type === "blob");
  const files = entries.filter((entry) => TEXT_FILE.test(entry.path) && (entry.size ?? 0) <= MAX_FILE_BYTES);
  const byPath = new Map(files.map((entry) => [entry.path, entry]));
  const label = details.full_name ?? owner + "/" + repo;

  async function readRawFile(path: string): Promise<string> {
    const rawUrl = "https://raw.githubusercontent.com/" + encodeURIComponent(owner) + "/" +
      encodeURIComponent(repo) + "/" + branch.split("/").map(encodeURIComponent).join("/") + "/" +
      path.split("/").map(encodeURIComponent).join("/");
    const response = await fetch(rawUrl, { cache: "no-store", signal: AbortSignal.timeout(8_000) });
    if (!response.ok) throw new Error("GitHub couldn't read " + path + " (HTTP " + response.status + ").");
    return (await response.text()).slice(0, 12_000);
  }

  async function readFile(path: string): Promise<string> {
    const entry = byPath.get(path);
    if (!entry) return "File not available. It may be binary, too large, or absent from the repository tree.";
    const data = await githubJson<{ content?: string; encoding?: string; size?: number }>(
      api + "/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(branch),
    );
    if (data.encoding !== "base64" || !data.content) return "GitHub did not return this file as base64 text.";
    const decoded = Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
    return decoded.slice(0, 12_000);
  }

  const tools: ChatCompletionTool[] = [
    {
      type: "function",
      function: {
        name: "list_repository_files",
        description: "List paths in the connected public GitHub repository. Use this to map project structure before making claims. Optional path_prefix narrows the listing.",
        parameters: {
          type: "object",
          properties: {
            path_prefix: { type: "string", description: "Optional folder prefix, such as src/app." },
          },
          additionalProperties: false,
        },
      },
    },
    {
      type: "function",
      function: {
        name: "read_repository_file",
        description: "Read a text source/config/documentation file from the connected repository. Use exact paths returned by list_repository_files.",
        parameters: {
          type: "object",
          properties: { path: { type: "string", description: "Exact repository-relative file path." } },
          required: ["path"],
          additionalProperties: false,
        },
      },
    },
    {
      type: "function",
      function: {
        name: "search_repository",
        description: "Search file paths and source text in the connected repository for a symbol, function, error, or phrase.",
        parameters: {
          type: "object",
          properties: { query: { type: "string", description: "A distinctive symbol, function, error, or phrase." } },
          required: ["query"],
          additionalProperties: false,
        },
      },
    },
  ];

  return {
    label,
    tools,
    async execute(name, rawArguments) {
      let args: Record<string, unknown>;
      try {
        const parsed: unknown = JSON.parse(rawArguments || "{}");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
        args = parsed as Record<string, unknown>;
      } catch {
        return "Invalid tool arguments. Supply a JSON object.";
      }

      if (name === "list_repository_files") {
        const prefix = typeof args.path_prefix === "string" ? args.path_prefix.replace(/^\/+|\/+$/g, "") : "";
        const matches = files.filter((entry) => !prefix || entry.path.startsWith(prefix + "/") || entry.path === prefix);
        const listing = matches.slice(0, 100).map((entry) => entry.path).join("\n");
        return (listing || "No matching text files found.") + (matches.length > 100 ? "\n…more files omitted." : "") +
          (tree.truncated ? "\nGitHub marked this repository tree as truncated; the listing may be incomplete." : "");
      }

      if (name === "read_repository_file") {
        const path = typeof args.path === "string" ? args.path : "";
        if (!path || path.length > 300 || path.includes("..") || path.startsWith("/")) return "Invalid repository-relative path.";
        const value = await readFile(path);
        return value.slice(0, MAX_TOOL_OUTPUT_CHARS);
      }

      if (name === "search_repository") {
        const query = typeof args.query === "string" ? args.query.trim() : "";
        if (query.length < 2 || query.length > 120) return "Search query must be between 2 and 120 characters.";
        const pathMatches = files.filter((entry) => entry.path.toLowerCase().includes(query.toLowerCase())).slice(0, 30);
        const candidates = files
          .filter((entry) => TEXT_FILE.test(entry.path))
          .sort((left, right) => {
            const priority = (path: string) => {
              const lower = path.toLowerCase();
              if (lower.includes(query.toLowerCase())) return 0;
              if (/(^|\\/)(src|app|lib|components|pages|tests?)(\\/|$)/.test(lower)) return 1;
              if (/(^|\\/)(package\\.json|tsconfig\\.json|readme\\.md)$/.test(lower)) return 2;
              return 3;
            };
            return priority(left.path) - priority(right.path) || left.path.localeCompare(right.path);
          })
          .slice(0, 40);
        const matches: string[] = pathMatches.map((entry) => "PATH: " + entry.path);
        let budget = MAX_TOOL_OUTPUT_CHARS;
        for (const entry of candidates) {
          if (budget <= 0) break;
          try {
            const source = await readRawFile(entry.path);
            const index = source.toLowerCase().indexOf(query.toLowerCase());
            if (index < 0) continue;
            const excerpt = source.slice(Math.max(0, index - 450), Math.min(source.length, index + query.length + 900));
            const result = "FILE: " + entry.path + "\n" + excerpt;
            matches.push(result);
            budget -= result.length;
          } catch {
            // A single unavailable raw file should not abort the repository search.
          }
        }
        return matches.join("\n\n---\n\n").slice(0, MAX_TOOL_OUTPUT_CHARS) ||
          "No matches found in the 40 highest-priority text files scanned. Use list_repository_files to identify likely folders, then read_repository_file on specific paths.";
      }

      return "Unknown repository tool.";
    },
  };
}
