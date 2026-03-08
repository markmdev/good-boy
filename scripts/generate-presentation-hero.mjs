import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

import { GoogleGenAI, createPartFromBase64 } from "@google/genai";

const DEFAULT_PROMPT = [
  "Create a warm, premium presentation hero image for an AI dog training product called Good Boy.",
  "Scene: a real dog in a sit-stay on a clean indoor training mat, owner a few steps away, phone on a tripod recording the session.",
  "Style: cinematic but minimal, clean and modern, soft cream, saffron, and warm brown palette, natural light, elegant composition, no clutter.",
  "Add subtle UI-like coaching cues only: one small floating hint bubble that says 'Reward before the break'.",
  "Keep generous negative space in the composition for a keynote title overlay.",
  "Do not make it cartoonish. Do not make it futuristic. Do not add lots of HUD overlays or text.",
].join(" ");

function parseEnvText(text) {
  const values = {};

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values[key] = value;
  }

  return values;
}

async function loadProjectEnv(projectRoot) {
  const envFilePath = resolve(projectRoot, ".env.local");
  const envText = await readFile(envFilePath, "utf8");
  const fileEnv = parseEnvText(envText);

  return {
    ...fileEnv,
    ...process.env,
  };
}

function extensionForMimeType(mimeType) {
  if (mimeType === "image/png") {
    return ".png";
  }

  if (mimeType === "image/webp") {
    return ".webp";
  }

  if (mimeType === "image/jpeg") {
    return ".jpg";
  }

  return extname(mimeType) || ".png";
}

function mimeTypeForPath(filePath) {
  const extension = extname(filePath).toLowerCase();

  if (extension === ".png") {
    return "image/png";
  }

  if (extension === ".webp") {
    return "image/webp";
  }

  if (extension === ".jpg" || extension === ".jpeg") {
    return "image/jpeg";
  }

  if (extension === ".svg") {
    return "image/svg+xml";
  }

  throw new Error(`Unsupported reference image type: ${filePath}`);
}

function parseArgs(argv) {
  const referencePaths = [];
  const positional = [];

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];

    if (value === "--ref") {
      const nextValue = argv[index + 1];

      if (!nextValue) {
        throw new Error("Expected a file path after --ref");
      }

      referencePaths.push(nextValue);
      index += 1;
      continue;
    }

    positional.push(value);
  }

  return {
    positional,
    referencePaths,
  };
}

async function main() {
  const projectRoot = process.cwd();
  const env = await loadProjectEnv(projectRoot);
  const apiKey = env.GEMINI_API_KEY;
  const model = env.NANO_BANANA_MODEL;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing from .env.local or process env.");
  }

  if (!model) {
    throw new Error("NANO_BANANA_MODEL is missing from .env.local or process env.");
  }

  const { positional, referencePaths } = parseArgs(process.argv.slice(2));
  const outputBaseName = positional[0] || "good-boy-presentation-hero";
  const prompt = positional.slice(1).join(" ").trim() || DEFAULT_PROMPT;
  const referenceParts = [];

  for (const referencePath of referencePaths) {
    const absoluteReferencePath = resolve(projectRoot, referencePath);
    const mimeType = mimeTypeForPath(absoluteReferencePath);
    const bytes = await readFile(absoluteReferencePath);

    referenceParts.push(createPartFromBase64(bytes.toString("base64"), mimeType));
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: [...referenceParts, prompt],
    config: {
      imageConfig: {
        aspectRatio: "16:9",
        imageSize: "1K",
      },
    },
  });

  const imagePart = response.candidates?.[0]?.content?.parts?.find(
    (part) => Boolean(part.inlineData?.data && part.inlineData.mimeType),
  );

  if (!imagePart?.inlineData?.data || !imagePart.inlineData.mimeType) {
    throw new Error("Nano Banana did not return image bytes.");
  }

  const outputDirectory = join(projectRoot, "data", "presentation");
  await mkdir(outputDirectory, { recursive: true });

  const extension = extensionForMimeType(imagePart.inlineData.mimeType);
  const outputPath = join(outputDirectory, `${outputBaseName}${extension}`);
  const promptPath = join(outputDirectory, `${outputBaseName}.prompt.txt`);

  await writeFile(outputPath, Buffer.from(imagePart.inlineData.data, "base64"));
  await writeFile(
    promptPath,
    [
      prompt,
      "",
      referencePaths.length > 0 ? "Reference images:" : "Reference images: none",
      ...referencePaths.map((referencePath) => `- ${referencePath}`),
      "",
    ].join("\n"),
    "utf8",
  );

  console.log(outputPath);
  console.log(promptPath);
}

await main();
