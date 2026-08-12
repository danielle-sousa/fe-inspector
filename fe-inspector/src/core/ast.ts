/**
 * Minimal shape every TSESTree AST node has. Using `unknown` for the rest
 * of the node's properties keeps this file dependency-free — it doesn't
 * need to import @typescript-eslint's types just to walk the tree.
 */
export interface AstNode {
  readonly [key: string]: unknown;
  readonly type: string;
}

/**
 * Depth-first walk over a TSESTree-shaped AST.
 *
 * This is intentionally framework-agnostic — it has no idea what a
 * "subscribe call" or a "@Component decorator" is. Framework adapters
 * (Angular, React...) bring that knowledge in their own rules; this
 * function only knows how to visit nodes and hand back the ancestor
 * chain, so a rule can answer "am I inside a class decorated with X?"
 * without every rule reimplementing tree traversal from scratch.
 */
export function walkAst(root: unknown, visit: (node: AstNode, ancestors: readonly AstNode[]) => void): void {
  const ancestors: AstNode[] = [];

  function visitNode(node: unknown): void {
    if (!node || typeof node !== 'object') return;

    if (Array.isArray(node)) {
      for (const item of node) visitNode(item);
      return;
    }

    const candidate = node as Record<string, unknown>;
    const isAstNode = typeof candidate.type === 'string';

    if (isAstNode) {
      visit(candidate as unknown as AstNode, ancestors);
      ancestors.push(candidate as unknown as AstNode);
    }

    for (const key of Object.keys(candidate)) {
      // "parent" would create a cycle; "loc"/"range" are position metadata,
      // not tree structure — walking into them wastes cycles for no benefit.
      if (key === 'parent' || key === 'loc' || key === 'range') continue;
      visitNode(candidate[key]);
    }

    if (isAstNode) {
      ancestors.pop();
    }
  }

  visitNode(root);
}