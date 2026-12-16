import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { useUploadQueue } from './useUploadQueue'

export function UploadNavigationGuard() {
  const { activeCount } = useUploadQueue()
  const blocker = useBlocker(activeCount > 0)

  useEffect(() => {
    if (blocker.state !== 'blocked') {
      return
    }

    const leave = window.confirm(
      'Há uploads em andamento. Se sair agora, os envios ativos podem falhar. Deseja sair mesmo assim?',
    )
    if (leave) {
      blocker.proceed()
    } else {
      blocker.reset()
    }
  }, [blocker])

  return null
}
