import React, { useState, useRef, useEffect, useId, KeyboardEvent } from 'react'
import styles from './page.module.scss'

interface Option {
  label: string
  value: string
}

interface Props {
  label?: string
  value: string | number
  options?: Option[]
  placeholder?: string
  onChange: (value: string) => void
}

export function CustomSelect({
  value,
  options,
  placeholder = 'Selecione...',
  onChange,
  label
}: Props) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const ref = useRef<HTMLDivElement>(null)
  const baseId = useId()
  const labelId = `${baseId}-label`
  const listId = `${baseId}-list`

  const selectedLabel = options?.find((opt) => opt.value === value)?.label

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const openList = () => {
    const selectedIndex = options?.findIndex((opt) => opt.value === value) ?? -1
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }

  const selectOption = (optionValue: string) => {
    onChange(optionValue)
    setOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const total = options?.length ?? 0

    if (event.key === 'Escape') {
      setOpen(false)
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        openList()
        return
      }
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((current) => (current + step + total) % total)
      return
    }

    if (event.key === 'Enter' && open && activeIndex >= 0 && options) {
      event.preventDefault()
      selectOption(options[activeIndex].value)
    }
  }

  return (
    <div className={styles.customSelect} ref={ref}>
      <label id={labelId}>{label}</label>
      <button
        type="button"
        className={styles.selected}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
      >
        <span className={selectedLabel ? undefined : styles.placeholder}>
          {selectedLabel || placeholder}
        </span>
        <span className={`${styles.arrow} ${open ? styles.arrowOpen : ''}`} />
      </button>
      {open && (
        <ul
          id={listId}
          className={styles.optionsList}
          role="listbox"
          aria-labelledby={labelId}
        >
          {options?.map((opt, index) => (
            <li
              key={opt.value}
              role="option"
              aria-selected={opt.value === value}
              className={index === activeIndex ? styles.active : undefined}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectOption(opt.value)}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
