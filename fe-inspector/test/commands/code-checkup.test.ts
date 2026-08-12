import {runCommand} from '@oclif/test';
import {expect} from 'chai';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

describe('code-checkup', () => {
  let projectPath: string;

  beforeEach(async () => {
    projectPath = await mkdtemp(join(tmpdir(), 'fe-inspector-cli-'));
  });

  afterEach(async () => {
    await rm(projectPath, {force: true, recursive: true});
  });

  it('auto-detects the stack from angular.json', async () => {
    await writeFile(join(projectPath, 'angular.json'), '{}');

    const {stdout} = await runCommand(['code-checkup', projectPath]);

    expect(stdout).to.contain('Stack detected: angular (auto-detected)');
  });

  it('respects an explicit --framework override, even when it disagrees with auto-detection', async () => {
    await writeFile(join(projectPath, 'angular.json'), '{}');

    const {stdout} = await runCommand(['code-checkup', projectPath, '--framework=react']);

    expect(stdout).to.contain('Stack detected: react (via --framework)');
  });

  it('fails with an actionable message when no stack is detected', async () => {
    const {error} = await runCommand(['code-checkup', projectPath]);

    expect(error?.message).to.contain('Pass --framework explicitly');
  });
});