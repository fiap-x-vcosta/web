import { beforeEach, describe, expect, it } from 'vitest'
import { clearToken, readToken, writeToken } from './tokenStorage'

describe('tokenStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('writes and reads token', () => {
    writeToken('abc.def.ghi')
    expect(readToken()).toBe('abc.def.ghi')
  })

  it('clears token', () => {
    writeToken('x')
    clearToken()
    expect(readToken()).toBeNull()
  })
})
