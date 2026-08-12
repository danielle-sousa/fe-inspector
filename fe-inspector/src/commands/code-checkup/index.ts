import {Args, Command, Flags} from '@oclif/core';

import type {Framework} from '../../core/types.js';

import {availableAdapters} from '../../adapters/index.js';
import {AmbiguousStackError, detectStack, StackNotDetectedError} from '../../core/detect-stack.js';

const SUPPORTED_FRAMEWORKS: readonly Framework[] = ['angular', 'react', 'vue', 'react-native'];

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
    const {args, flags} = await this.parse(CodeCheckup);

    // Safe cast: oclif already validated flags.framework against `options`
    // above before run() executes, so any value here is a real Framework.
    const explicitFramework = flags.framework as Framework | undefined;

    try {
      const detection = await detectStack(args.path, availableAdapters, explicitFramework);
      const detectionLabel = detection.source === 'explicit' ? 'via --framework' : 'auto-detected';

      this.log(`Stack detected: ${detection.framework} (${detectionLabel})`);
      this.log(`code-checkup would run against: ${args.path}`);
      this.log('(rule engine not implemented yet — this confirms stack detection is wired correctly)');
    } catch (error) {
      if (error instanceof StackNotDetectedError || error instanceof AmbiguousStackError) {
        this.error(error.message, {code: error.code, exit: 1});
        return;
      }

      throw error;
    }
  }
}