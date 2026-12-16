import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { statusLabel } from '../lib/status'

const VISIBLE_SELECTED = 1

type StatusFilterComboboxProps = {
  options: readonly string[]
  value: string[]
  onChange: (next: string[]) => void
}

function normalizeQuery(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function overflowLabel(count: number): string {
  return count === 1 ? '+ 1 selecionado' : `+ ${count} selecionados`
}

export function StatusFilterCombobox({ options, value, onChange }: StatusFilterComboboxProps) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const selected = useMemo(() => new Set(value), [value])
  const visibleSelected = value.slice(0, VISIBLE_SELECTED)
  const hiddenSelected = value.slice(VISIBLE_SELECTED)

  const suggestions = useMemo(() => {
    const needle = normalizeQuery(query)
    return options.filter((status) => {
      if (!needle) {
        return true
      }
      const label = normalizeQuery(statusLabel(status))
      return label.includes(needle) || status.toLowerCase().includes(needle)
    })
  }, [options, query])

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  function toggleStatus(status: string) {
    if (selected.has(status)) {
      onChange(value.filter((item) => item !== status))
    } else {
      onChange([...value, status])
    }
    setQuery('')
    setOpen(true)
    inputRef.current?.focus()
  }

  function removeStatus(status: string) {
    onChange(value.filter((item) => item !== status))
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      if (suggestions.length === 0) {
        return
      }
      setActiveIndex((current) => (current + 1) % suggestions.length)
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (suggestions.length === 0) {
        return
      }
      setActiveIndex((current) => (current - 1 + suggestions.length) % suggestions.length)
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      const pick = suggestions[activeIndex]
      if (pick) {
        toggleStatus(pick)
      }
      return
    }

    if (event.key === 'Escape') {
      setOpen(false)
      return
    }

    if (event.key === 'Backspace' && query.length === 0 && value.length > 0) {
      removeStatus(value[value.length - 1]!)
    }
  }

  return (
    <div className="status-combobox" ref={rootRef}>
      <div
        className="status-combobox-field"
        onClick={() => {
          inputRef.current?.focus()
          setOpen(true)
        }}
      >
        {visibleSelected.map((status) => (
          <span key={status} className="status-combobox-chip">
            <span className="status-combobox-chip-label">{statusLabel(status)}</span>
            <button
              type="button"
              className="status-combobox-chip-remove"
              aria-label={`Remover filtro ${statusLabel(status)}`}
              onClick={(event) => {
                event.stopPropagation()
                removeStatus(status)
              }}
            >
              ×
            </button>
          </span>
        ))}
        {hiddenSelected.length > 0 ? (
          <span
            className="status-combobox-overflow"
            title={hiddenSelected.map((status) => statusLabel(status)).join(', ')}
          >
            {overflowLabel(hiddenSelected.length)}
          </span>
        ) : null}
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Filtrar por status"
          placeholder={value.length === 0 ? 'Filtrar por status' : 'Adicionar ou remover'}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
            setOpen(true)
          }}
          onFocus={() => {
            setActiveIndex(0)
            setOpen(true)
          }}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
      </div>

      {open && suggestions.length > 0 ? (
        <ul className="status-combobox-menu" id={listId} role="listbox">
          {suggestions.map((status, index) => {
            const isSelected = selected.has(status)
            return (
              <li key={status} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={[
                    index === activeIndex ? 'is-active' : '',
                    isSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => toggleStatus(status)}
                >
                  <span>{statusLabel(status)}</span>
                  <span className="status-combobox-menu-action">
                    {isSelected ? 'Remover' : 'Adicionar'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
