import { useUploadQueue } from '../upload/useUploadQueue'
import { UploadForm } from '../components/UploadForm'
import { Notice } from '../components/ui/Notice'
import { Page, PageHero } from '../components/ui/Page'

export function UploadPage() {
  const { activeCount, jobs } = useUploadQueue()
  const doneCount = jobs.filter((job) => job.status === 'done').length

  return (
    <Page>
      <PageHero
        title="Upload"
        description="Envie vários vídeos; o progresso fica na fila desta página e, fora dela, na mini-janela."
      />

      {doneCount > 0 && activeCount === 0 ? (
        <Notice title="Envios concluídos">
          {doneCount === 1
            ? '1 vídeo enviado. Acompanhe a triagem na lista.'
            : `${doneCount} vídeos enviados. Acompanhe a triagem na lista.`}
        </Notice>
      ) : null}

      <UploadForm />
    </Page>
  )
}
