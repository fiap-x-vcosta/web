import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useUploadQueue } from '../upload/useUploadQueue'
import { UploadQueueList } from './UploadQueueList'
import { Button } from './ui/Button'

export function UploadDock() {
  const { pathname } = useLocation()
  const { jobs, activeCount } = useUploadQueue()
  const [expanded, setExpanded] = useState(true)

  if (pathname === '/upload' || jobs.length === 0) {
    return null
  }

  return (
    <aside className="upload-dock" aria-label="Uploads em andamento">
      <div className="upload-dock-bar">
        <div className="upload-dock-summary">
          <strong>Uploads</strong>
          <span className="muted">
            {activeCount > 0
              ? `${activeCount} em andamento`
              : `${jobs.length} na sessão`}
          </span>
        </div>
        <div className="upload-dock-actions">
          <Button type="button" variant="ghost" onClick={() => setExpanded((value) => !value)}>
            {expanded ? 'Recolher' : 'Expandir'}
          </Button>
          <Link to="/upload" className="btn btn-soft">
            Ir ao upload
          </Link>
        </div>
      </div>
      {expanded ? <UploadQueueList compact /> : null}
    </aside>
  )
}
