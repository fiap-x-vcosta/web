import { describe, expect, it } from 'vitest'
import { canCancel, canDownload, isActiveStatus, statusLabel, statusTone } from './status'

describe('status helpers', () => {
  it('marks processing statuses as active', () => {
    expect(isActiveStatus('Processando')).toBe(true)
    expect(isActiveStatus('Enfileirado')).toBe(true)
    expect(isActiveStatus('Sucesso')).toBe(false)
  })

  it('allows cancel only for queued/processing', () => {
    expect(canCancel('Enfileirado')).toBe(true)
    expect(canCancel('Processando')).toBe(true)
    expect(canCancel('EmTriagem')).toBe(false)
    expect(canCancel('Sucesso')).toBe(false)
  })

  it('allows download only on success', () => {
    expect(canDownload('Sucesso')).toBe(true)
    expect(canDownload('Processando')).toBe(false)
  })

  it('maps labels and tones', () => {
    expect(statusLabel('EmTriagem')).toBe('EM TRIAGEM')
    expect(statusTone('Sucesso')).toBe('ok')
    expect(statusTone('Falha')).toBe('danger')
    expect(statusTone('Processando')).toBe('active')
  })
})
