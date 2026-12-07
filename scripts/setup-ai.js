import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import readline from "node:readline/promises";

const envPath = path.resolve(process.cwd(), ".env");

async function ask(question, fallback = "") {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(question)).trim();
    return answer || fallback;
  } finally {
    rl.close();
  }
}

function setEnv(content, key, value) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  return pattern.test(content)
    ? content.replace(pattern, line)
    : `${content.trimEnd()}\n${line}\n`;
}

async function askApiKey() {
  let hidden = false;
  try {
    execFileSync("stty", ["-echo"], { stdio: "inherit" });
    hidden = true;
  } catch {
    console.log("Aviso: Termux no permitió ocultar la entrada; evita pegar la clave en un lugar visible.");
  }

  try {
    const key = await ask("Gemini API key: ");
    return key;
  } finally {
    if (hidden) {
      try { execFileSync("stty", ["echo"], { stdio: "inherit" }); } catch {}
      process.stdout.write("\n");
    }
  }
}

async function listGeminiModels(apiKey) {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", {
    headers: { "x-goog-api-key": apiKey },
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `HTTP ${response.status}`);
  }

  return (data.models || [])
    .filter(model => model.supportedGenerationMethods?.includes("generateContent"))
    .map(model => ({
      id: String(model.name || "").replace(/^models\//, ""),
      name: String(model.displayName || model.name || "")
    }))
    .filter(model => model.id.startsWith("gemini-"))
    .sort((a, b) => {
      const rank = id => id.includes("gemini-4-neon") ? 0
        : id.includes("gemini-4-carbon") ? 1
        : id.includes("gemini-4-argon") ? 2
        : id.includes("gemini-4-hydrogen") ? 3
        : id.includes("gemini-3.8-flash") ? 4
        : id.includes("gemini-2.5-flash") ? 5 : 10;
      return rank(a.id) - rank(b.id) || a.id.localeCompare(b.id);
    });
}

async function chooseModel(apiKey) {
  console.log("\nConsultando los modelos disponibles para esta API key...");
  let models;
  try {
    models = await listGeminiModels(apiKey);
  } catch (error) {
    console.log(`No se pudo consultar el catálogo de Gemini: ${String(error.message).slice(0, 180)}`);
    console.log("Se usará gemini-2.5-flash. Puedes cambiar GEMINI_MODEL manualmente en .env.");
    return "gemini-2.5-flash";
  }

  if (!models.length) {
    console.log("La API key no devolvió modelos compatibles con generateContent.");
    return "gemini-2.5-flash";
  }

  const visible = models.slice(0, 20);
  console.log("\nSelecciona el modelo principal:");
  visible.forEach((model, index) => {
    const label = model.id === "gemini-4-neon" ? " · Neon" : "";
    console.log(`  [${index + 1}] ${model.name} (${model.id})${label}`);
  });

  const neonIndex = visible.findIndex(model => model.id === "gemini-4-neon");
  const defaultIndex = neonIndex >= 0 ? neonIndex
    : Math.max(0, visible.findIndex(model => model.id === "gemini-2.5-flash"));
  const selected = await ask(`\nNúmero [${defaultIndex + 1}]: `, String(defaultIndex + 1));
  const index = Number(selected) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= visible.length) {
    console.log("Selección no válida; se usará el modelo recomendado.");
    return visible[defaultIndex].id;
  }
  return visible[index].id;
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Ejecuta este comando directamente en una terminal interactiva de Termux.");
  }

  console.log("\nNothing-AI · Configuración inicial");
  console.log("Gemini será el proveedor principal.\n");

  const apiKey = await askApiKey();
  if (!apiKey) {
    console.error("No se guardó nada: la clave está vacía.");
    process.exitCode = 1;
    return;
  }

  const model = await chooseModel(apiKey);
  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  content = setEnv(content, "AI_PROVIDER", "gemini");
  content = setEnv(content, "AI_FALLBACKS", "anthropic,openai");
  content = setEnv(content, "GEMINI_MODEL", model);
  content = setEnv(content, "GEMINI_API_KEY", apiKey);

  fs.writeFileSync(envPath, content, { mode: 0o600 });
  try { fs.chmodSync(envPath, 0o600); } catch {}

  console.log("\nConfiguración guardada en .env.");
  console.log(`Proveedor principal: Gemini · Modelo: ${model}`);
  console.log("Los respaldos Anthropic/OpenAI solo se activan si sus claves están configuradas.");
  console.log("Ejecuta npm start para iniciar Nothing.");
}

main().catch(error => {
  console.error(`No se pudo configurar Nothing-AI: ${error.message}`);
  process.exitCode = 1;
});
