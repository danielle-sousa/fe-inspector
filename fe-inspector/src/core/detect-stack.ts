import type { Framework, StackAdapter } from './types.js';

export interface StackDetectionResult {
  readonly framework: Framework;
  readonly source: 'auto-detected' | 'explicit';
}

/**
 * Thrown when no registered adapter recognizes the project.
 * Machine-readable `code` lets the CLI layer map this to an actionable
 * message ("pass --framework explicitly") instead of a raw stack trace.
 */
export class StackNotDetectedError extends Error {
  readonly code = 'STACK_NOT_DETECTED';

  constructor(readonly projectPath: string) {
    super(
      `Could not detect a supported frontend stack at "${projectPath}". ` +
        `Pass --framework explicitly (angular | react | vue | react-native).`,
    );
    this.name = 'StackNotDetectedError';
  }
}

/**
 * Thrown when more than one adapter claims the same project.
 * This should be rare (angular.json vs. package.json "react" dependency
 * rarely collide), but a monorepo root or a misconfigured project could
 * trigger it — better to ask the user than to silently guess.
 */
export class AmbiguousStackError extends Error {
  readonly code = 'STACK_AMBIGUOUS';

  constructor(
    readonly projectPath: string,
    readonly matchedFrameworks: readonly Framework[],
  ) {
    super(
      `Multiple stacks matched at "${projectPath}": ${matchedFrameworks.join(', ')}. ` +
        `Pass --framework explicitly to disambiguate.`,
    );
    this.name = 'AmbiguousStackError';
  }
}

/**
 * Resolves which stack adapter should handle a project.
 *
 * An explicit --framework flag always wins over auto-detection — a user
 * override must never be silently ignored, even if detection would
 * disagree (ex: a monorepo where auto-detect finds the wrong package.json).
 */
export async function detectStack(
  projectPath: string,
  adapters: readonly StackAdapter[],
  explicitFramework?: Framework,
): Promise<StackDetectionResult> {
  if (explicitFramework) {
    return { framework: explicitFramework, source: 'explicit' };
  }

  const detectionResults = await Promise.all(
    adapters.map(async (adapter) => ({ adapter, isMatch: await adapter.detect(projectPath) })),
  );
  const matchedAdapters = detectionResults
    .filter((result) => result.isMatch)
    .map((result) => result.adapter);

  if (matchedAdapters.length === 0) {
    throw new StackNotDetectedError(projectPath);
  }

  if (matchedAdapters.length > 1) {
    throw new AmbiguousStackError(
      projectPath,
      matchedAdapters.map((adapter) => adapter.framework),
    );
  }

  // At this point matchedAdapters.length is guaranteed to be exactly 1 (the
  // 0 and >1 cases were handled above), but noUncheckedIndexedAccess can't
  // infer that from the length checks alone — destructure and guard instead
  // of silencing the type system with a non-null assertion.
  const [matchedAdapter] = matchedAdapters;
  if (!matchedAdapter) {
    throw new StackNotDetectedError(projectPath);
  }

  return { framework: matchedAdapter.framework, source: 'auto-detected' };
}