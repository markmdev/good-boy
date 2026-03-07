import { jsonrepair } from "jsonrepair";

function stripCodeFences(raw: string) {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function extractFirstJsonBlock(raw: string) {
  const start = raw.search(/[{\[]/);

  if (start === -1) {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  let opening = "";

  for (let index = start; index < raw.length; index += 1) {
    const character = raw[index];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (character === "\\") {
      escaped = true;
      continue;
    }

    if (character === '"') {
      inString = !inString;
      continue;
    }

    if (inString) {
      continue;
    }

    if (!opening && (character === "{" || character === "[")) {
      opening = character;
      depth = 1;
      continue;
    }

    if (character === "{" || character === "[") {
      depth += 1;
      continue;
    }

    if (character === "}" || character === "]") {
      depth -= 1;

      if (depth === 0) {
        return raw.slice(start, index + 1);
      }
    }
  }

  return raw.slice(start);
}

function normalizeCandidate(raw: string) {
  const stripped = stripCodeFences(raw);
  const extracted = extractFirstJsonBlock(stripped);

  return Array.from(new Set([stripped, extracted].filter(Boolean))) as string[];
}

export function parseModelJson<T>(raw: string, sourceLabel: string): T {
  const candidates = normalizeCandidate(raw);
  const errors: string[] = [];

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as T;
    } catch (parseError) {
      errors.push(
        parseError instanceof Error ? parseError.message : "Unknown JSON.parse failure",
      );
    }

    try {
      return JSON.parse(jsonrepair(candidate)) as T;
    } catch (repairError) {
      errors.push(
        repairError instanceof Error ? repairError.message : "Unknown jsonrepair failure",
      );
    }
  }

  throw new Error(
    `${sourceLabel} returned invalid JSON. ${errors[0] ?? "Could not parse response."} Raw: ${raw.slice(0, 280)}`,
  );
}
