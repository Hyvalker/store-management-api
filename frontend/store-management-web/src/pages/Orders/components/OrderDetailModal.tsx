import {CheckCircle2, Clock, XCircle, X} from 'lucide-react'
import type {OrderResponse} from '../../../types/order'

interface OrderDetailModalProps {
    order: OrderResponse | null
    isOpen: boolean
    isAdmin: boolean
    cancelingOrderId: number | null
    onClose: () => void
    onCancel: (orderId: number) => void
    onPay: (order: OrderResponse) => void
}

export function OrderDetailModal({
    order,
    isOpen,
    isAdmin,
    cancelingOrderId,
    onClose,
    onCancel,
    onPay,
}: OrderDetailModalProps) {
    if (!isOpen || !order) return null

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-base text-slate-900">
                                Detalhes da Venda #{order.id}
                            </h3>
                            {order.status === 'PAID' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Pago
                                </span>
                            )}
                            {order.status === 'PENDING' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300">
                                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                                    Pendente de Pagamento
                                </span>
                            )}
                            {order.status === 'CANCELED' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                    <XCircle className="h-3.5 w-3.5" />
                                    Cancelado
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500">
                            Realizada em{' '}
                            {new Date(order.createdAt).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}{' '}
                            • Cliente: {order.customerName || 'Consumidor Balcão'}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] tracking-wider border-y border-slate-100">
                            <tr>
                                <th className="py-2.5 px-3">Item / Produto</th>
                                <th className="py-2.5 px-3 text-center">Quantidade</th>
                                <th className="py-2.5 px-3 text-right">Preço Unitário</th>
                                <th className="py-2.5 px-3 text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {order.items?.map((item, index) => (
                                <tr key={index} className="hover:bg-slate-50/50">
                                    <td className="py-3 px-3 font-semibold text-slate-900">
                                        {item.productName}
                                    </td>
                                    <td className="py-3 px-3 text-center text-slate-600 font-medium">
                                        {item.quantity} un.
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono text-slate-600">
                                        R$ {Number(item.unitPrice || 0).toFixed(2)}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                                        R$ {Number(item.subtotal || 0).toFixed(2)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            {Boolean((order.discountAmount && Number(order.discountAmount) > 0) || (order.discountPercentage && Number(order.discountPercentage) > 0)) && (
                                <>
                                    <tr className="border-t border-slate-200 bg-slate-50/50">
                                        <td colSpan={3} className="py-2 px-3 font-medium text-slate-600 text-right">
                                            Subtotal dos Itens:
                                        </td>
                                        <td className="py-2 px-3 font-semibold text-slate-700 text-right font-mono text-xs">
                                            R$ {Number(order.subtotalPrice || (Number(order.totalPrice) + Number(order.discountAmount || 0))).toFixed(2)}
                                        </td>
                                    </tr>
                                    <tr className="bg-emerald-50/50 text-emerald-800">
                                        <td colSpan={3} className="py-2 px-3 font-medium text-right text-xs">
                                            {order.manualPriceOverride
                                                ? `Desconto Manual (${Number(order.discountPercentage || 0).toFixed(2)}%):`
                                                : `Desconto (${order.discountPercentage}%):`}
                                        </td>
                                        <td className="py-2 px-3 font-bold text-right font-mono text-xs text-emerald-700">
                                            - R$ {Number(order.discountAmount || 0).toFixed(2)}
                                        </td>
                                    </tr>
                                </>
                            )}
                            <tr className="border-t-2 border-slate-200 bg-slate-50/50">
                                <td colSpan={3} className="py-3 px-3 font-bold text-slate-900 text-right">
                                    Total Geral do Pedido:
                                </td>
                                <td className="py-3 px-3 font-black text-slate-900 text-right font-mono text-base">
                                    R$ {Number(order.totalPrice || 0).toFixed(2)}
                                </td>
                            </tr>
                            {order.paymentMethod && (
                                <tr className="border-t border-slate-100 bg-slate-50/30">
                                    <td colSpan={3} className="py-2 px-3 text-[11px] text-slate-500 text-right">
                                        Forma de Pagamento:
                                    </td>
                                    <td className="py-2 px-3 text-[11px] font-bold text-slate-700 text-right uppercase">
                                        {order.paymentMethod === 'PIX' ? 'PIX' :
                                         order.paymentMethod === 'MONEY' ? 'Dinheiro' :
                                         order.paymentMethod === 'DEBIT' ? 'Cartão de Débito' :
                                         order.paymentMethod === 'CREDIT' ? 'Cartão de Crédito' : order.paymentMethod}
                                    </td>
                                </tr>
                            )}
                        </tfoot>
                    </table>
                </div>

                {/* Status Alert Banner */}
                {order.status === 'PENDING' && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                        <div className="flex items-center gap-2 text-amber-800 text-xs font-bold">
                            <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                            <span>Pagamento Pendente</span>
                        </div>
                        <p className="text-xs text-amber-700 leading-relaxed">
                            Este pedido foi registrado pelo valor integral e ainda não foi quitado. Caso o cliente esteja efetuando o pagamento agora, clique abaixo para escolher a forma de pagamento e liquidar a venda.
                        </p>
                    </div>
                )}

                {order.status === 'PAID' && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Este pedido está totalmente pago e finalizado.</span>
                    </div>
                )}

                {/* Modal Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <div>
                        {order.status === 'PENDING' && (
                            <button
                                type="button"
                                disabled={cancelingOrderId === order.id}
                                onClick={() => onCancel(order.id)}
                                className="text-xs text-rose-600 hover:text-rose-700 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                            >
                                {cancelingOrderId === order.id ? 'Cancelando...' : 'Cancelar este pedido'}
                            </button>
                        )}
                        {order.status === 'PAID' && isAdmin && (
                            <button
                                type="button"
                                disabled={cancelingOrderId === order.id}
                                onClick={() => onCancel(order.id)}
                                className="text-xs text-slate-400 hover:text-rose-600 hover:underline font-medium cursor-pointer disabled:opacity-50"
                            >
                                {cancelingOrderId === order.id ? 'Estornando...' : 'Estornar pedido e devolver ao estoque'}
                            </button>
                        )}
                        {order.status === 'PAID' && !isAdmin && (
                            <span className="text-[11px] text-slate-400 italic">
                                Estorno de venda finalizada restrito a Administradores.
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                            Fechar
                        </button>

                        {order.status === 'PENDING' && (
                            <button
                                type="button"
                                onClick={() => onPay(order)}
                                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Quitar / Escolher Pagamento</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
export default OrderDetailModal
