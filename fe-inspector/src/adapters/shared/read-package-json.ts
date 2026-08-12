import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

interface PackageJsonShape {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

/**
 * Reads and parses package.json for a project, returning null on any
 * failure (missing file, invalid JSON) instead of throwing — detection
 * heuristics should degrade to "no match" rather than crash the CLI.
 */
export async function readPackageJson(projectPath: string): Promise<null | PackageJsonShape> {
  try {
    const raw = await readFile(join(projectPath, 'package.json'), 'utf8');
    return JSON.parse(raw) as PackageJsonShape;
  } catch {
    return null;
  }
}

/**
 * Checks whether a package.json declares a dependency, in either
 * "dependencies" or "devDependencies".
 */
export function hasDependency(packageJson: null | PackageJsonShape, dependencyName: string): boolean {
  if (!packageJson) return false;
  return Boolean(
    packageJson.dependencies?.[dependencyName] ?? packageJson.devDependencies?.[dependencyName],
  );
}
