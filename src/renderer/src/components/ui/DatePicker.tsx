import React, { useRef } from 'react'
import { Calendar } from 'lucide-react'

interface DatePickerProps {
  value: string // YYYY-MM-DD
  onChange: (val: string) => void
  placeholder?: string
  required?: boolean
  className?: string
}

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select Date',
  required = false,
  className = ''
}) => {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleContainerClick = (e: React.MouseEvent) => {
    // Avoid double trigger if clicking directly
    e.preventDefault()
    if (inputRef.current) {
      try {
        inputRef.current.showPicker()
      } catch (err) {
        console.error('HTML5 showPicker is not supported or failed:', err)
      }
    }
  }

  // Format YYYY-MM-DD date strings into human-friendly representation (e.g., July 3, 2026)
  const formatReadableDate = (dateStr: string) => {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div 
      onClick={handleContainerClick}
      className={`relative cursor-pointer flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-sm hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white transition-all select-none ${className}`}
    >
      <div className="flex items-center gap-2 text-neutral-800 dark:text-neutral-200">
        <Calendar className="h-4 w-4 text-neutral-450" />
        <span className={value ? 'font-medium' : 'text-neutral-400 dark:text-neutral-500'}>
          {value ? formatReadableDate(value) : placeholder}
        </span>
      </div>
      
      {/* Invisible HTML5 date input overlayed but hidden */}
      <input
        ref={inputRef}
        type="date"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer pointer-events-none"
        tabIndex={-1}
      />
    </div>
  )
}
