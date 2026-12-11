export const ACTIVE_STATUSES = [
  'EmTriagem',
  'Enfileirado',
  'Processando',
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

export function canCancel(status: string): boolean {
  return status === 'Enfileirado' || status === 'Processando'
}

export function canDownload(status: string): boolean {
  return status === 'Sucesso'
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'EmTriagem':
      return 'EM TRIAGEM'
    case 'RejeitadoNaTriagem':
      return 'REJEITADO'
    case 'FalhaAoPersistir':
      return 'FALHA AO PERSISTIR'
    case 'Enfileirado':
      return 'ENFILEIRADO'
    case 'Processando':
      return 'PROCESSANDO'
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
    case 'EmTriagem':
    case 'Enfileirado':
    case 'Processando':
      return 'active'
    default:
      return 'muted'
  }
}
