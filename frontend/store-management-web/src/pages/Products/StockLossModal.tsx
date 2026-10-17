import {useState, useEffect} from 'react'
import {
    X,
    AlertTriangle,
    PackageMinus,
    Search,
    AlertCircle,
    Fish,
    Package
} from 'lucide-react'
import type {Product} from '../../types/product'
import {createStockLoss} from '../../services/productService'
import {matchesSearch} from '../../utils/searchUtils'
import {useToast} from '../../contexts/ToastContext'
import {useAuth} from '../../contexts/AuthContext'

interface StockLossModalProps {
    isOpen: boolean
    initialProduct: Product | null
    products: Product[]
    onClose: () => void
    onSaved: (updated: Product) => void
}

const QUICK_REASONS = [
    'Mortalidade biológica natural',
    'Parâmetro da água (Amônia/Salinidade/pH)',
    'Briga / Agressividade no aquário',
    'Salto do aquário',
    'Doença / Parasita (Íctio, Velvet, Fungo)',
    'Falha de equipamento (Chiller/Bomba/Aquecedor)',
    'Vencimento de prazo de validade',
    'Avaria física ou transporte'
]

export default function StockLossModal({
    isOpen,
    initialProduct,
    products,
    onClose,
    onSaved
}: StockLossModalProps) {
    const {toast} = useToast()
    const {isAdmin} = useAuth()

    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [quantity, setQuantity] = useState<string>('1')
    const [costPrice, setCostPrice] = useState<string>('')
    const [reason, setReason] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen) {
            setSelectedProduct(initialProduct)
            setSearchTerm('')
            setQuantity('1')
            setCostPrice(initialProduct ? String(initialProduct.costPrice ?? '') : '')
            setReason('')
            setError(null)
        }
    }, [isOpen, initialProduct])

    useEffect(() => {
        if (selectedProduct) {
            setCostPrice(String(selectedProduct.costPrice ?? ''))
        }
    }, [selectedProduct])

    if (!isOpen) return null

    const availableProducts = products.filter(
        (p) => p.active && Number(p.quantity || 0) > 0 && matchesSearch(p.name, searchTerm, p.barcode)
    )

    const maxQty = selectedProduct ? Number(selectedProduct.quantity || 0) : 0
    const numericQty = Number(quantity || 0)

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (!selectedProduct) {
            setError('Selecione um produto ou ser-vivo para registrar a baixa.')
            return
        }
        if (!numericQty || numericQty <= 0) {
            setError('A quantidade deve ser maior que zero.')
            return
        }
        if (numericQty > maxQty) {
            setError(`A quantidade informada (${numericQty}) excede o estoque disponível (${maxQty} un.).`)
            return
        }
        if (!reason.trim()) {
            setError('Informe o motivo da perda ou baixa de estoque.')
            return
        }

        setLoading(true)
        setError(null)
        try {
            const updated = await createStockLoss({
                productId: selectedProduct.id,
                quantity: numericQty,
                reason: reason.trim(),
                costPrice: costPrice !== '' ? Number(costPrice) : undefined
            })
            toast.warning(
                `Baixa de ${numericQty} un. de "${updated.name}" registrada no histórico de perdas.`,
                'Perda Registrada'
            )
            onSaved(updated)
            onClose()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const msg = data?.message || data?.error || 'Não foi possível registrar a perda de estoque.'
            setError(msg)
            toast.error(msg, 'Erro ao Registrar Baixa')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="px-6 py-4 bg-rose-50/80 border-b border-rose-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                            <PackageMinus className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Registrar Baixa / Perda de Estoque
                            </h3>
                            <p className="text-xs text-rose-700 font-medium">
                                Baixa auditada no histórico de movimentações (LOSS)
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-rose-100/60 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {error && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Seleção de Produto (caso não tenha vindo pré-selecionado ou queira trocar) */}
                    {!selectedProduct ? (
                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-slate-700">
                                Selecionar Item com Estoque Disponível <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Buscar por nome da espécie, produto ou código..."
                                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-rose-500 focus:outline-hidden"
                                />
                            </div>
                            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white">
                                {availableProducts.length === 0 ? (
                                    <div className="p-4 text-center text-xs text-slate-400">
                                        Nenhum item com estoque positivo encontrado.
                                    </div>
                                ) : (
                                    availableProducts.slice(0, 15).map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedProduct(p)
                                                setQuantity('1')
                                            }}
                                            className="w-full px-3.5 py-2.5 text-left hover:bg-rose-50/60 transition-colors flex items-center justify-between text-xs cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                {p.type === 'LIVING' ? (
                                                    <Fish className="h-4 w-4 text-sky-600 shrink-0" />
                                                ) : (
                                                    <Package className="h-4 w-4 text-slate-500 shrink-0" />
                                                )}
                                                <span className="font-semibold text-slate-800 truncate">
                                                    {p.name}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0 ml-2">
                                                {p.quantity} un.
                                            </span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
                            <div className="space-y-0.5 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">
                                        ID #{selectedProduct.id}
                                    </span>
                                    <span className="text-[11px] font-bold text-emerald-700">
                                        Estoque atual: {selectedProduct.quantity} un.
                                    </span>
                                </div>
                                <p className="text-sm font-bold text-slate-900 truncate">
                                    {selectedProduct.name}
                                </p>
                                <p className="text-[11px] text-slate-500 font-mono">
                                    Venda: R$ {Number(selectedProduct.salePrice || 0).toFixed(2)}
                                    {isAdmin && ` • Custo: R$ ${Number(selectedProduct.costPrice || 0).toFixed(2)}`}
                                </p>
                            </div>
                            {!initialProduct && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedProduct(null)}
                                    className="text-xs font-semibold text-sky-600 hover:underline shrink-0 cursor-pointer"
                                >
                                    Trocar item
                                </button>
                            )}
                        </div>
                    )}

                    {/* Quantidade e Custo Unitário */}
                    {selectedProduct && (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs font-semibold text-slate-700">
                                            Quantidade Baixada <span className="text-rose-500">*</span>
                                        </label>
                                        <span className="text-[11px] text-slate-500">
                                            Estoque: <strong>{maxQty} un.</strong>
                                        </span>
                                    </div>
                                    <input
                                        type="number"
                                        min={1}
                                        max={maxQty}
                                        required
                                        value={quantity}
                                        onChange={(e) => setQuantity(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:border-rose-500 font-mono"
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs font-semibold text-slate-700">
                                            Custo Unitário da Perda
                                        </label>
                                        <span className="text-[10px] text-slate-400 font-medium">
                                            (Editável)
                                        </span>
                                    </div>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">
                                            R$
                                        </span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={costPrice}
                                            onChange={(e) => setCostPrice(e.target.value)}
                                            placeholder="0,00"
                                            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:border-rose-500 font-mono"
                                        />
                                    </div>
                                </div>
                            </div>

                            {numericQty > 0 && numericQty <= maxQty && (
                                <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl text-xs space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-600 font-semibold">Prejuízo Real no Custo:</span>
                                        <span className="font-mono font-black text-rose-700 text-sm">
                                            R$ {(numericQty * Number(costPrice || selectedProduct.costPrice || 0)).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                                        <span>Valor Potencial de Venda Perdido:</span>
                                        <span className="font-mono">
                                            R$ {(numericQty * Number(selectedProduct.salePrice || 0)).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Motivo da Perda */}
                            <div className="space-y-2">
                                <label className="block text-xs font-semibold text-slate-700">
                                    Motivo da Baixa / Perda <span className="text-rose-500">*</span>
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                    {QUICK_REASONS.map((preset) => (
                                        <button
                                            key={preset}
                                            type="button"
                                            onClick={() => setReason(preset)}
                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                                                reason === preset
                                                    ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                            }`}
                                        >
                                            {preset}
                                        </button>
                                    ))}
                                </div>
                                <textarea
                                    rows={2}
                                    required
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    placeholder="Descreva o motivo detalhado da baixa..."
                                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-hidden focus:border-rose-500"
                                />
                            </div>
                        </>
                    )}

                    {/* Footer */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !selectedProduct || maxQty <= 0}
                            className="flex items-center gap-1.5 px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md disabled:opacity-50 cursor-pointer"
                        >
                            <AlertTriangle className="h-4 w-4" />
                            <span>{loading ? 'Registrando...' : 'Confirmar Baixa de Estoque'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
