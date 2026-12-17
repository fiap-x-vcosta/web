import { describe, expect, it } from 'vitest'
import {
  canCancel,
  canDownload,
  canResumeUpload,
  clearsThumbs,
  expectsThumbs,
  hasProcessamentoProgress,
  isActiveStatus,
  isIndeterminateProgress,
  isQueuedProgress,
  isTerminalStatus,
  resolveStatus,
  statusLabel,
  statusTone,
} from './status'

describe('status helpers', () => {
  it('marks processing statuses as active', () => {
    expect(isActiveStatus('AguardandoUpload')).toBe(true)
    expect(isActiveStatus('ExtraindoFrames')).toBe(true)
    expect(isActiveStatus('CriandoZip')).toBe(true)
    expect(isActiveStatus('Enfileirado')).toBe(true)
    expect(isActiveStatus('CancelamentoSolicitado')).toBe(true)
    expect(isActiveStatus('Sucesso')).toBe(false)
  })

  it('only ExtraindoFrames polls /progresso', () => {
    expect(hasProcessamentoProgress('ExtraindoFrames')).toBe(true)
    expect(hasProcessamentoProgress('AguardandoUpload')).toBe(false)
    expect(hasProcessamentoProgress('EmTriagem')).toBe(false)
    expect(hasProcessamentoProgress('Enfileirado')).toBe(false)
  })

  it('uses indeterminate progress for canceling and zip states', () => {
    expect(isIndeterminateProgress('AguardandoUpload')).toBe(true)
    expect(isIndeterminateProgress('CancelamentoSolicitado')).toBe(true)
    expect(isIndeterminateProgress('Enfileirado')).toBe(false)
    expect(isIndeterminateProgress('CriandoZip')).toBe(true)
    expect(isIndeterminateProgress('ExtraindoFrames')).toBe(false)
  })

  it('marks Enfileirado as queued progress', () => {
    expect(isQueuedProgress('Enfileirado')).toBe(true)
    expect(isQueuedProgress('ExtraindoFrames')).toBe(false)
    expect(isTerminalStatus('Falha')).toBe(true)
    expect(isTerminalStatus('ExtraindoFrames')).toBe(false)
  })

  it('clears thumbs on terminal failure/cancel statuses', () => {
    expect(clearsThumbs('Cancelado')).toBe(true)
    expect(clearsThumbs('Falha')).toBe(true)
    expect(clearsThumbs('Sucesso')).toBe(false)
  })

  it('expects thumbs after triagem', () => {
    expect(expectsThumbs('ExtraindoFrames')).toBe(true)
    expect(expectsThumbs('CriandoZip')).toBe(true)
    expect(expectsThumbs('Enfileirado')).toBe(true)
    expect(expectsThumbs('EmTriagem')).toBe(false)
  })

  it('does not regress cancel statuses', () => {
    expect(resolveStatus('CancelamentoSolicitado', 'ExtraindoFrames')).toBe('CancelamentoSolicitado')
    expect(resolveStatus('CancelamentoSolicitado', 'Cancelado')).toBe('Cancelado')
    expect(resolveStatus('Cancelado', 'CancelamentoSolicitado')).toBe('Cancelado')
    expect(resolveStatus('Cancelado', 'ExtraindoFrames')).toBe('Cancelado')
    expect(resolveStatus('ExtraindoFrames', 'CancelamentoSolicitado')).toBe('CancelamentoSolicitado')
  })

  it('allows cancel for session and processing states', () => {
    expect(canCancel('AguardandoUpload')).toBe(true)
    expect(canCancel('Enfileirado')).toBe(true)
    expect(canCancel('ExtraindoFrames')).toBe(true)
    expect(canCancel('CriandoZip')).toBe(true)
    expect(canCancel('EmTriagem')).toBe(false)
    expect(canCancel('Sucesso')).toBe(false)
  })

  it('allows resume only while awaiting upload', () => {
    expect(canResumeUpload('AguardandoUpload')).toBe(true)
    expect(canResumeUpload('Enfileirado')).toBe(false)
  })

  it('allows download only on success', () => {
    expect(canDownload('Sucesso')).toBe(true)
    expect(canDownload('ExtraindoFrames')).toBe(false)
  })

  it('maps labels and tones', () => {
    expect(statusLabel('AguardandoUpload')).toBe('AGUARDANDO UPLOAD')
    expect(statusLabel('EmTriagem')).toBe('EM TRIAGEM')
    expect(statusLabel('Enfileirado')).toBe('NA FILA')
    expect(statusLabel('ExtraindoFrames')).toBe('EXTRAINDO FRAMES')
    expect(statusLabel('CriandoZip')).toBe('CRIANDO ZIP')
    expect(statusTone('Sucesso')).toBe('ok')
    expect(statusTone('Falha')).toBe('danger')
    expect(statusTone('ExtraindoFrames')).toBe('active')
    expect(statusTone('CriandoZip')).toBe('active')
    expect(statusTone('AguardandoUpload')).toBe('active')
  })
})
