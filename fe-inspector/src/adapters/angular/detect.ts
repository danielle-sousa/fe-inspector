import { access } from 'node:fs/promises';
import { join } from 'node:path';

import type { StackAdapter } from '../../core/types.js';

import { hasDependency, readPackageJson } from '../shared/read-package-json.js';

/**
 * Recognizes an Angular project primarily by the presence of angular.json —
 * a file only Angular CLI projects have, and a stronger signal than the
 * dependency alone (a package could depend on @angular/core transitively
 * without being an Angular CLI app, e.g. a library consumer).
 */
export const angularAdapter: StackAdapter = {
  async detect(projectPath: string): Promise<boolean> {
    const hasAngularJson = await fileExists(join(projectPath, 'angular.json'));
    if (hasAngularJson) return true;

    const packageJson = await readPackageJson(projectPath);
    return hasDependency(packageJson, '@angular/core');
  },

  framework: 'angular',
};

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
