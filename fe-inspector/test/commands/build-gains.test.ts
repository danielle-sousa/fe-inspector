import {runCommand} from '@oclif/test'
import {expect} from 'chai'

describe('build-gains', () => {
  it('runs build-gains cmd', async () => {
    const {stdout} = await runCommand('build-gains')
    expect(stdout).to.contain('hello world')
  })

  it('runs build-gains --name oclif', async () => {
    const {stdout} = await runCommand('build-gains --name oclif')
    expect(stdout).to.contain('hello oclif')
  })
})
