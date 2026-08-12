/**
 * The frontend stacks fe-inspector knows how to inspect.
 *
 * Adding a new value here requires a matching adapter under src/adapters/
 * that implements StackAdapter — the core itself never special-cases a
 * specific framework.
 */
export type Framework = 'angular' | 'react' | 'react-native' | 'vue';

/**
 * Contract every stack adapter must implement.
 *
 * This is the hexagonal boundary described in ADR-002: the core only knows
 * this interface, never a concrete framework. Each adapter owns its own
 * detection heuristics and, later, its own AST parser and rule set.
 */
export interface StackAdapter {
  /**
   * Inspects the project directory and returns true if this adapter
   * recognizes the stack (via package.json dependencies, config files,
   * folder structure, etc). Detection must never throw — an adapter that
   * can't confidently identify the stack should return false.
   */
  detect(projectPath: string): Promise<boolean>;

  readonly framework: Framework;
}
