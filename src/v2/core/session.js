import { mkdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Borra por completo la carpeta de sesión. Se usa cuando WhatsApp la rechaza (401/500/411):
// reutilizar credenciales inválidas es lo que provoca el mismo error en cada inicio.
export async function wipeSession(dir) {
  await rm(dir, { recursive: true, force: true });
}

function isAlive(pid) {
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
}

// Evita que dos instancias usen la misma sesión (provoca conflictos y cierres de sesión).
export async function acquireLock(lockFile, { pid = process.pid, alive = isAlive } = {}) {
  await mkdir(path.dirname(lockFile), { recursive: true });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await writeFile(lockFile, String(pid), { flag: 'wx', mode: 0o600 });
      let released = false;
      return async function release() {
        if (released) return;
        released = true;
        try {
          if ((await readFile(lockFile, 'utf8')).trim() === String(pid)) await unlink(lockFile);
        } catch { /* ya no existe */ }
      };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const other = Number.parseInt(await readFile(lockFile, 'utf8').catch(() => ''), 10);
      if (Number.isInteger(other) && other !== pid && alive(other)) {
        throw new Error(`Ya hay otra instancia de Nothing usando esta sesión (PID ${other}). Ciérrala antes de iniciar otra. Si estás seguro de que no hay ninguna, borra ${lockFile}.`);
      }
      await unlink(lockFile).catch(() => {});
    }
  }
  throw new Error('No se pudo crear el archivo de bloqueo de la sesión.');
}
