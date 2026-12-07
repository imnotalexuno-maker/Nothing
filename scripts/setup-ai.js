import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const envPath = path.resolve(process.cwd(), ".env");

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askSecret(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdin.setRawMode) {
      reject(new Error("Se necesita una terminal interactiva para introducir la clave de forma oculta."));
      return;
    }
    process.stdout.write(question);
    let value = "";
    const onData = (chunk) => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\r" || char === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.removeListener("data", onData);
          process.stdout.write("\n");
          resolve(value.trim());
          return;
        }
        if (char === "\u0003") {
          process.stdin.setRawMode(false);
          process.exit(130);
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

function setEnv(content, key, value) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}=.*$`, "m");
  return pattern.test(content)
    ? content.replace(pattern, line)
    : `${content.trimEnd()}\n${line}\n`;
}

async function main() {
  console.log("\nNothing-AI · Configuración inicial");
  console.log("Gemini será el proveedor principal. La clave se introduce sin mostrarse.\n");

  const apiKey = await askSecret("Gemini API key (entrada oculta): ");
  if (!apiKey) {
    console.error("No se guardó nada: la clave está vacía.");
    process.exitCode = 1;
    return;
  }

  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  content = setEnv(content, "AI_PROVIDER", "gemini");
  content = setEnv(content, "AI_FALLBACKS", "anthropic,openai");
  content = setEnv(content, "GEMINI_MODEL", "gemini-2.5-flash");
  content = setEnv(content, "GEMINI_API_KEY", apiKey);

  fs.writeFileSync(envPath, content, { mode: 0o600 });
  try { fs.chmodSync(envPath, 0o600); } catch {}
  console.log("\nConfiguración guardada en .env.");
  console.log("Proveedor principal: Gemini");
  console.log("Respaldos: Anthropic y OpenAI (solo se activan si sus claves ya están configuradas).");
  console.log("Ejecuta npm start para iniciar Nothing.");
}

main().catch((error) => {
  console.error(`No se pudo configurar Nothing-AI: ${error.message}`);
  process.exitCode = 1;
});
