import {runCommand} from '@oclif/test'
import {expect} from 'chai'

describe('code-checkup', () => {
  it('runs code-checkup cmd', async () => {
    const {stdout} = await runCommand('code-checkup')
    expect(stdout).to.contain('hello world')
  })

  it('runs code-checkup --name oclif', async () => {
    const {stdout} = await runCommand('code-checkup --name oclif')
    expect(stdout).to.contain('hello oclif')
  })
})
