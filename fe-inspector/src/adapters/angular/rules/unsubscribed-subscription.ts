import type {AstNode} from '../../../core/ast.js';

import {walkAst} from '../../../core/ast.js';
import { CodeCheckupRule, Finding } from '../../../core/rules.js';

const ANGULAR_DECORATORS_WITH_LIFECYCLE = new Set(['Component', 'Directive']);

/**
 * Detects .subscribe() calls that will leak memory.
 *
 * Scope (deliberately limited for v1 — see spec section 3.1): only checks
 * classes decorated with @Component or @Directive, since those are created
 * and destroyed repeatedly as the user navigates — the classic Angular leak
 * scenario. @Injectable services aren't checked yet, since a service-level
 * leak has different severity and detection needs (it may live for the
 * whole app lifetime by design).
 *
 * A subscribe() call is considered safe when either:
 *   - it's piped through takeUntil(...), the idiomatic teardown pattern, or
 *   - its result is assigned to a variable/property, meaning a developer
 *     has *somewhere* to call .unsubscribe() from (we don't yet verify
 *     ngOnDestroy actually does it — that's a known gap, not a false claim
 *     of full coverage).
 */
export const unsubscribedSubscriptionRule: CodeCheckupRule = {
  check(ast: AstNode, filePath: string): Finding[] {
    const findings: Finding[] = [];

    walkAst(ast, (node, ancestors) => {
      if (!isSubscribeCall(node)) return;

      const enclosingClass = findEnclosingClass(ancestors);
      if (!enclosingClass || !isComponentOrDirectiveClass(enclosingClass)) return;

      if (hasTakeUntilInPipeChain(getCalleeObject(node))) return;

      const immediateParent = ancestors.at(-1);
      if (isCapturedForManualUnsubscribe(immediateParent)) return;

      const loc = node.loc as undefined | {start: {column: number; line: number;}};

      findings.push({
        column: loc?.start.column ?? 0,
        filePath,
        line: loc?.start.line ?? 0,
        message:
          'This .subscribe() call is neither piped through takeUntil() nor assigned to a variable — the subscription is never cleaned up, leaking memory every time this component is created and destroyed.',
        ruleId: unsubscribedSubscriptionRule.id,
        severity: 'warning',
        suggestion:
          'Pipe the observable through takeUntil(this.destroy$) (completed in ngOnDestroy), or assign the subscription to a class field and call .unsubscribe() in ngOnDestroy.',
      });
    });

    return findings;
  },
  description:
    'Flags .subscribe() calls inside @Component/@Directive classes that are neither piped through takeUntil() nor assigned to a variable for manual unsubscription.',

  id: 'angular/unsubscribed-subscription',
};

function isSubscribeCall(node: AstNode): boolean {
  if (node.type !== 'CallExpression') return false;
  const callee = node.callee as AstNode | undefined;
  if (!callee || callee.type !== 'MemberExpression') return false;
  const property = callee.property as AstNode | undefined;
  return property?.type === 'Identifier' && property.name === 'subscribe';
}

function getCalleeObject(subscribeCallNode: AstNode): AstNode | undefined {
  const callee = subscribeCallNode.callee as AstNode;
  return callee.object as AstNode | undefined;
}

function hasTakeUntilInPipeChain(node: AstNode | undefined): boolean {
  if (!node || node.type !== 'CallExpression') return false;

  const callee = node.callee as AstNode | undefined;
  const property = callee?.type === 'MemberExpression' ? (callee.property as AstNode) : undefined;
  const isPipeCall = property?.type === 'Identifier' && property.name === 'pipe';
  if (!isPipeCall) return false;

  const pipeArguments = (node.arguments as AstNode[] | undefined) ?? [];
  return pipeArguments.some((argument) => {
    if (argument.type !== 'CallExpression') return false;
    const argumentCallee = argument.callee as AstNode | undefined;
    return argumentCallee?.type === 'Identifier' && argumentCallee.name === 'takeUntil';
  });
}

function isCapturedForManualUnsubscribe(node: AstNode | undefined): boolean {
  if (!node) return false;
  return node.type === 'VariableDeclarator' || node.type === 'AssignmentExpression';
}

function findEnclosingClass(ancestors: readonly AstNode[]): AstNode | undefined {
  for (let index = ancestors.length - 1; index >= 0; index -= 1) {
    const ancestor = ancestors[index];
    if (ancestor && (ancestor.type === 'ClassDeclaration' || ancestor.type === 'ClassExpression')) {
      return ancestor;
    }
  }

  return undefined;
}

function isComponentOrDirectiveClass(classNode: AstNode): boolean {
  const decorators = (classNode.decorators as AstNode[] | undefined) ?? [];
  return decorators.some((decorator) => {
    const expression = decorator.expression as AstNode | undefined;
    const callee = expression?.type === 'CallExpression' ? (expression.callee as AstNode) : undefined;
    const name = callee?.type === 'Identifier' ? (callee.name as string) : undefined;
    return name ? ANGULAR_DECORATORS_WITH_LIFECYCLE.has(name) : false;
  });
}