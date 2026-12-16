export const ACTIVE_STATUSES = [
  'AguardandoUpload',
  'EmTriagem',
  'Enfileirado',
  'ExtraindoFrames',
  'CriandoZip',
  'CancelamentoSolicitado',
] as const

export type VideoStatus =
  | (typeof ACTIVE_STATUSES)[number]
  | 'RejeitadoNaTriagem'
  | 'FalhaAoPersistir'
  | 'Sucesso'
  | 'Falha'
  | 'Cancelado'
  | string

export function isActiveStatus(status: string): boolean {
  return (ACTIVE_STATUSES as readonly string[]).includes(status)
}

export function isIndeterminateProgress(status: string): boolean {
  return (
    status === 'AguardandoUpload' ||
    status === 'EmTriagem' ||
    status === 'Enfileirado' ||
    status === 'CriandoZip' ||
    status === 'CancelamentoSolicitado'
  )
}

export function clearsThumbs(status: string): boolean {
  return (
    status === 'Cancelado' ||
    status === 'Falha' ||
    status === 'FalhaAoPersistir' ||
    status === 'RejeitadoNaTriagem'
  )
}

export function expectsThumbs(status: string): boolean {
  return (
    status === 'Enfileirado' ||
    status === 'ExtraindoFrames' ||
    status === 'CriandoZip' ||
    status === 'CancelamentoSolicitado' ||
    status === 'Sucesso'
  )
}

/** Evita regressão visual por race entre poll, lista e cancel otimista. */
export function resolveStatus(current: string, incoming: string): string {
  if (current === incoming) {
    return incoming
  }
  if (current === 'Cancelado') {
    return 'Cancelado'
  }
  if (current === 'CancelamentoSolicitado') {
    return incoming === 'Cancelado' ? 'Cancelado' : 'CancelamentoSolicitado'
  }
  if (incoming === 'Cancelado' || incoming === 'CancelamentoSolicitado') {
    return incoming
  }
  return incoming
}

export function canCancel(status: string): boolean {
  return (
    status === 'Enfileirado' ||
    status === 'ExtraindoFrames' ||
    status === 'CriandoZip'
  )
}

export function canDownload(status: string): boolean {
  return status === 'Sucesso'
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'AguardandoUpload':
      return 'AGUARDANDO UPLOAD'
    case 'EmTriagem':
      return 'EM TRIAGEM'
    case 'RejeitadoNaTriagem':
      return 'REJEITADO'
    case 'FalhaAoPersistir':
      return 'FALHA AO PERSISTIR'
    case 'Enfileirado':
      return 'ENFILEIRADO'
    case 'ExtraindoFrames':
      return 'EXTRAINDO FRAMES'
    case 'CriandoZip':
      return 'CRIANDO ZIP'
    case 'CancelamentoSolicitado':
      return 'CANCELANDO'
    case 'Sucesso':
      return 'SUCESSO'
    case 'Falha':
      return 'FALHA'
    case 'Cancelado':
      return 'CANCELADO'
    default:
      return status.toUpperCase()
  }
}

export function statusTone(status: string): 'ok' | 'warn' | 'danger' | 'muted' | 'active' {
  switch (status) {
    case 'Sucesso':
      return 'ok'
    case 'Falha':
    case 'FalhaAoPersistir':
    case 'RejeitadoNaTriagem':
      return 'danger'
    case 'Cancelado':
    case 'CancelamentoSolicitado':
      return 'warn'
    case 'AguardandoUpload':
    case 'EmTriagem':
    case 'Enfileirado':
    case 'ExtraindoFrames':
    case 'CriandoZip':
      return 'active'
    default:
      return 'muted'
  }
}
