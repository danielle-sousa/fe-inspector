import type { StackAdapter } from '../core/types.js';

import { angularAdapter } from './angular/detect.js';
import { reactAdapter } from './react/detect.js';

/**
 * All adapters currently implemented. Vue and React Native are on the
 * roadmap (spec section 3.1) — adding them here is the only change needed
 * for detectStack() to start recognizing them, as long as they implement
 * StackAdapter.
 */
export const availableAdapters: readonly StackAdapter[] = [angularAdapter, reactAdapter];
