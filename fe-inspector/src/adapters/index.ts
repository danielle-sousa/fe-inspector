import type { CodeCheckupRule } from '../core/rules.js';
import type { Framework, StackAdapter } from '../core/types.js';

import { angularAdapter } from './angular/detect.js';
import { angularRules } from './angular/rules/index.js';
import { reactAdapter } from './react/detect.js';

/**
 * All adapters currently implemented. Vue and React Native are on the
 * roadmap (spec section 3.1) — adding them here is the only change needed
 * for detectStack() to start recognizing them, as long as they implement
 * StackAdapter.
 */
export const availableAdapters: readonly StackAdapter[] = [angularAdapter, reactAdapter];

/**
 * code-checkup rules available per framework. React, Vue and React Native
 * map to an empty array today — running code-checkup against them detects
 * the stack correctly but reports that no rules exist yet, rather than
 * silently doing nothing or crashing.
 */
export const rulesByFramework: Readonly<Record<Framework, readonly CodeCheckupRule[]>> = {
  angular: angularRules,
  react: [],
  'react-native': [],
  vue: [],
};