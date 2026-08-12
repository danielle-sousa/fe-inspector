import {parse} from '@typescript-eslint/typescript-estree';

import type {AstNode} from './ast.js';

/**
 * Parses TypeScript/TSX source into a TSESTree AST.
 *
 * Shared by every adapter that needs TS-aware parsing (Angular, React —
 * see ADR-002). Vue will bring its own parser via vue-eslint-parser inside
 * its own adapter once implemented; this function is not meant for .vue
 * single-file components.
 */
export function parseTypeScript(sourceText: string, filePath: string): AstNode {
  return parse(sourceText, {
    comment: false,
    jsx: filePath.endsWith('.tsx'),
    loc: true,
    range: false,
  }) as unknown as AstNode;
}