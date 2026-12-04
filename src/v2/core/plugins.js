import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { registerCommand } from './commands.js';
import { config } from '../config.js';
export async function loadPlugins(logger) {
  const dir = path.join(config.root, 'plugins');
  let entries = [];
  try { entries = await readdir(dir, { withFileTypes:true }); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  let count = 0;
  for (const entry of entries.filter(x => x.isFile() && x.name.endsWith('.js')).sort((a,b)=>a.name.localeCompare(b.name))) {
    try {
      const plugin = await import(pathToFileURL(path.join(dir,entry.name)).href);
      if (typeof plugin.register !== 'function') throw new Error('El plugin debe exportar register(api)');
      await plugin.register({ registerCommand, config });
      count++;
    } catch (error) { logger.error({ err:error, plugin:entry.name }, 'Plugin skipped'); }
  }
  return count;
}
