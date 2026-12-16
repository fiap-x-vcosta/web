import { describe, expect, it } from 'vitest'
import {
  canCancel,
  canDownload,
  clearsThumbs,
  expectsThumbs,
  isActiveStatus,
  isIndeterminateProgress,
  resolveStatus,
  statusLabel,
  statusTone,
} from './status'

describe('status helpers', () => {
  it('marks processing statuses as active', () => {
    expect(isActiveStatus('AguardandoUpload')).toBe(true)
    expect(isActiveStatus('Processando')).toBe(true)
    expect(isActiveStatus('Enfileirado')).toBe(true)
    expect(isActiveStatus('CancelamentoSolicitado')).toBe(true)
    expect(isActiveStatus('Sucesso')).toBe(false)
  })

  it('uses indeterminate progress for canceling and queued states', () => {
    expect(isIndeterminateProgress('AguardandoUpload')).toBe(true)
    expect(isIndeterminateProgress('CancelamentoSolicitado')).toBe(true)
    expect(isIndeterminateProgress('Enfileirado')).toBe(true)
    expect(isIndeterminateProgress('Processando')).toBe(false)
  })

  it('clears thumbs on terminal failure/cancel statuses', () => {
    expect(clearsThumbs('Cancelado')).toBe(true)
    expect(clearsThumbs('Falha')).toBe(true)
    expect(clearsThumbs('Sucesso')).toBe(false)
  })

  it('expects thumbs after triagem', () => {
    expect(expectsThumbs('Processando')).toBe(true)
    expect(expectsThumbs('Enfileirado')).toBe(true)
    expect(expectsThumbs('EmTriagem')).toBe(false)
  })

  it('does not regress cancel statuses', () => {
    expect(resolveStatus('CancelamentoSolicitado', 'Processando')).toBe('CancelamentoSolicitado')
    expect(resolveStatus('CancelamentoSolicitado', 'Cancelado')).toBe('Cancelado')
    expect(resolveStatus('Cancelado', 'CancelamentoSolicitado')).toBe('Cancelado')
    expect(resolveStatus('Cancelado', 'Processando')).toBe('Cancelado')
    expect(resolveStatus('Processando', 'CancelamentoSolicitado')).toBe('CancelamentoSolicitado')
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
    expect(statusLabel('AguardandoUpload')).toBe('AGUARDANDO UPLOAD')
    expect(statusLabel('EmTriagem')).toBe('EM TRIAGEM')
    expect(statusTone('Sucesso')).toBe('ok')
    expect(statusTone('Falha')).toBe('danger')
    expect(statusTone('Processando')).toBe('active')
    expect(statusTone('AguardandoUpload')).toBe('active')
  })
})
