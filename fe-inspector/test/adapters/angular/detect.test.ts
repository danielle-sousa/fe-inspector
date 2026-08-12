import {expect} from 'chai';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import {angularAdapter} from '../../../src/adapters/angular/detect.js';

describe('angularAdapter.detect', () => {
  let projectPath: string;

  beforeEach(async () => {
    projectPath = await mkdtemp(join(tmpdir(), 'fe-inspector-angular-'));
  });

  afterEach(async () => {
    await rm(projectPath, {force: true, recursive: true});
  });

  it('returns true when the project has angular.json', async () => {
    await writeFile(join(projectPath, 'angular.json'), '{}');

    expect(await angularAdapter.detect(projectPath)).to.be.true;
  });

  it('returns true when package.json depends on @angular/core, even without angular.json', async () => {
    await writeFile(
      join(projectPath, 'package.json'),
      JSON.stringify({dependencies: {'@angular/core': '^20.0.0'}}),
    );

    expect(await angularAdapter.detect(projectPath)).to.be.true;
  });

  it('returns false for a project with neither signal', async () => {
    await writeFile(join(projectPath, 'package.json'), JSON.stringify({dependencies: {react: '^18.0.0'}}));

    expect(await angularAdapter.detect(projectPath)).to.be.false;
  });

  it('returns false, not a rejection, when package.json is missing entirely', async () => {
    expect(await angularAdapter.detect(projectPath)).to.be.false;
  });
});
