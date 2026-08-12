import { Args, Command, Flags } from '@oclif/core';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

import type { Finding } from '../../core/rules.js';
import type { Framework } from '../../core/types.js';

import { availableAdapters, rulesByFramework } from '../../adapters/index.js';
import { AmbiguousStackError, detectStack, StackNotDetectedError } from '../../core/detect-stack.js';
import { parseTypeScript } from '../../core/parse-typescript.js';
import { walkFiles } from '../../core/walk-files.js';

const SUPPORTED_FRAMEWORKS: readonly Framework[] = ['angular', 'react', 'vue', 'react-native'];

function isCheckableTypeScriptFile(filePath: string): boolean {
  return extname(filePath) === '.ts' && !filePath.endsWith('.spec.ts') && !filePath.endsWith('.test.ts');
}

export default class CodeCheckup extends Command {
  static override args = {
    path: Args.string({
      default: '.',
      description: 'Path to the project or folder to inspect.',
    }),
  };
static override description = 'Reviews frontend code for framework-specific anti-patterns.';
static override examples = ['<%= config.bin %> <%= command.id %> --framework=angular ./src'];
static override flags = {
    framework: Flags.string({
      description: 'Force a specific stack instead of auto-detecting it.',
      options: SUPPORTED_FRAMEWORKS as unknown as string[],
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(CodeCheckup);

    // Safe cast: oclif already validated flags.framework against `options`
    // above before run() executes, so any value here is a real Framework.
    const explicitFramework = flags.framework as Framework | undefined;

    let detection;
    try {
      detection = await detectStack(args.path, availableAdapters, explicitFramework);
    } catch (error) {
      if (error instanceof StackNotDetectedError || error instanceof AmbiguousStackError) {
        this.error(error.message, { code: error.code, exit: 1 });
        return;
      }

      throw error;
    }

    const rules = rulesByFramework[detection.framework];

    if (rules.length === 0) {
      this.log(`Stack detected: ${detection.framework}. No code-checkup rules implemented yet for this stack.`);
      return;
    }

    const filePaths = await walkFiles(args.path, isCheckableTypeScriptFile);

    const findingsPerFile = await Promise.all(
      filePaths.map(async (filePath): Promise<Finding[]> => {
        const sourceText = await readFile(filePath, 'utf8');
        const ast = parseTypeScript(sourceText, filePath);
        return rules.flatMap((rule) => rule.check(ast, filePath));
      }),
    );
    const findings = findingsPerFile.flat();

    this.reportFindings(findings, filePaths.length);
  }

  private reportFindings(findings: readonly Finding[], fileCount: number): void {
    if (findings.length === 0) {
      this.log(`✔ code-checkup found no issues in ${fileCount} file(s).`);
      return;
    }

    for (const finding of findings) {
      this.log(`\n${finding.filePath}:${finding.line}:${finding.column}  ${finding.severity}  ${finding.ruleId}`);
      this.log(`  ${finding.message}`);
      this.log(`  Suggestion: ${finding.suggestion}`);
    }

    this.log(`\n${findings.length} finding(s) across ${fileCount} file(s) checked.`);
  }
}