import {expect} from 'chai';

import type {StackAdapter} from '../../src/core/types.js';

import {AmbiguousStackError, detectStack, StackNotDetectedError} from '../../src/core/detect-stack.js';

function fakeAdapter(framework: StackAdapter['framework'], matches: boolean): StackAdapter {
  return {
    detect: async () => matches,
    framework,
  };
}

describe('detectStack', () => {
  it('returns the explicit framework without running any adapter, when --framework is passed', async () => {
    const angular = fakeAdapter('angular', false);
    const react = fakeAdapter('react', false);

    const result = await detectStack('/any/path', [angular, react], 'react');

    expect(result).to.deep.equal({framework: 'react', source: 'explicit'});
  });

  it('auto-detects the framework when exactly one adapter matches', async () => {
    const angular = fakeAdapter('angular', true);
    const react = fakeAdapter('react', false);

    const result = await detectStack('/any/path', [angular, react]);

    expect(result).to.deep.equal({framework: 'angular', source: 'auto-detected'});
  });

  it('throws StackNotDetectedError when no adapter matches', async () => {
    const angular = fakeAdapter('angular', false);
    const react = fakeAdapter('react', false);

    try {
      await detectStack('/any/path', [angular, react]);
      expect.fail('expected detectStack to throw StackNotDetectedError');
    } catch (error) {
      expect(error).to.be.instanceOf(StackNotDetectedError);
    }
  });

  it('throws AmbiguousStackError when more than one adapter matches', async () => {
    const angular = fakeAdapter('angular', true);
    const react = fakeAdapter('react', true);

    try {
      await detectStack('/any/path', [angular, react]);
      expect.fail('expected detectStack to throw AmbiguousStackError');
    } catch (error) {
      expect(error).to.be.instanceOf(AmbiguousStackError);
      expect((error as AmbiguousStackError).matchedFrameworks).to.deep.equal(['angular', 'react']);
    }
  });
});
