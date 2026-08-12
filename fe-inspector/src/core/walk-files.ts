import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

const IGNORED_DIRECTORIES = new Set(['.git', 'dist', 'node_modules']);

/**
 * Recursively lists files under a directory that satisfy `isMatch`,
 * skipping common non-source directories.
 *
 * Directory entries are processed in parallel (Promise.all) rather than
 * one at a time — each subdirectory is an independent I/O operation with
 * no ordering dependency, so there's no reason to serialize them.
 */
export async function walkFiles(rootPath: string, isMatch: (filePath: string) => boolean): Promise<string[]> {
  const entries = await readdir(rootPath, { withFileTypes: true });

  const nestedMatches = await Promise.all(
    entries.map(async (entry): Promise<string[]> => {
      const entryPath = join(rootPath, entry.name);

      if (entry.isDirectory()) {
        if (IGNORED_DIRECTORIES.has(entry.name)) return [];
        return walkFiles(entryPath, isMatch);
      }

      return isMatch(entryPath) ? [entryPath] : [];
    }),
  );

  return nestedMatches.flat();
}