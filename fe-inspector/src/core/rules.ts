import type {AstNode} from './ast.js';

export type FindingSeverity = 'error' | 'warning';

/**
 * A single violation reported by a code-checkup rule.
 *
 * `suggestion` is required, not optional — the spec (section 3.1) is
 * explicit that this module reports "why it's a problem and a suggestion
 * for correction", not just "this is wrong". A finding without a
 * suggestion doesn't meet that bar.
 */
export interface Finding {
  readonly column: number;
  readonly filePath: string;
  readonly line: number;
  readonly message: string;
  readonly ruleId: string;
  readonly severity: FindingSeverity;
  readonly suggestion: string;
}

/**
 * Contract every code-checkup rule implements. A rule receives an already
 * parsed AST (parsing happens once per file, shared across every rule that
 * runs against it — not re-parsed per rule) and returns whatever findings
 * it detects.
 */
export interface CodeCheckupRule {
  check(ast: AstNode, filePath: string): Finding[];
  readonly description: string;
  readonly id: string;
}