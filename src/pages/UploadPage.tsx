import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { UploadForm } from '../components/UploadForm'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { Page, PageHero } from '../components/ui/Page'

export function UploadPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [notice, setNotice] = useState<string | null>(null)

  if (!token) {
    return null
  }

  return (
    <Page>
      <PageHero title="Upload" description="Envie um vídeo e acompanhe o progresso do upload." />

      {notice ? (
        <Notice
          title="Vídeo enviado"
          actions={
            <>
              <Button variant="soft" onClick={() => void navigate('/videos')}>
                Acompanhar na lista
              </Button>
              <Button variant="ghost" onClick={() => setNotice(null)}>
                Fechar
              </Button>
            </>
          }
        >
          {notice}
        </Notice>
      ) : null}

      <UploadForm
        token={token}
        onUploaded={() => {
          setNotice(
            'Arquivo enviado. A triagem começa em seguida — você pode enviar outro ou acompanhar na lista.',
          )
        }}
      />
    </Page>
  )
}
