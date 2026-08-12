import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('code-checkup', () => {
  let projectPath: string;

  beforeEach(async () => {
    projectPath = await mkdtemp(join(tmpdir(), 'fe-inspector-cli-'));
  });

  afterEach(async () => {
    await rm(projectPath, { force: true, recursive: true });
  });

  it('fails with an actionable message when no stack is detected', async () => {
    const { error } = await runCommand(['code-checkup', projectPath]);

    expect(error?.message).to.contain('Pass --framework explicitly');
  });

  it('reports no rules implemented for a stack without a rule set (react)', async () => {
    await writeFile(join(projectPath, 'package.json'), JSON.stringify({ dependencies: { react: '^18.0.0' } }));

    const { stdout } = await runCommand(['code-checkup', projectPath]);

    expect(stdout).to.contain('No code-checkup rules implemented yet for this stack');
  });

  it('reports a finding for an Angular component with an unsafe .subscribe()', async () => {
    await writeFile(join(projectPath, 'angular.json'), '{}');
    await writeFile(
      join(projectPath, 'example.component.ts'),
      `
        @Component({selector: 'app-example'})
        class ExampleComponent {
          ngOnInit() {
            this.someService.getData().subscribe(data => this.data = data);
          }
        }
      `,
    );

    const { stdout } = await runCommand(['code-checkup', projectPath]);

    expect(stdout).to.contain('angular/unsubscribed-subscription');
    expect(stdout).to.contain('1 finding(s)');
  });

  it('reports no issues for a clean Angular component', async () => {
    await writeFile(join(projectPath, 'angular.json'), '{}');
    await writeFile(
      join(projectPath, 'example.component.ts'),
      `
        @Component({selector: 'app-example'})
        class ExampleComponent {
          ngOnInit() {
            this.someService.getData().pipe(takeUntil(this.destroy$)).subscribe(data => this.data = data);
          }
        }
      `,
    );

    const { stdout } = await runCommand(['code-checkup', projectPath]);

    expect(stdout).to.contain('found no issues');
  });
});