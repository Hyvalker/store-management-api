import {useState, useRef} from 'react'
import {Search, ScanBarcode} from 'lucide-react'
import type {Product} from '../../../types/product'
import {matchesSearch} from '../../../utils/searchUtils'

interface PosProductSearchProps {
    products: Product[]
    onAddToCart: (product: Product) => void
    onError: (msg: string | null) => void
}

export function PosProductSearch({products, onAddToCart, onError}: PosProductSearchProps) {
    const [searchTerm, setSearchTerm] = useState('')
    const [highlightedIndex, setHighlightedIndex] = useState(0)
    const [barcodeInput, setBarcodeInput] = useState('')
    const searchInputRef = useRef<HTMLInputElement>(null)

    const matchingProducts = searchTerm.trim()
        ? products.filter((p) => matchesSearch(p.name, searchTerm, p.barcode))
        : []

    function handleBarcodeSubmit() {
        if (!barcodeInput.trim()) return
        const found = products.find(
            (p) => p.barcode && p.barcode.trim() === barcodeInput.trim()
        )
        if (found) {
            onAddToCart(found)
            setBarcodeInput('')
            onError(null)
        } else {
            onError(`Produto com código de barras "${barcodeInput}" não encontrado.`)
        }
    }

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Autocomplete Search */}
                <div className="relative">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Adicionar por Nome (Autocomplete)
                    </label>
                    <div className="relative">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value)
                                setHighlightedIndex(0)
                            }}
                            onKeyDown={(e) => {
                                if (matchingProducts.length === 0) return

                                if (e.key === 'ArrowDown') {
                                    e.preventDefault()
                                    setHighlightedIndex(
                                        (prev) => (prev + 1) % matchingProducts.length
                                    )
                                } else if (e.key === 'ArrowUp') {
                                    e.preventDefault()
                                    setHighlightedIndex(
                                        (prev) =>
                                            (prev - 1 + matchingProducts.length) %
                                            matchingProducts.length
                                    )
                                } else if (e.key === 'Enter') {
                                    if (
                                        highlightedIndex >= 0 &&
                                        highlightedIndex < matchingProducts.length
                                    ) {
                                        e.preventDefault()
                                        onAddToCart(matchingProducts[highlightedIndex])
                                        setSearchTerm('')
                                        setHighlightedIndex(0)
                                    }
                                } else if (e.key === 'Escape') {
                                    setSearchTerm('')
                                    setHighlightedIndex(0)
                                }
                            }}
                            placeholder="Digite ex: 'palha', 'coral'..."
                            className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all placeholder:text-slate-400"
                        />
                    </div>

                    {/* Dropdown */}
                    {searchTerm.trim().length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl border border-slate-200 shadow-xl z-30 max-h-56 overflow-y-auto divide-y divide-slate-100">
                            {matchingProducts.length === 0 ? (
                                <div className="p-3 text-center text-xs text-slate-400">
                                    Nenhum item encontrado.
                                </div>
                            ) : (
                                matchingProducts.slice(0, 8).map((p, index) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onMouseEnter={() => setHighlightedIndex(index)}
                                        onClick={() => {
                                            onAddToCart(p)
                                            setSearchTerm('')
                                            setHighlightedIndex(0)
                                        }}
                                        className={`w-full px-3 py-2.5 text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                                            index === highlightedIndex
                                                ? 'bg-sky-100 text-sky-950 font-semibold border-l-4 border-sky-600'
                                                : 'hover:bg-sky-50 text-slate-800'
                                        }`}
                                    >
                                        <div>
                                            <p className="font-semibold">{p.name}</p>
                                            <p className="text-[10px] text-slate-500">
                                                {p.type === 'LIVING' ? 'Ser-vivo' : 'Produto'} • Estoque: {p.quantity} un.
                                            </p>
                                        </div>
                                        <span className="font-bold text-slate-900 font-mono">
                                            R$ {Number(p.salePrice || 0).toFixed(2)}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>

                {/* Barcode Scanner */}
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Ou passe a Leitora (Código de Barras)
                    </label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <ScanBarcode className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={barcodeInput}
                                onChange={(e) => setBarcodeInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        handleBarcodeSubmit()
                                    }
                                }}
                                placeholder="Bipe aqui..."
                                className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleBarcodeSubmit}
                            className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            Adicionar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
export default PosProductSearch
