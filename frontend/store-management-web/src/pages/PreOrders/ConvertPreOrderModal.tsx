import {useEffect, useMemo, useState} from 'react'
import {
    X,
    CheckCircle2,
    Truck,
    AlertTriangle,
    AlertCircle,
    PackagePlus,
    RefreshCw
} from 'lucide-react'
import {convertPreOrderToShipment} from '../../services/preOrderService'
import type {PreOrder, ConvertPreOrderRequest} from '../../types/preOrder'
import {useToast} from '../../contexts/ToastContext'

interface ConferenceItem {
    id: number
    productId?: number | null
    name: string
    type: 'LIVING' | 'PRODUCT'
    subCategory?: PreOrder['items'][number]['subCategory']
    imageSlug?: string | null
    barcode?: string | null
    notes?: string | null
    orderedQty: number
    included: boolean
    arrivedQty: string
    baseUnitCost: string
    salePrice: string
}

interface ConvertPreOrderModalProps {
    preOrder: PreOrder | null
    isOpen: boolean
    onClose: () => void
    onConverted: (updated: PreOrder) => void
}

function getTodayIso(): string {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

function formatCurrency(val: number): string {
    return `R$ ${Number(val || 0).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`
}

function parseNonNeg(val: string): number {
    const n = Number(val)
    if (!val || isNaN(n) || n < 0) return 0
    return n
}

export function ConvertPreOrderModal({
    preOrder,
    isOpen,
    onClose,
    onConverted
}: ConvertPreOrderModalProps) {
    const {toast} = useToast()

    const [shipmentDate, setShipmentDate] = useState(getTodayIso())
    const [freightCost, setFreightCost] = useState('0')
    const [otherCosts, setOtherCosts] = useState('0')
    const [notes, setNotes] = useState('')
    const [rows, setRows] = useState<ConferenceItem[]>([])
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen && preOrder) {
            setShipmentDate(getTodayIso())
            setFreightCost(String(preOrder.freightCost ?? 0))
            setOtherCosts(String(preOrder.otherCosts ?? 0))
            setNotes(preOrder.notes || '')
            setRows(
                preOrder.items.map((it) => ({
                    id: it.id,
                    productId: it.productId,
                    name: it.name,
                    type: it.type,
                    subCategory: it.subCategory,
                    imageSlug: it.imageSlug,
                    barcode: it.barcode,
                    notes: it.notes,
                    orderedQty: it.quantity,
                    included: true,
                    arrivedQty: String(it.quantity),
                    baseUnitCost: String(it.baseUnitCost),
                    salePrice: String(it.salePrice)
                }))
            )
            setError(null)
        }
    }, [isOpen, preOrder])

    const allocation = useMemo(() => {
        const freight = parseNonNeg(freightCost)
        const others = parseNonNeg(otherCosts)
        const extraTotal = freight + others

        const activeRows = rows.filter((r) => r.included)
        const productsTotal = activeRows.reduce(
            (sum, r) => sum + parseNonNeg(r.baseUnitCost) * Math.max(0, Math.floor(Number(r.arrivedQty) || 0)),
            0
        )
        const totalUnits = activeRows.reduce(
            (sum, r) => sum + Math.max(0, Math.floor(Number(r.arrivedQty) || 0)),
            0
        )

        const effectiveById = new Map<number, number>()
        for (const r of activeRows) {
            const qty = Math.max(0, Math.floor(Number(r.arrivedQty) || 0))
            const base = parseNonNeg(r.baseUnitCost)
            if (qty <= 0 || extraTotal === 0) {
                effectiveById.set(r.id, base)
                continue
            }
            const weight =
                productsTotal > 0
                    ? (base * qty) / productsTotal
                    : totalUnits > 0
                    ? qty / totalUnits
                    : 0
            const extraPerUnit = (extraTotal * weight) / qty
            effectiveById.set(r.id, Number((base + extraPerUnit).toFixed(2)))
        }

        return {
            activeCount: activeRows.length,
            excludedCount: rows.length - activeRows.length,
            totalUnits,
            productsTotal: Number(productsTotal.toFixed(2)),
            extraTotal: Number(extraTotal.toFixed(2)),
            totalAmount: Number((productsTotal + extraTotal).toFixed(2)),
            effectiveById
        }
    }, [rows, freightCost, otherCosts])

    if (!isOpen || !preOrder) return null

    function updateRow(id: number, patch: Partial<ConferenceItem>) {
        setRows((prev) => prev.map((r) => (r.id === id ? {...r, ...patch} : r)))
    }

    async function handleConfirmConversion() {
        if (!preOrder) return
        setError(null)

        const selected = rows.filter((r) => r.included)
        if (selected.length === 0) {
            setError('Marque pelo menos um item que chegou para efetivar a remessa.')
            return
        }

        for (const r of selected) {
            const qty = Number(r.arrivedQty)
            if (!r.arrivedQty || isNaN(qty) || qty < 1 || !Number.isInteger(qty)) {
                setError(`Informe uma quantidade recebida válida (>= 1) para "${r.name}", ou desmarque o item se não chegou.`)
                return
            }
            if (r.salePrice === '' || isNaN(Number(r.salePrice)) || Number(r.salePrice) < 0) {
                setError(`Informe um preço de venda válido para "${r.name}".`)
                return
            }
        }

        setSubmitting(true)
        try {
            const payload: ConvertPreOrderRequest = {
                shipmentDate,
                freightCost: parseNonNeg(freightCost),
                otherCosts: parseNonNeg(otherCosts),
                notes: notes.trim() || null,
                items: selected.map((r) => ({
                    id: r.id,
                    productId: r.productId ?? null,
                    name: r.name,
                    type: r.type,
                    subCategory: r.subCategory,
                    imageSlug: r.imageSlug ?? null,
                    barcode: r.barcode ?? null,
                    quantity: Number(r.arrivedQty),
                    baseUnitCost: parseNonNeg(r.baseUnitCost),
                    salePrice: Number(Number(r.salePrice).toFixed(2)),
                    notes: r.notes ?? null
                }))
            }

            const converted = await convertPreOrderToShipment(preOrder.id, payload)
            toast.success(
                `Pedido #${preOrder.id} convertido na Remessa #${converted.convertedShipmentId}! Estoque, CMP e novos produtos atualizados.`,
                'Chegada Efetivada'
            )
            onConverted(converted)
            onClose()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const msg = data?.message || data?.error || 'Não foi possível converter o pedido em remessa.'
            setError(msg)
            toast.error(msg, 'Erro na Conversão')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl overflow-hidden max-h-[94vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                            <Truck className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold">
                                Conferência de Chegada — Pedido #{preOrder.id}
                                {preOrder.title ? ` (${preOrder.title})` : ''}
                            </h3>
                            <p className="text-xs text-slate-400">
                                Fornecedor: {preOrder.supplierName} • Ajuste perdas, faltas ou frete real antes de atualizar o estoque.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5 overflow-y-auto">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <p>
                            <strong>Conferência antes de efetivar:</strong> Desmarque itens que não vieram ou morreram no transporte, ajuste as quantidades reais recebidas e confirme o frete/custos finais. O rateio será recalculado automaticamente sobre os itens recebidos.
                        </p>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Real Costs & Arrival Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Data da Chegada
                            </label>
                            <input
                                type="date"
                                value={shipmentDate}
                                onChange={(e) => setShipmentDate(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Frete Real (R$)
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={freightCost}
                                onChange={(e) => setFreightCost(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Outros Custos (R$)
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={otherCosts}
                                onChange={(e) => setOtherCosts(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Observação da Chegada
                            </label>
                            <input
                                type="text"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Ex: 2 perdas no transporte..."
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                    </div>

                    {/* Items Conference Table */}
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs text-slate-700">
                                <thead className="bg-slate-50 uppercase text-[10px] tracking-wider text-slate-500 border-b border-slate-200">
                                    <tr>
                                        <th className="py-2.5 px-3 text-center w-12">Chegou?</th>
                                        <th className="py-2.5 px-3">Item / Destino no Catálogo</th>
                                        <th className="py-2.5 px-3 text-center">Qtd. Recebida</th>
                                        <th className="py-2.5 px-3 text-right">Custo Base</th>
                                        <th className="py-2.5 px-3 text-right">Custo Efetivo</th>
                                        <th className="py-2.5 px-3 text-right">Preço Venda</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {rows.map((r) => {
                                        const effCost = allocation.effectiveById.get(r.id) ?? parseNonNeg(r.baseUnitCost)
                                        const diffQty = (Number(r.arrivedQty) || 0) - r.orderedQty
                                        return (
                                            <tr
                                                key={r.id}
                                                className={`transition-colors ${
                                                    r.included ? 'bg-white hover:bg-slate-50/70' : 'bg-rose-50/40 opacity-60'
                                                }`}
                                            >
                                                <td className="py-3 px-3 text-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={r.included}
                                                        onChange={(e) => updateRow(r.id, {included: e.target.checked})}
                                                        className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                                    />
                                                </td>
                                                <td className="py-3 px-3">
                                                    <p className={`font-bold ${r.included ? 'text-slate-900' : 'line-through text-slate-500'}`}>
                                                        {r.name}
                                                    </p>
                                                    <div className="flex items-center gap-1.5 mt-0.5">
                                                        {r.productId ? (
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">
                                                                <RefreshCw className="h-2.5 w-2.5" />
                                                                Atualizará estoque + CMP
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                                                                <PackagePlus className="h-2.5 w-2.5" />
                                                                Criará novo produto
                                                            </span>
                                                        )}
                                                        {!r.included && (
                                                            <span className="text-[10px] font-bold text-rose-600">
                                                                (Descartado / Não chegou)
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 text-center">
                                                    <div className="inline-flex flex-col items-center gap-0.5">
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            step="1"
                                                            disabled={!r.included}
                                                            value={r.arrivedQty}
                                                            onChange={(e) => updateRow(r.id, {arrivedQty: e.target.value})}
                                                            className="w-20 px-2 py-1 text-center bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-900 disabled:bg-slate-100 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                                        />
                                                        <span className="text-[10px] text-slate-400">
                                                            Pedido: {r.orderedQty}
                                                            {r.included && diffQty !== 0 && (
                                                                <strong className={diffQty < 0 ? 'text-rose-600 ml-1' : 'text-emerald-600 ml-1'}>
                                                                    ({diffQty > 0 ? `+${diffQty}` : diffQty})
                                                                </strong>
                                                            )}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 text-right">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        disabled={!r.included}
                                                        value={r.baseUnitCost}
                                                        onChange={(e) => updateRow(r.id, {baseUnitCost: e.target.value})}
                                                        className="w-24 px-2 py-1 text-right bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 disabled:bg-slate-100 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                                    />
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono font-bold text-sky-800 bg-sky-50/40">
                                                    {r.included ? formatCurrency(effCost) : '—'}
                                                </td>
                                                <td className="py-3 px-3 text-right">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        disabled={!r.included}
                                                        value={r.salePrice}
                                                        onChange={(e) => updateRow(r.id, {salePrice: e.target.value})}
                                                        className="w-24 px-2 py-1 text-right bg-emerald-50/50 border border-emerald-300 rounded-lg font-mono font-bold text-emerald-900 disabled:bg-slate-100 focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                                                    />
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Summary Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                        <div>
                            <p className="text-[10px] font-bold uppercase text-slate-500">Itens Confirmados</p>
                            <p className="text-base font-black text-slate-900 mt-0.5">
                                {allocation.activeCount} ({allocation.totalUnits} un.)
                            </p>
                            {allocation.excludedCount > 0 && (
                                <p className="text-[10px] text-rose-600 font-semibold">
                                    {allocation.excludedCount} desmarcado(s)
                                </p>
                            )}
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase text-slate-500">Produtos</p>
                            <p className="text-base font-bold font-mono text-slate-800 mt-0.5">
                                {formatCurrency(allocation.productsTotal)}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase text-slate-500">Frete + Extras</p>
                            <p className="text-base font-bold font-mono text-amber-700 mt-0.5">
                                {formatCurrency(allocation.extraTotal)}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase text-sky-700">Total Remessa Real</p>
                            <p className="text-base font-black font-mono text-sky-900 mt-0.5">
                                {formatCurrency(allocation.totalAmount)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/70">
                    <p className="text-[11px] text-slate-500">
                        Ao confirmar, será gerada uma Remessa Concluída e o estoque/CMP será atualizado imediatamente.
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            disabled={submitting || allocation.activeCount === 0}
                            onClick={handleConfirmConversion}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                {submitting
                                    ? 'Efetivando Chegada...'
                                    : 'OK — Converter em Remessa Real e Atualizar Estoque'}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ConvertPreOrderModal
