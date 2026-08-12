import type { StackAdapter } from '../../core/types.js';

import { hasDependency, readPackageJson } from '../shared/read-package-json.js';

/**
 * Recognizes a React project by its dependency on "react".
 *
 * Note: React Native projects also depend on "react", which would make
 * this adapter match them too. That's not a bug today — the react-native
 * adapter doesn't exist yet (roadmap v2.1, see spec section 3.1) — but
 * once it's added, this adapter must also check for the *absence* of
 * "react-native" as a dependency, or detectStack() will throw
 * AmbiguousStackError on every React Native project.
 */
export const reactAdapter: StackAdapter = {
  async detect(projectPath: string): Promise<boolean> {
    const packageJson = await readPackageJson(projectPath);
    return hasDependency(packageJson, 'react');
  },

  framework: 'react',
};
