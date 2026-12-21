import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { minorDigits, parseMoney, toMajorString } from '@/lib/money'

interface MoneyInputProps {
  id?: string
  value: number | null | undefined
  onChange: (minor: number | null) => void
  currency: string
  placeholder?: string
  autoFocus?: boolean
  className?: string
  invalid?: boolean
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>
}

/** Edits a money amount as text; emits integer minor units (null while empty/invalid). */
export function MoneyInput({ value, onChange, currency, invalid, ...props }: MoneyInputProps) {
  const [text, setText] = useState(value == null ? '' : toMajorString(value, currency))
  const [synced, setSynced] = useState({ value, currency })

  // Adopt external value changes (e.g. form reset) without fighting the user's typing.
  if (synced.value !== value || synced.currency !== currency) {
    setSynced({ value, currency })
    const current = parseMoney(text, currency)
    if (value == null ? text !== '' && current !== null : current !== value) {
      setText(value == null ? '' : toMajorString(value, currency))
    }
  }

  return (
    <Input
      inputMode={minorDigits(currency) ? 'decimal' : 'numeric'}
      value={text}
      aria-invalid={invalid || (text !== '' && parseMoney(text, currency) === null)}
      onChange={(e) => {
        setText(e.target.value)
        onChange(e.target.value.trim() === '' ? null : parseMoney(e.target.value, currency))
      }}
      {...props}
    />
  )
}
