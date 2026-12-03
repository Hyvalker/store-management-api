import {useState, useEffect, useRef} from 'react'
import {Calendar, RefreshCw} from 'lucide-react'

export function toLocalISODate(d: Date = new Date()): string {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

export function toBRDate(isoDate: string): string {
    if (!isoDate) return ''
    const parts = isoDate.split('-')
    if (parts.length !== 3) return isoDate
    const [y, m, d] = parts
    return `${d}/${m}/${y}`
}

export function parseBRDateToISO(brDate: string): string | null {
    const clean = brDate.trim()
    const match = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    if (!match) return null
    const [, d, m, y] = match
    const day = parseInt(d, 10)
    const month = parseInt(m, 10)
    const year = parseInt(y, 10)
    if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > 2100) {
        return null
    }
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export interface BrazilianDateInputProps {
    value: string // ISO 'YYYY-MM-DD'
    onChange: (isoValue: string) => void
}

export function BrazilianDateInput({value, onChange}: BrazilianDateInputProps) {
    const [textValue, setTextValue] = useState(() => toBRDate(value))
    const hiddenDateInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        setTextValue(toBRDate(value))
    }, [value])

    function handleTextChange(raw: string) {
        const digits = raw.replace(/\D/g, '').slice(0, 8)
        let formatted: string
        if (digits.length <= 2) {
            formatted = digits
        } else if (digits.length <= 4) {
            formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`
        } else {
            formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`
        }
        setTextValue(formatted)

        if (formatted.length === 10) {
            const iso = parseBRDateToISO(formatted)
            if (iso) {
                onChange(iso)
            }
        }
    }

    function handleNativeDateChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (e.target.value) {
            onChange(e.target.value)
            setTextValue(toBRDate(e.target.value))
        }
    }

    function openCalendar() {
        if (hiddenDateInputRef.current) {
            if ('showPicker' in HTMLInputElement.prototype) {
                hiddenDateInputRef.current.showPicker()
            } else {
                hiddenDateInputRef.current.focus()
            }
        }
    }

    return (
        <div className="relative inline-flex items-center">
            <input
                type="text"
                value={textValue}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="DD/MM/AAAA"
                maxLength={10}
                className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white placeholder-slate-500 focus:outline-hidden focus:border-sky-500 text-center"
            />
            <button
                type="button"
                onClick={openCalendar}
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Abrir calendário"
            >
                <Calendar className="h-3.5 w-3.5" />
            </button>
            <input
                ref={hiddenDateInputRef}
                type="date"
                value={value}
                onChange={handleNativeDateChange}
                className="absolute opacity-0 pointer-events-none w-0 h-0"
                tabIndex={-1}
                aria-hidden="true"
            />
        </div>
    )
}

export interface DateRangeSelectorBarProps {
    startDate: string
    endDate: string
    preset: '7' | '30' | 'month' | '90'
    onPresetChange: (selected: '7' | '30' | 'month' | '90') => void
    onStartDateChange: (iso: string) => void
    onEndDateChange: (iso: string) => void
    onRefresh: () => void
    title?: string
}

export function DateRangeSelectorBar({
    startDate,
    endDate,
    preset,
    onPresetChange,
    onStartDateChange,
    onEndDateChange,
    onRefresh,
    title,
}: DateRangeSelectorBarProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 p-3 rounded-2xl border border-slate-800 text-white shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
                {title && (
                    <span className="text-xs font-semibold text-sky-400 mr-1 hidden sm:inline">
                        {title}:
                    </span>
                )}
                <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
                    <button
                        type="button"
                        onClick={() => onPresetChange('7')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === '7' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        7 dias
                    </button>
                    <button
                        type="button"
                        onClick={() => onPresetChange('30')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === '30' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        30 dias
                    </button>
                    <button
                        type="button"
                        onClick={() => onPresetChange('month')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === 'month' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        Este Mês
                    </button>
                    <button
                        type="button"
                        onClick={() => onPresetChange('90')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === '90' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        90 dias
                    </button>
                </div>

                <div className="h-4 w-px bg-slate-700 mx-1 hidden sm:block" />

                <div className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-xl border border-slate-700">
                    <span className="text-[11px] text-slate-400 font-medium">De:</span>
                    <BrazilianDateInput value={startDate} onChange={onStartDateChange} />
                    <span className="text-[11px] text-slate-400 font-medium">até:</span>
                    <BrazilianDateInput value={endDate} onChange={onEndDateChange} />
                </div>
            </div>

            <button
                type="button"
                onClick={onRefresh}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer border border-slate-700 ml-auto"
                title="Recarregar dados do período"
            >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Atualizar</span>
            </button>
        </div>
    )
}
export default DateRangeSelectorBar
