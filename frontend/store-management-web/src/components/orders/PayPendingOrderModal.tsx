import {useState, useEffect} from 'react'
import {
    X,
    Zap,
    Banknote,
    CreditCard,
    CheckCircle2,
    AlertCircle,
    DollarSign,
    Receipt,
    ShieldCheck,
    RotateCcw
} from 'lucide-react'
import {payOrder} from '../../services/orderService'
import type {OrderResponse} from '../../types/order'
import {applyPriceRounding, type PaymentDiscountSettings} from '../../services/settingsService'
import {useToast} from '../../contexts/ToastContext'
import {useAuth} from '../../contexts/AuthContext'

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
    const {isAdmin} = useAuth()
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethodKey | null>('pix')
    const [useManualTotal, setUseManualTotal] = useState(false)
    const [manualTotalInput, setManualTotalInput] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen && order) {
            setSelectedMethod('pix')
            setUseManualTotal(false)
            setManualTotalInput('')
            setError(null)
        }
    }, [isOpen, order])

    if (!isOpen || !order) return null

    const grossAmount = Number(
        Number(
            order.subtotalPrice ?? Number(order.totalPrice || 0) + Number(order.discountAmount || 0)
        ).toFixed(2)
    )
    const autoDiscountPct = selectedMethod ? Number(paymentDiscounts[selectedMethod] || 0) : 0
    const rawAutoDiscount = (grossAmount * autoDiscountPct) / 100
    const autoFinalTotal = Math.max(
        0,
        applyPriceRounding(grossAmount - rawAutoDiscount, paymentDiscounts.rounding)
    )

    const isManualActive = isAdmin && useManualTotal
    const normalizedManualStr = manualTotalInput.trim().replace(',', '.')
    const parsedManualTotal =
        normalizedManualStr !== '' && Number.isFinite(Number(normalizedManualStr))
            ? Number(Number(normalizedManualStr).toFixed(2))
            : null

    let manualTotalError: string | null = null
    if (isManualActive) {
        if (normalizedManualStr === '') {
            manualTotalError = 'Informe o valor final desejado para quitar o pedido.'
        } else if (parsedManualTotal === null) {
            manualTotalError = 'Valor inválido. Use apenas números (ex: 120,00).'
        } else if (parsedManualTotal < 0) {
            manualTotalError = 'O valor manual não pode ser negativo.'
        } else if (parsedManualTotal > grossAmount) {
            manualTotalError = `O valor manual não pode ser superior ao valor bruto (R$ ${grossAmount.toFixed(2)}).`
        }
    }

    const finalTotal =
        isManualActive && parsedManualTotal !== null && !manualTotalError
            ? parsedManualTotal
            : autoFinalTotal
    const discountAmount = Math.max(0, Number((grossAmount - finalTotal).toFixed(2)))
    const discountPct = isManualActive
        ? grossAmount > 0
            ? Number(((discountAmount / grossAmount) * 100).toFixed(2))
            : 0
        : autoDiscountPct

    function handleToggleManualTotal(enabled: boolean) {
        if (!isAdmin) return
        setUseManualTotal(enabled)
        if (enabled) {
            setManualTotalInput(autoFinalTotal.toFixed(2))
        } else {
            setManualTotalInput('')
        }
        setError(null)
    }

    async function handleConfirmPayment() {
        if (!order) return
        if (!selectedMethod) {
            setError('Selecione a forma de pagamento para liquidar o pedido.')
            return
        }
        if (isManualActive && (manualTotalError || parsedManualTotal === null)) {
            setError(manualTotalError || 'Informe um valor manual válido para quitar o pedido.')
            return
        }

        setSubmitting(true)
        setError(null)

        try {
            const methodUpper = selectedMethod.toUpperCase()
            const updated = await payOrder(
                order.id,
                methodUpper,
                isManualActive ? undefined : autoDiscountPct,
                isManualActive && parsedManualTotal !== null ? parsedManualTotal : undefined
            )
            const discountNote = isManualActive
                ? ` (${PAYMENT_LABELS[selectedMethod]} • Valor Manual)`
                : autoDiscountPct > 0
                ? ` (${PAYMENT_LABELS[selectedMethod]} com ${autoDiscountPct}% OFF)`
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
                                                <span
                                                    className={`font-bold px-1.5 py-0.5 rounded-md ${
                                                        isManualActive
                                                            ? 'text-slate-400 bg-slate-200/70 line-through'
                                                            : 'text-emerald-700 bg-emerald-100'
                                                    }`}
                                                >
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

                    {/* Admin-Only Manual Price Override */}
                    {isAdmin && (
                        <div
                            className={`rounded-xl border p-3 transition-all space-y-2.5 ${
                                isManualActive
                                    ? 'bg-amber-50/70 border-amber-300'
                                    : 'bg-slate-50/80 border-slate-200'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={isManualActive}
                                        onChange={(e) => handleToggleManualTotal(e.target.checked)}
                                        className="h-3.5 w-3.5 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                                    />
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                        <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                                        <span>Definir valor manual (Admin)</span>
                                    </span>
                                </label>
                                {isManualActive && (
                                    <button
                                        type="button"
                                        onClick={() => handleToggleManualTotal(false)}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                                    >
                                        <RotateCcw className="h-3 w-3" />
                                        <span>Automático</span>
                                    </button>
                                )}
                            </div>

                            {isManualActive && (
                                <div className="space-y-2 pt-1 border-t border-amber-200/80">
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                                            R$
                                        </span>
                                        <input
                                            type="text"
                                            inputMode="decimal"
                                            value={manualTotalInput}
                                            onChange={(e) => {
                                                const sanitized = e.target.value.replace(/[^0-9.,]/g, '')
                                                setManualTotalInput(sanitized)
                                            }}
                                            placeholder={grossAmount.toFixed(2)}
                                            aria-label="Valor manual para quitação"
                                            className={`w-full pl-9 pr-3 py-2 bg-white border rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-hidden ${
                                                manualTotalError
                                                    ? 'border-rose-400 focus:border-rose-500'
                                                    : 'border-amber-300 focus:border-amber-500'
                                            }`}
                                        />
                                    </div>
                                    {manualTotalError && (
                                        <p className="text-[11px] font-semibold text-rose-700 flex items-center gap-1">
                                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                            <span>{manualTotalError}</span>
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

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

                        {((isManualActive && !manualTotalError && discountAmount > 0) ||
                            (!isManualActive && selectedMethod && discountPct > 0)) && (
                            <div className="flex items-center justify-between text-emerald-700 font-semibold border-b border-slate-200 pb-2">
                                <span>
                                    {isManualActive
                                        ? `Desconto Manual (-${discountPct.toFixed(2)}%):`
                                        : `Desconto ${selectedMethod ? PAYMENT_LABELS[selectedMethod] : ''} (-${discountPct}%):`}
                                </span>
                                <span className="font-mono">- R$ {discountAmount.toFixed(2)}</span>
                            </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                                        Total Final a Receber
                                    </p>
                                    {isManualActive && (
                                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                                            Manual
                                        </span>
                                    )}
                                </div>
                                {selectedMethod && (
                                    <p className="text-[11px] text-emerald-700 font-semibold">
                                        Via {PAYMENT_LABELS[selectedMethod]}
                                    </p>
                                )}
                            </div>
                            <div className="text-right">
                                {discountAmount > 0 && !manualTotalError && (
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
                            disabled={submitting || !selectedMethod || (isManualActive && Boolean(manualTotalError))}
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
