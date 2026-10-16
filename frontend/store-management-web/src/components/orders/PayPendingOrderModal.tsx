import {useState, useEffect} from 'react'
import {
    X,
    Zap,
    Banknote,
    CreditCard,
    CheckCircle2,
    AlertCircle,
    DollarSign,
    Receipt
} from 'lucide-react'
import {payOrder} from '../../services/orderService'
import type {OrderResponse} from '../../types/order'
import type {PaymentDiscountSettings} from '../../services/settingsService'
import {useToast} from '../../contexts/ToastContext'

type PaymentMethodKey = 'pix' | 'money' | 'debit' | 'credit'

interface PayPendingOrderModalProps {
    order: OrderResponse | null
    isOpen: boolean
    paymentDiscounts: PaymentDiscountSettings
    onClose: () => void
    onPaid: (updatedOrder: OrderResponse) => void
}

const PAYMENT_LABELS: Record<PaymentMethodKey, string> = {
    pix: 'PIX',
    money: 'Dinheiro',
    debit: 'Débito',
    credit: 'Crédito',
}

export default function PayPendingOrderModal({
    order,
    isOpen,
    paymentDiscounts,
    onClose,
    onPaid,
}: PayPendingOrderModalProps) {
    const {toast} = useToast()
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethodKey | null>('pix')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen && order) {
            setSelectedMethod('pix')
            setError(null)
        }
    }, [isOpen, order])

    if (!isOpen || !order) return null

    const grossAmount = Number(
        order.subtotalPrice ?? Number(order.totalPrice || 0) + Number(order.discountAmount || 0)
    )
    const discountPct = selectedMethod ? Number(paymentDiscounts[selectedMethod] || 0) : 0
    const discountAmount = Number(((grossAmount * discountPct) / 100).toFixed(2))
    const finalTotal = Math.max(0, grossAmount - discountAmount)

    async function handleConfirmPayment() {
        if (!order) return
        if (!selectedMethod) {
            setError('Selecione a forma de pagamento para liquidar o pedido.')
            return
        }

        setSubmitting(true)
        setError(null)

        try {
            const methodUpper = selectedMethod.toUpperCase()
            const updated = await payOrder(order.id, methodUpper, discountPct)
            const discountNote =
                discountPct > 0
                    ? ` (${PAYMENT_LABELS[selectedMethod]} com ${discountPct}% OFF)`
                    : ` (${PAYMENT_LABELS[selectedMethod]})`
            toast.success(
                `Pagamento do pedido #${order.id} confirmado! Valor recebido: R$ ${Number(updated.totalPrice).toFixed(2)}${discountNote}`,
                'Pagamento Liquidado'
            )
            onPaid(updated)
            onClose()
        } catch (err: unknown) {
            const apiError = (
                err as {response?: {data?: {message?: string; error?: string}}}
            )?.response?.data
            const errorMsg =
                apiError?.message ||
                apiError?.error ||
                'Não foi possível registrar o pagamento deste pedido.'
            setError(errorMsg)
            toast.error(errorMsg, 'Erro no Pagamento')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                            <DollarSign className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold">
                                Quitar Pedido Pendente #{order.id}
                            </h2>
                            <p className="text-[11px] text-slate-400">
                                Cliente: {order.customerName || 'Consumidor Balcão'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-6 space-y-5">
                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Payment Method Selection */}
                    <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Escolha a Forma de Pagamento *
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                            {(
                                [
                                    {id: 'pix', label: 'PIX', icon: Zap, rate: paymentDiscounts.pix},
                                    {id: 'money', label: 'Dinheiro', icon: Banknote, rate: paymentDiscounts.money},
                                    {id: 'debit', label: 'Débito', icon: CreditCard, rate: paymentDiscounts.debit},
                                    {id: 'credit', label: 'Crédito', icon: CreditCard, rate: paymentDiscounts.credit},
                                ] as const
                            ).map((pm) => {
                                const Icon = pm.icon
                                const isSelected = selectedMethod === pm.id
                                return (
                                    <button
                                        key={pm.id}
                                        type="button"
                                        onClick={() => setSelectedMethod(pm.id)}
                                        className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                                            isSelected
                                                ? 'border-emerald-600 bg-emerald-50/80 shadow-xs ring-2 ring-emerald-200'
                                                : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between w-full mb-1.5">
                                            <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800">
                                                <Icon
                                                    className={`h-4 w-4 ${
                                                        isSelected ? 'text-emerald-600' : 'text-slate-500'
                                                    }`}
                                                />
                                                <span>{pm.label}</span>
                                            </div>
                                            <input
                                                type="radio"
                                                checked={isSelected}
                                                readOnly
                                                className="h-3.5 w-3.5 text-emerald-600 focus:ring-emerald-500 pointer-events-none"
                                            />
                                        </div>
                                        <div className="flex items-center justify-between text-[11px]">
                                            {pm.rate > 0 ? (
                                                <span className="font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-md">
                                                    -{pm.rate}% OFF
                                                </span>
                                            ) : (
                                                <span className="text-slate-500 font-medium">Valor Integral</span>
                                            )}
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between text-slate-600">
                            <span className="flex items-center gap-1.5">
                                <Receipt className="h-3.5 w-3.5 text-slate-400" />
                                <span>Valor Bruto do Pedido:</span>
                            </span>
                            <span className="font-mono font-semibold text-slate-800">
                                R$ {grossAmount.toFixed(2)}
                            </span>
                        </div>

                        {selectedMethod && discountPct > 0 && (
                            <div className="flex items-center justify-between text-emerald-700 font-semibold border-b border-slate-200 pb-2">
                                <span>
                                    Desconto {PAYMENT_LABELS[selectedMethod]} (-{discountPct}%):
                                </span>
                                <span className="font-mono">- R$ {discountAmount.toFixed(2)}</span>
                            </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                                    Total Final a Receber
                                </p>
                                {selectedMethod && (
                                    <p className="text-[11px] text-emerald-700 font-semibold">
                                        Via {PAYMENT_LABELS[selectedMethod]}
                                    </p>
                                )}
                            </div>
                            <div className="text-right">
                                {discountPct > 0 && (
                                    <p className="text-[11px] text-slate-400 line-through font-mono">
                                        R$ {grossAmount.toFixed(2)}
                                    </p>
                                )}
                                <p className="text-2xl font-black text-slate-900 font-mono">
                                    R$ {finalTotal.toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            disabled={submitting || !selectedMethod}
                            onClick={handleConfirmPayment}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                {submitting
                                    ? 'Liquidando...'
                                    : `Confirmar Recebimento (R$ ${finalTotal.toFixed(2)})`}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
