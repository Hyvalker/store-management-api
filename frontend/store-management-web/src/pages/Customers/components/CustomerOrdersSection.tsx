import {
    DollarSign,
    Clock,
    ShoppingBag,
    Receipt,
    CheckCircle2,
    XCircle,
    RefreshCw,
    Calendar,
    AlertTriangle,
    Eye
} from 'lucide-react'
import type {OrderResponse} from '../../../types/order'
import type {Product} from '../../../types/product'

interface CustomerOrdersSectionProps {
    customerOrders: OrderResponse[]
    products: Product[]
    loadingOrders: boolean
    orderStatusFilter: 'ALL' | 'PENDING' | 'PAID' | 'CANCELED'
    setOrderStatusFilter: (status: 'ALL' | 'PENDING' | 'PAID' | 'CANCELED') => void
    onRefreshOrders: () => void
    onSelectOrderDetails: (order: OrderResponse) => void
    onPayOrder: (order: OrderResponse) => void
    onCancelOrder: (orderId: number) => void
    cancelingOrderId: number | null
}

export function CustomerOrdersSection({
    customerOrders,
    products,
    loadingOrders,
    orderStatusFilter,
    setOrderStatusFilter,
    onRefreshOrders,
    onSelectOrderDetails,
    onPayOrder,
    onCancelOrder,
    cancelingOrderId,
}: CustomerOrdersSectionProps) {
    const paidOrders = customerOrders.filter((o) => o.status === 'PAID')
    const pendingOrders = customerOrders.filter((o) => o.status === 'PENDING')
    const canceledOrders = customerOrders.filter((o) => o.status === 'CANCELED')

    const totalPaidAmount = paidOrders.reduce((acc, o) => acc + Number(o.totalPrice || 0), 0)
    const totalPendingAmount = pendingOrders.reduce((acc, o) => acc + Number(o.totalPrice || 0), 0)
    const paidOrdersCount = paidOrders.length
    const pendingOrdersCount = pendingOrders.length

    const filteredOrders = customerOrders.filter((order) => {
        if (orderStatusFilter === 'ALL') return true
        return order.status === orderStatusFilter
    })

    return (
        <div className="space-y-6 animate-in fade-in duration-150">
            {/* Financial Summary & KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                        <span className="text-xs font-medium">Total em Compras Pagas</span>
                        <DollarSign className="h-4 w-4 text-emerald-600" />
                    </div>
                    <p className="text-2xl font-black text-slate-900">
                        R$ {totalPaidAmount.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                        {paidOrdersCount} compra(s) quitada(s)
                    </p>
                </div>

                <div
                    className={`p-5 rounded-2xl border shadow-xs transition-all ${
                        pendingOrdersCount > 0
                            ? 'bg-amber-50/50 border-amber-300'
                            : 'bg-white border-slate-200/80'
                    }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <span
                            className={`text-xs font-semibold ${
                                pendingOrdersCount > 0 ? 'text-amber-800' : 'text-slate-500'
                            }`}
                        >
                            Pendente de Pagamento
                        </span>
                        <Clock
                            className={`h-4 w-4 ${
                                pendingOrdersCount > 0 ? 'text-amber-600' : 'text-slate-400'
                            }`}
                        />
                    </div>
                    <p
                        className={`text-2xl font-black ${
                            pendingOrdersCount > 0 ? 'text-amber-700' : 'text-slate-900'
                        }`}
                    >
                        R$ {totalPendingAmount.toFixed(2)}
                    </p>
                    <p
                        className={`text-[11px] mt-1 ${
                            pendingOrdersCount > 0 ? 'text-amber-700 font-medium' : 'text-slate-400'
                        }`}
                    >
                        {pendingOrdersCount > 0
                            ? `${pendingOrdersCount} pedido(s) aguardando quitação`
                            : 'Nenhum valor pendente'}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                        <span className="text-xs font-medium">Total de Pedidos</span>
                        <ShoppingBag className="h-4 w-4 text-sky-600" />
                    </div>
                    <p className="text-2xl font-black text-slate-900">
                        {customerOrders.length}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                        Pedidos registrados no histórico
                    </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                        <span className="text-xs font-medium">Ticket Médio</span>
                        <Receipt className="h-4 w-4 text-indigo-600" />
                    </div>
                    <p className="text-2xl font-black text-slate-900">
                        R$ {paidOrdersCount > 0 ? (totalPaidAmount / paidOrdersCount).toFixed(2) : '0,00'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                        Média por pedido pago
                    </p>
                </div>
            </div>

            {/* Filter Bar & Controls */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setOrderStatusFilter('ALL')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            orderStatusFilter === 'ALL'
                                ? 'bg-sky-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Todos ({customerOrders.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setOrderStatusFilter('PENDING')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            orderStatusFilter === 'PENDING'
                                ? 'bg-amber-600 text-white shadow-xs'
                                : pendingOrdersCount > 0
                                ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Pendentes ({pendingOrdersCount})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setOrderStatusFilter('PAID')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            orderStatusFilter === 'PAID'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Pagos ({paidOrdersCount})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setOrderStatusFilter('CANCELED')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            orderStatusFilter === 'CANCELED'
                                ? 'bg-slate-700 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Cancelados ({canceledOrders.length})</span>
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onRefreshOrders}
                    disabled={loadingOrders}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold transition-all self-end sm:self-auto cursor-pointer"
                    title="Recarregar pedidos"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                    <span>Atualizar</span>
                </button>
            </div>

            {/* Orders List */}
            {loadingOrders ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-400 text-xs">
                    Carregando histórico de pedidos...
                </div>
            ) : filteredOrders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2">
                    <ShoppingBag className="h-10 w-10 text-slate-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">
                        Nenhum pedido encontrado.
                    </p>
                    <p className="text-xs text-slate-500">
                        {customerOrders.length === 0
                            ? 'Este cliente ainda não possui compras registradas. Vendas realizadas no caixa associadas a este cliente aparecerão aqui.'
                            : 'Não há pedidos para o filtro selecionado.'}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredOrders.map((order) => {
                        const isPending = order.status === 'PENDING'
                        const isPaid = order.status === 'PAID'
                        const isCanceled = order.status === 'CANCELED'
                        const hasStockIssue =
                            isPending &&
                            order.items?.some((item) => {
                                const prod = products.find((p) => p.id === item.productId)
                                return prod && (Number(prod.quantity || 0) < item.quantity || !prod.active)
                            })
                        const orderDate = new Date(order.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                        })

                        return (
                            <div
                                key={order.id}
                                className={`bg-white rounded-2xl border p-5 shadow-xs transition-all space-y-4 ${
                                    isPending
                                        ? 'border-amber-300 hover:border-amber-400'
                                        : isPaid
                                        ? 'border-slate-200/80 hover:border-slate-300'
                                        : 'border-slate-200 bg-slate-50/50 opacity-75'
                                }`}
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <span className="text-sm font-black text-slate-900 tracking-tight font-mono">
                                            Pedido #{order.id}
                                        </span>
                                        <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                            {orderDate}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {isPending && hasStockIssue && (
                                            <span
                                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200"
                                                title="Um ou mais itens deste pedido possuem estoque insuficiente no momento"
                                            >
                                                <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                                                Estoque Baixo
                                            </span>
                                        )}
                                        {isPaid && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Pago
                                            </span>
                                        )}
                                        {isPending && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300">
                                                <Clock className="h-3.5 w-3.5 text-amber-600" />
                                                Pendente de Pagamento
                                            </span>
                                        )}
                                        {isCanceled && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                                <XCircle className="h-3.5 w-3.5" />
                                                Cancelado
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Items preview and Total */}
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="space-y-1.5 flex-1">
                                        <span className="text-[10px] text-slate-400 uppercase font-semibold">
                                            Itens do Pedido ({order.items.reduce((acc, i) => acc + i.quantity, 0)} unidades):
                                        </span>
                                        <div className="flex flex-wrap gap-1.5">
                                            {order.items.map((item, idx) => (
                                                <span
                                                    key={idx}
                                                    className="inline-flex items-center gap-1 text-xs bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-lg text-slate-700 font-medium"
                                                >
                                                    <strong className="text-slate-900">{item.quantity}x</strong>
                                                    <span>{item.productName}</span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="text-left md:text-right shrink-0">
                                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                                            Valor Total
                                        </span>
                                        <span className="text-xl font-black text-slate-900 font-mono">
                                            R$ {Number(order.totalPrice || 0).toFixed(2)}
                                        </span>
                                    </div>
                                </div>

                                {/* Action buttons */}
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => onSelectOrderDetails(order)}
                                        className="flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 hover:underline cursor-pointer"
                                    >
                                        <Eye className="h-3.5 w-3.5" />
                                        <span>Ver Itens & Detalhes ({order.items.length} itens)</span>
                                    </button>

                                    {isPending && (
                                        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                            <button
                                                type="button"
                                                disabled={cancelingOrderId === order.id}
                                                onClick={() => onCancelOrder(order.id)}
                                                className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-xl font-semibold transition-all disabled:opacity-50 cursor-pointer"
                                            >
                                                {cancelingOrderId === order.id ? 'Cancelando...' : 'Cancelar Pedido'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onPayOrder(order)}
                                                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                                            >
                                                <CheckCircle2 className="h-4 w-4" />
                                                <span>Quitar / Pagar</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
export default CustomerOrdersSection
