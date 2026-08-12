import type { CodeCheckupRule } from '../../../core/rules.js';

import { unsubscribedSubscriptionRule } from './unsubscribed-subscription.js';

export const angularRules: readonly CodeCheckupRule[] = [unsubscribedSubscriptionRule];