import {
    Zap,
    Banknote,
    CreditCard,
    Clock,
    DollarSign,
    ShieldCheck,
    RotateCcw,
    AlertTriangle,
    AlertCircle
} from 'lucide-react'
import type {PaymentDiscountSettings} from '../../../services/settingsService'

export type PaymentMethod = 'pix' | 'money' | 'debit' | 'credit'

interface PosPaymentSelectorProps {
    paymentDiscounts: PaymentDiscountSettings
    selectedPaymentMethod: PaymentMethod | null
    onSelectPaymentMethod: (method: PaymentMethod | null) => void
    cartTotal: number
    cartTotalCost?: number
    activeDiscountPercent: number
    discountAmount: number
    finalToPay: number
    customerDisplayName: string
    submitting: boolean
    isAdmin?: boolean
    useManualTotal?: boolean
    manualTotalInput?: string
    manualTotalError?: string | null
    onToggleManualTotal?: (enabled: boolean) => void
    onChangeManualTotalInput?: (value: string) => void
    onCheckout: (asPaid: boolean) => void
}

export function PosPaymentSelector({
    paymentDiscounts,
    selectedPaymentMethod,
    onSelectPaymentMethod,
    cartTotal,
    cartTotalCost = 0,
    activeDiscountPercent,
    discountAmount,
    finalToPay,
    customerDisplayName,
    submitting,
    isAdmin = false,
    useManualTotal = false,
    manualTotalInput = '',
    manualTotalError = null,
    onToggleManualTotal,
    onChangeManualTotalInput,
    onCheckout,
}: PosPaymentSelectorProps) {
    const paymentLabels: Record<PaymentMethod, string> = {
        pix: 'PIX',
        money: 'Dinheiro',
        debit: 'Débito',
        credit: 'Crédito',
    }

    const isManualActive = isAdmin && useManualTotal
    const isBelowCost =
        isManualActive &&
        !manualTotalError &&
        cartTotalCost > 0 &&
        finalToPay < cartTotalCost

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            {/* Payment Method Selection with Configured Discounts */}
            <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Forma de Pagamento {isManualActive ? '(Desconto Automático Substituído)' : '(Desconto Automático)'}
                    </label>
                    <span className="text-[11px] text-slate-500 font-medium">
                        Clique para selecionar ou desmarcar
                    </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                        [
                            {id: 'pix', label: 'PIX', icon: Zap, rate: paymentDiscounts.pix},
                            {id: 'money', label: 'Dinheiro', icon: Banknote, rate: paymentDiscounts.money},
                            {id: 'debit', label: 'Débito', icon: CreditCard, rate: paymentDiscounts.debit},
                            {id: 'credit', label: 'Crédito', icon: CreditCard, rate: paymentDiscounts.credit},
                        ] as const
                    ).map((pm) => {
                        const Icon = pm.icon
                        const isSelected = selectedPaymentMethod === pm.id
                        return (
                            <button
                                key={pm.id}
                                type="button"
                                onClick={() =>
                                    onSelectPaymentMethod(isSelected ? null : pm.id)
                                }
                                className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                                    isSelected
                                        ? 'border-sky-600 bg-sky-50/80 shadow-xs ring-2 ring-sky-200'
                                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                                }`}
                            >
                                <div className="flex items-center justify-between w-full mb-1">
                                    <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800">
                                        <Icon
                                            className={`h-3.5 w-3.5 ${
                                                isSelected ? 'text-sky-600' : 'text-slate-500'
                                            }`}
                                        />
                                        <span>{pm.label}</span>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        readOnly
                                        className="h-3.5 w-3.5 rounded text-sky-600 focus:ring-sky-500 pointer-events-none"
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
                                        <span className="text-slate-500 font-medium">Integral</span>
                                    )}
                                </div>
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Admin-Only Manual Total Price Control */}
            {isAdmin && onToggleManualTotal && onChangeManualTotalInput && (
                <div
                    className={`rounded-xl border p-3.5 transition-all space-y-3 ${
                        isManualActive
                            ? 'bg-amber-50/70 border-amber-300'
                            : 'bg-slate-50/80 border-slate-200'
                    }`}
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={isManualActive}
                                onChange={(e) => onToggleManualTotal(e.target.checked)}
                                className="h-4 w-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                            />
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                <ShieldCheck className="h-4 w-4 text-amber-600" />
                                <span>Definir valor final manualmente (Admin)</span>
                            </span>
                        </label>

                        {isManualActive && (
                            <button
                                type="button"
                                onClick={() => onToggleManualTotal(false)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                                <RotateCcw className="h-3 w-3" />
                                <span>Voltar ao automático</span>
                            </button>
                        )}
                    </div>

                    {isManualActive && (
                        <div className="space-y-2.5 pt-1 border-t border-amber-200/80">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                                <div className="relative flex-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                                        R$
                                    </span>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        value={manualTotalInput}
                                        onChange={(e) => {
                                            const sanitized = e.target.value.replace(/[^0-9.,]/g, '')
                                            onChangeManualTotalInput(sanitized)
                                        }}
                                        placeholder={cartTotal.toFixed(2)}
                                        aria-label="Valor manual da venda"
                                        className={`w-full pl-9 pr-3 py-2 bg-white border rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-hidden ${
                                            manualTotalError
                                                ? 'border-rose-400 focus:border-rose-500'
                                                : 'border-amber-300 focus:border-amber-500'
                                        }`}
                                    />
                                </div>
                                <div className="text-[11px] text-slate-600 sm:text-right shrink-0">
                                    <p>
                                        Máximo: <strong className="font-mono">R$ {cartTotal.toFixed(2)}</strong>
                                    </p>
                                    {!manualTotalError && discountAmount > 0 && (
                                        <p className="text-emerald-700 font-semibold">
                                            Desconto: -R$ {discountAmount.toFixed(2)} ({activeDiscountPercent.toFixed(2)}%)
                                        </p>
                                    )}
                                </div>
                            </div>

                            {manualTotalError && (
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span>{manualTotalError}</span>
                                </div>
                            )}

                            {isBelowCost && (
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 bg-amber-100/80 border border-amber-300 rounded-lg px-2.5 py-1.5">
                                    <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                                    <span>
                                        Atenção: valor informado abaixo do custo total dos itens (R$ {cartTotalCost.toFixed(2)}).
                                    </span>
                                </div>
                            )}

                            <p className="text-[10px] text-amber-800/80">
                                Este valor substitui o percentual automático da forma de pagamento ao concluir a venda. Pedidos salvos como pendentes mantêm o valor integral até a quitação.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Summary & Calculation */}
            <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Subtotal dos itens:</span>
                    <span className="font-mono font-medium">R$ {cartTotal.toFixed(2)}</span>
                </div>

                {((isManualActive && !manualTotalError && discountAmount > 0) ||
                    (!isManualActive && selectedPaymentMethod && activeDiscountPercent > 0)) && (
                    <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold border-b border-sky-200 pb-2">
                        <span>
                            {isManualActive
                                ? `Desconto Manual (-${activeDiscountPercent.toFixed(2)}%):`
                                : `Desconto ${selectedPaymentMethod ? paymentLabels[selectedPaymentMethod] : ''} (-${activeDiscountPercent}%):`}
                        </span>
                        <span className="font-mono">- R$ {discountAmount.toFixed(2)}</span>
                    </div>
                )}

                <div className="flex items-center justify-between pt-1">
                    <div>
                        <div className="flex items-center gap-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-900">
                                Total a Pagar
                            </p>
                            {isManualActive && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                                    Valor Manual
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-sky-700">
                            {customerDisplayName}
                            {selectedPaymentMethod && ` • ${paymentLabels[selectedPaymentMethod]}`}
                        </p>
                    </div>
                    <div className="text-right">
                        {discountAmount > 0 && !manualTotalError && (
                            <p className="text-[11px] text-slate-600 line-through font-mono">
                                R$ {cartTotal.toFixed(2)}
                            </p>
                        )}
                        <p className="text-3xl font-black text-slate-900 font-mono">
                            R$ {finalToPay.toFixed(2)}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                    type="button"
                    disabled={submitting}
                    onClick={() => onCheckout(false)}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-all disabled:opacity-50 cursor-pointer"
                >
                    <Clock className="h-4 w-4" />
                    <span>Salvar como Pendente</span>
                </button>

                <button
                    type="button"
                    disabled={submitting || (isManualActive && Boolean(manualTotalError))}
                    onClick={() => onCheckout(true)}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                    <DollarSign className="h-4 w-4" />
                    <span>
                        {submitting
                            ? 'Processando...'
                            : `Concluir Venda (R$ ${finalToPay.toFixed(2)})`}
                    </span>
                </button>
            </div>
        </div>
    )
}
export default PosPaymentSelector
