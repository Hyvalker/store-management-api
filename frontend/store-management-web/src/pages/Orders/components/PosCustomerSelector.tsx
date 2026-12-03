import {useState, useRef, useEffect, useMemo} from 'react'
import {User as UserIcon, Search, X} from 'lucide-react'
import type {User} from '../../../types/user'
import {matchesSearch} from '../../../utils/searchUtils'
import {formatBrazilianPhone} from '../../../utils/phoneUtils'

interface PosCustomerSelectorProps {
    customerType: 'walkin' | 'registered'
    setCustomerType: (type: 'walkin' | 'registered') => void
    walkinName: string
    setWalkinName: (name: string) => void
    selectedCustomerId: number | null
    onSelectCustomer: (id: number | null) => void
    customers: User[]
}

export function PosCustomerSelector({
    customerType,
    setCustomerType,
    walkinName,
    setWalkinName,
    selectedCustomerId,
    onSelectCustomer,
    customers,
}: PosCustomerSelectorProps) {
    const [customerSearchTerm, setCustomerSearchTerm] = useState('')
    const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false)
    const [highlightedCustomerIndex, setHighlightedCustomerIndex] = useState(0)

    const customerSearchInputRef = useRef<HTMLInputElement>(null)
    const customerDropdownRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                customerDropdownRef.current &&
                !customerDropdownRef.current.contains(event.target as Node) &&
                customerSearchInputRef.current &&
                !customerSearchInputRef.current.contains(event.target as Node)
            ) {
                setIsCustomerDropdownOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const selectedCustomer = useMemo(() => {
        if (!selectedCustomerId) return null
        return customers.find((c) => c.id === selectedCustomerId) || null
    }, [customers, selectedCustomerId])

    const matchingCustomers = useMemo(() => {
        if (!customerSearchTerm.trim()) {
            return customers.slice(0, 10)
        }
        return customers.filter((c) =>
            matchesSearch(c.name, customerSearchTerm, c.email || c.phoneNumber || '')
        )
    }, [customers, customerSearchTerm])

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <UserIcon className="h-4 w-4 text-sky-600" />
                    <span>Identificação do Cliente</span>
                </div>

                {/* Type Switcher */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setCustomerType('walkin')}
                        className={`px-3 py-1 rounded-md transition-all ${
                            customerType === 'walkin'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Consumidor Balcão
                    </button>
                    <button
                        type="button"
                        onClick={() => setCustomerType('registered')}
                        className={`px-3 py-1 rounded-md transition-all ${
                            customerType === 'registered'
                                ? 'bg-white text-sky-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Cliente Cadastrado
                    </button>
                </div>
            </div>

            {customerType === 'walkin' ? (
                <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Nome do Cliente no Balcão (Opcional - Pressione Enter se não quiser preencher)
                    </label>
                    <input
                        type="text"
                        value={walkinName}
                        onChange={(e) => setWalkinName(e.target.value)}
                        placeholder="Ex: Roberto do aquário marinho"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:outline-hidden"
                    />
                </div>
            ) : (
                <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-slate-500">
                        Selecione o Cliente Cadastrado
                    </label>

                    {selectedCustomer ? (
                        <div className="flex items-center justify-between p-3 bg-sky-50/80 border border-sky-200 rounded-xl animate-in fade-in">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="h-8 w-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                                    {selectedCustomer.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-2">
                                        <span>{selectedCustomer.name}</span>
                                        <span className="text-[10px] bg-sky-100 text-sky-800 font-semibold px-1.5 py-0.5 rounded-full">
                                            #{selectedCustomer.id}
                                        </span>
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                        {selectedCustomer.email} {selectedCustomer.phoneNumber ? `• ${formatBrazilianPhone(selectedCustomer.phoneNumber)}` : ''}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    onSelectCustomer(null)
                                    setCustomerSearchTerm('')
                                    setIsCustomerDropdownOpen(true)
                                    setTimeout(() => customerSearchInputRef.current?.focus(), 50)
                                }}
                                className="flex items-center gap-1 text-xs text-sky-700 hover:text-sky-900 hover:bg-sky-100 px-2 py-1 rounded-lg transition-colors font-semibold cursor-pointer shrink-0 ml-2"
                                title="Trocar cliente"
                            >
                                <X className="h-3.5 w-3.5" />
                                <span>Trocar</span>
                            </button>
                        </div>
                    ) : (
                        <div className="relative">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                <input
                                    ref={customerSearchInputRef}
                                    type="text"
                                    value={customerSearchTerm}
                                    onFocus={() => setIsCustomerDropdownOpen(true)}
                                    onChange={(e) => {
                                        setCustomerSearchTerm(e.target.value)
                                        setHighlightedCustomerIndex(0)
                                        setIsCustomerDropdownOpen(true)
                                    }}
                                    onKeyDown={(e) => {
                                        if (matchingCustomers.length === 0) return

                                        if (e.key === 'ArrowDown') {
                                            e.preventDefault()
                                            setHighlightedCustomerIndex((prev) => (prev + 1) % matchingCustomers.length)
                                        } else if (e.key === 'ArrowUp') {
                                            e.preventDefault()
                                            setHighlightedCustomerIndex((prev) => (prev - 1 + matchingCustomers.length) % matchingCustomers.length)
                                        } else if (e.key === 'Enter') {
                                            if (highlightedCustomerIndex >= 0 && highlightedCustomerIndex < matchingCustomers.length) {
                                                e.preventDefault()
                                                const picked = matchingCustomers[highlightedCustomerIndex]
                                                onSelectCustomer(picked.id)
                                                setCustomerSearchTerm('')
                                                setIsCustomerDropdownOpen(false)
                                            }
                                        } else if (e.key === 'Escape') {
                                            setIsCustomerDropdownOpen(false)
                                        }
                                    }}
                                    placeholder="Digite o nome, e-mail ou telefone para buscar o cliente..."
                                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-hidden transition-all placeholder:text-slate-400"
                                />
                                {customerSearchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCustomerSearchTerm('')
                                            setHighlightedCustomerIndex(0)
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* Dropdown list */}
                            {isCustomerDropdownOpen && (
                                <div
                                    ref={customerDropdownRef}
                                    className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl border border-slate-200 shadow-lg z-30 max-h-60 overflow-y-auto divide-y divide-slate-100"
                                >
                                    {matchingCustomers.length === 0 ? (
                                        <div className="p-4 text-center text-xs text-slate-500">
                                            Nenhum cliente cadastrado encontrado para &quot;{customerSearchTerm}&quot;
                                        </div>
                                    ) : (
                                        matchingCustomers.map((c, index) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onMouseEnter={() => setHighlightedCustomerIndex(index)}
                                                onClick={() => {
                                                    onSelectCustomer(c.id)
                                                    setCustomerSearchTerm('')
                                                    setIsCustomerDropdownOpen(false)
                                                }}
                                                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between transition-colors cursor-pointer ${
                                                    index === highlightedCustomerIndex
                                                        ? 'bg-sky-50 text-sky-950 font-semibold border-l-4 border-sky-600'
                                                        : 'hover:bg-slate-50 text-slate-800'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="h-7 w-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs shrink-0">
                                                        {c.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-slate-900 truncate">
                                                            {c.name}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500 truncate">
                                                            {c.email} {c.phoneNumber ? `• ${formatBrazilianPhone(c.phoneNumber)}` : ''}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className="text-[10px] text-sky-600 font-semibold shrink-0 ml-2">
                                                    Selecionar
                                                </span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
export default PosCustomerSelector
