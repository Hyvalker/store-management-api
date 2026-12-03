import {
    X,
    Truck,
    Building2,
    Calendar,
    CheckCircle2,
    Clock,
    Edit2,
    FileText
} from 'lucide-react'
import type {InboundShipment} from '../../types/inboundShipment'

interface ShipmentDetailModalProps {
    shipment: InboundShipment | null
    isOpen: boolean
    completing?: boolean
    onClose: () => void
    onEdit?: (shipment: InboundShipment) => void
    onComplete?: (shipment: InboundShipment) => void
}

function formatCurrency(value: number | null | undefined): string {
    return `R$ ${Number(value || 0).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`
}

function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return '—'
    const [year, month, day] = dateStr.split('T')[0].split('-')
    if (!year || !month || !day) return dateStr
    return `${day}/${month}/${year}`
}

export function ShipmentDetailModal({
    shipment,
    isOpen,
    completing = false,
    onClose,
    onEdit,
    onComplete
}: ShipmentDetailModalProps) {
    if (!isOpen || !shipment) return null

    const extraCostsTotal = Number(shipment.freightCost || 0) + Number(shipment.otherCosts || 0)
    const isPending = shipment.status === 'PENDING'

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden max-h-[92vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                            <Truck className="h-5 w-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-slate-900">
                                    Remessa #{shipment.id}
                                </h3>
                                <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                        isPending
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                >
                                    {isPending ? <Clock className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                                    {isPending ? 'Pendente' : 'Concluída'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 flex items-center gap-3 mt-0.5">
                                <span className="inline-flex items-center gap-1">
                                    <Building2 className="h-3.5 w-3.5" />
                                    {shipment.supplierName}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5" />
                                    {formatDate(shipment.shipmentDate)}
                                </span>
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5 overflow-y-auto">
                    {/* KPI Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <p className="text-[11px] font-semibold text-slate-500 uppercase">Produtos</p>
                            <p className="text-base font-bold text-slate-900 font-mono mt-1">
                                {formatCurrency(shipment.productsTotal)}
                            </p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <p className="text-[11px] font-semibold text-slate-500 uppercase">Frete</p>
                            <p className="text-base font-bold text-slate-900 font-mono mt-1">
                                {formatCurrency(shipment.freightCost)}
                            </p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <p className="text-[11px] font-semibold text-slate-500 uppercase">Outros Custos</p>
                            <p className="text-base font-bold text-slate-900 font-mono mt-1">
                                {formatCurrency(shipment.otherCosts)}
                            </p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
                            <p className="text-[11px] font-bold text-sky-700 uppercase">Total Remessa</p>
                            <p className="text-base font-extrabold text-sky-900 font-mono mt-1">
                                {formatCurrency(shipment.totalAmount)}
                            </p>
                        </div>
                    </div>

                    {shipment.notes && (
                        <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/70 flex items-start gap-2.5 text-xs text-slate-700">
                            <FileText className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                                <p className="font-bold text-slate-800 mb-0.5">Observações:</p>
                                <p>{shipment.notes}</p>
                            </div>
                        </div>
                    )}

                    {/* Items Table */}
                    <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs text-slate-600">
                                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                                    <tr>
                                        <th className="py-3 px-4 font-semibold">Produto / Ser-vivo</th>
                                        <th className="py-3 px-3 font-semibold text-center">Qtd.</th>
                                        <th className="py-3 px-3 font-semibold text-right">Custo Base</th>
                                        <th className="py-3 px-3 font-semibold text-right">Rateio/un</th>
                                        <th className="py-3 px-3 font-semibold text-right">Custo Efetivo</th>
                                        <th className="py-3 px-3 font-semibold text-right">Novo Preço Venda</th>
                                        <th className="py-3 px-4 font-semibold text-right">Subtotal Efetivo</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {shipment.items.map((item) => {
                                        const extraPerUnit = Number(item.effectiveUnitCost) - Number(item.baseUnitCost)
                                        const lineEffectiveTotal = Number(item.effectiveUnitCost) * item.quantity
                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50/70">
                                                <td className="py-3 px-4">
                                                    <p className="font-bold text-slate-900">{item.productName}</p>
                                                    <span
                                                        className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                                            item.productType === 'LIVING'
                                                                ? 'bg-blue-50 text-blue-700'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {item.productType === 'LIVING' ? 'Ser-vivo' : 'Produto'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-center font-bold text-slate-900">
                                                    {item.quantity} un.
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono text-slate-600">
                                                    {formatCurrency(item.baseUnitCost)}
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono text-amber-700">
                                                    {extraCostsTotal > 0 ? `+${formatCurrency(extraPerUnit)}` : '—'}
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono font-bold text-sky-800 bg-sky-50/40">
                                                    {formatCurrency(item.effectiveUnitCost)}
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono">
                                                    {item.suggestedSalePrice != null ? (
                                                        <span className="font-bold text-emerald-700">
                                                            {formatCurrency(item.suggestedSalePrice)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">Mantido ({formatCurrency(item.productCurrentSalePrice)})</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                                                    {formatCurrency(lineEffectiveTotal)}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/70">
                    <div className="text-[11px] text-slate-500">
                        {shipment.completedAt
                            ? `Efetivada no estoque em ${new Date(shipment.completedAt).toLocaleString('pt-BR')}`
                            : 'Esta remessa ainda está pendente e não alterou o estoque ou CMP dos produtos.'}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                            Fechar
                        </button>
                        {isPending && onEdit && (
                            <button
                                type="button"
                                onClick={() => onEdit(shipment)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                                <span>Editar Remessa</span>
                            </button>
                        )}
                        {isPending && onComplete && (
                            <button
                                type="button"
                                disabled={completing}
                                onClick={() => onComplete(shipment)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer"
                            >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>{completing ? 'Efetivando...' : 'Concluir e Efetivar Estoque'}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ShipmentDetailModal
