import { useId, useRef, useState, type DragEvent } from 'react'
import { useUploadQueue } from '../upload/useUploadQueue'
import { Button } from './ui/Button'
import { Panel, PanelHead } from './ui/Panel'
import { UploadQueueList } from './UploadQueueList'

export function UploadForm() {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const { enqueueFiles } = useUploadQueue()
  const [dragging, setDragging] = useState(false)

  function takeFiles(list: FileList | File[] | null) {
    if (!list || list.length === 0) {
      return
    }
    enqueueFiles(list)
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    takeFiles(event.dataTransfer.files)
  }

  return (
    <>
      <Panel className="upload-form">
        <PanelHead
          title="Novo upload"
          description="Selecione um ou vários vídeos. O envio continua se você navegar para outra tela."
        />

        <label
          htmlFor={inputId}
          className={`upload-drop${dragging ? ' is-dragging' : ''}`}
          onDragEnter={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragOver={(event) => {
            event.preventDefault()
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={inputRef}
            id={inputId}
            className="upload-input"
            type="file"
            accept="video/*"
            multiple
            onChange={(e) => takeFiles(e.target.files)}
          />
          <span className="upload-cta">Escolher vídeos</span>
          <span className="muted">Arraste aqui ou clique · vários arquivos · até 1 GB cada</span>
        </label>

        <Button type="button" variant="accent" onClick={() => inputRef.current?.click()}>
          Selecionar vídeos
        </Button>
      </Panel>

      <UploadQueueList />
    </>
  )
}
