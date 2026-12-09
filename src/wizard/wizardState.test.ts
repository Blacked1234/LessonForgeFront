import { beforeEach, describe, expect, it } from 'vitest'
import { emptyWizard, loadWizard, saveWizard } from './wizardState'

beforeEach(() => sessionStorage.clear())

describe('stan kreatora', () => {
  it('survives a page reload through sessionStorage', () => {
    const state = { ...emptyWizard(), step: 2 as const, courseId: 'c1', materials: [{ materialId: 'm1', pageFrom: 42, pageTo: 44 }] }
    saveWizard(state)
    expect(loadWizard()).toEqual(state)
  })

  it('starts fresh when nothing or garbage is stored', () => {
    expect(loadWizard()).toEqual(emptyWizard())
    sessionStorage.setItem('lf.wizard', '{nie json')
    expect(loadWizard()).toEqual(emptyWizard())
  })
})
