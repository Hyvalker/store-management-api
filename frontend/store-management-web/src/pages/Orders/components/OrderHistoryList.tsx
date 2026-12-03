import {useState, useMemo, useEffect} from 'react'
import {
    Receipt,
    Search,
    Eye,
    EyeOff,
    CheckCircle2,
    Clock,
    XCircle,
    AlertTriangle,
    ChevronRight,
    ChevronLeft,
    ChevronsLeft,
    ChevronsRight
} from 'lucide-react'
import type {OrderResponse} from '../../../types/order'
import type {Product} from '../../../types/product'

interface OrderHistoryListProps {
    orders: OrderResponse[]
    products: Product[]
    loading: boolean
    onViewOrder: (order: OrderResponse) => void
    onPayOrder: (order: OrderResponse) => void
}

export function OrderHistoryList({
    orders,
    products,
    loading,
    onViewOrder,
    onPayOrder,
}: OrderHistoryListProps) {
    const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING' | 'CANCELED'>('ALL')
    const [orderSearchTerm, setOrderSearchTerm] = useState('')
    const [isSalesListHidden, setIsSalesListHidden] = useState(true)
    const [orderCurrentPage, setOrderCurrentPage] = useState(1)
    const [ordersPerPage, setOrdersPerPage] = useState<number>(10)

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            if (orderStatusFilter !== 'ALL' && order.status !== orderStatusFilter) {
                return false
            }
            if (orderSearchTerm.trim()) {
                const term = orderSearchTerm.trim().toLowerCase()
                const idMatch = String(order.id).includes(term) || `#${order.id}`.includes(term)
                const customerMatch = (order.customerName || 'Consumidor Balcão').toLowerCase().includes(term)
                const itemsMatch = order.items?.some((i) =>
                    i.productName.toLowerCase().includes(term)
                )
                if (!idMatch && !customerMatch && !itemsMatch) {
                    return false
                }
            }
            return true
        })
    }, [orders, orderStatusFilter, orderSearchTerm])

    useEffect(() => {
        setOrderCurrentPage(1)
    }, [orderStatusFilter, orderSearchTerm])

    const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ordersPerPage))
    const paginatedOrders = useMemo(() => {
        const start = (orderCurrentPage - 1) * ordersPerPage
        return filteredOrders.slice(start, start + ordersPerPage)
    }, [filteredOrders, orderCurrentPage, ordersPerPage])

    const paidOrdersCount = useMemo(() => orders.filter((o) => o.status === 'PAID').length, [orders])
    const pendingOrdersCount = useMemo(() => orders.filter((o) => o.status === 'PENDING').length, [orders])
    const canceledOrdersCount = useMemo(() => orders.filter((o) => o.status === 'CANCELED').length, [orders])

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-sky-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                        Vendas da Loja
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-500">
                        ({orders.length})
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => setIsSalesListHidden(!isSalesListHidden)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer shadow-2xs"
                >
                    {isSalesListHidden ? (
                        <>
                            <Eye className="h-3.5 w-3.5 text-slate-500" />
                            <span>Exibir Lista</span>
                        </>
                    ) : (
                        <>
                            <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                            <span>Ocultar Lista</span>
                        </>
                    )}
                </button>
            </div>

            {/* Search Input for Orders */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                    type="text"
                    value={orderSearchTerm}
                    onChange={(e) => setOrderSearchTerm(e.target.value)}
                    placeholder="Buscar por #ID, cliente ou produto..."
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:outline-hidden"
                />
            </div>

            {isSalesListHidden && !orderSearchTerm.trim() ? (
                <div className="py-8 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center space-y-2.5">
                    <Receipt className="h-8 w-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">A lista de vendas está recolhida por padrão</p>
                    <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                        Use a busca acima por #ID ou cliente, ou clique abaixo para visualizar os registros de venda.
                    </p>
                    <button
                        type="button"
                        onClick={() => setIsSalesListHidden(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-bold transition-all cursor-pointer border border-sky-200"
                    >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Exibir Histórico de Vendas ({orders.length})</span>
                    </button>
                </div>
            ) : (
                <>
                    {/* Status Filter Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setOrderStatusFilter('ALL')}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                orderStatusFilter === 'ALL'
                                    ? 'bg-sky-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Todos ({orders.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setOrderStatusFilter('PAID')}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                orderStatusFilter === 'PAID'
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                        >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Pagos ({paidOrdersCount})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setOrderStatusFilter('PENDING')}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                orderStatusFilter === 'PENDING'
                                    ? 'bg-amber-600 text-white shadow-xs'
                                    : pendingOrdersCount > 0
                                    ? 'bg-amber-100 text-amber-900 hover:bg-amber-200 font-black'
                                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Clock className="h-3 w-3" />
                            <span>Pendentes ({pendingOrdersCount})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setOrderStatusFilter('CANCELED')}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                orderStatusFilter === 'CANCELED'
                                    ? 'bg-rose-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <XCircle className="h-3 w-3" />
                            <span>Cancelados ({canceledOrdersCount})</span>
                        </button>
                    </div>

                    {loading ? (
                        <div className="py-12 text-center text-xs text-slate-400">
                            Carregando vendas...
                        </div>
                    ) : paginatedOrders.length === 0 ? (
                        <div className="py-12 text-center text-xs text-slate-400 space-y-1">
                            <p className="font-semibold text-slate-600">Nenhuma venda encontrada.</p>
                            <p className="text-[11px]">Tente alterar o filtro de status ou o termo de busca.</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto space-y-2 pr-1">
                                {paginatedOrders.map((order) => {
                                    const formattedDate = new Date(order.createdAt).toLocaleDateString(
                                        'pt-BR',
                                        {
                                            day: '2-digit',
                                            month: '2-digit',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        }
                                    )

                                    const hasStockIssue =
                                        order.status === 'PENDING' &&
                                        order.items?.some((item) => {
                                            const prod = products.find((p) => p.id === item.productId)
                                            return prod && (Number(prod.quantity || 0) < item.quantity || !prod.active)
                                        })

                                    return (
                                        <div
                                            key={order.id}
                                            onClick={() => onViewOrder(order)}
                                            className="p-3 rounded-xl border border-slate-100 hover:border-sky-300 hover:bg-sky-50/40 transition-all cursor-pointer space-y-2 group shadow-2xs"
                                        >
                                            {/* Line 1: Header */}
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-black text-xs text-sky-800 bg-sky-100/70 px-2 py-0.5 rounded-md">
                                                        #{order.id}
                                                    </span>
                                                    <span className="text-slate-900 text-xs font-bold truncate max-w-[170px]">
                                                        {order.customerName || 'Consumidor Balcão'}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    {hasStockIssue && (
                                                        <span
                                                            className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-0.5"
                                                            title="Um ou mais itens deste pedido possuem estoque insuficiente no momento"
                                                        >
                                                            <AlertTriangle className="h-2.5 w-2.5 text-rose-600" />
                                                            <span>Estoque Baixo</span>
                                                        </span>
                                                    )}
                                                    <span
                                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                                            order.status === 'PAID'
                                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                                : order.status === 'PENDING'
                                                                ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                                                        }`}
                                                    >
                                                        {order.status === 'PAID' && (
                                                            <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
                                                        )}
                                                        {order.status === 'PENDING' && (
                                                            <Clock className="h-2.5 w-2.5 text-amber-600" />
                                                        )}
                                                        {order.status === 'CANCELED' && (
                                                            <XCircle className="h-2.5 w-2.5 text-slate-500" />
                                                        )}
                                                        <span>
                                                            {order.status === 'PAID'
                                                                ? 'PAGO'
                                                                : order.status === 'PENDING'
                                                                ? 'PENDENTE'
                                                                : 'CANCELADO'}
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Line 2: Items preview tags */}
                                            <div className="flex flex-wrap gap-1">
                                                {order.items?.slice(0, 3).map((item, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="text-[10px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md truncate max-w-[160px]"
                                                    >
                                                        {item.quantity}x {item.productName}
                                                    </span>
                                                ))}
                                                {order.items && order.items.length > 3 && (
                                                    <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md">
                                                        +{order.items.length - 3} itens
                                                    </span>
                                                )}
                                            </div>

                                            {/* Line 3: Footer with date, total and actions */}
                                            <div className="flex items-center justify-between pt-1 border-t border-slate-100/80 text-xs">
                                                <span className="text-[11px] text-slate-400">
                                                    {formattedDate}
                                                </span>

                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-black text-slate-900 text-sm">
                                                        R$ {Number(order.totalPrice || 0).toFixed(2)}
                                                    </span>

                                                    {order.status === 'PENDING' && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                onPayOrder(order)
                                                            }}
                                                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] transition-all cursor-pointer shadow-xs"
                                                        >
                                                            Pagar
                                                        </button>
                                                    )}

                                                    <span className="text-sky-600 text-[11px] font-bold group-hover:underline flex items-center gap-0.5">
                                                        Ver itens <ChevronRight className="h-3 w-3" />
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            {/* Pagination Controls */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] text-slate-500 font-medium">Exibir:</span>
                                    <select
                                        value={ordersPerPage}
                                        onChange={(e) => {
                                            setOrdersPerPage(Number(e.target.value))
                                            setOrderCurrentPage(1)
                                        }}
                                        className="px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700 focus:outline-hidden"
                                    >
                                        <option value={10}>10</option>
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                    </select>
                                    <span className="text-[11px] text-slate-400">
                                        ({filteredOrders.length})
                                    </span>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setOrderCurrentPage(1)}
                                        disabled={orderCurrentPage === 1}
                                        className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                        title="Primeira página"
                                    >
                                        <ChevronsLeft className="h-3 w-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setOrderCurrentPage((prev) => Math.max(prev - 1, 1))}
                                        disabled={orderCurrentPage === 1}
                                        className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                        title="Página anterior"
                                    >
                                        <ChevronLeft className="h-3 w-3" />
                                    </button>
                                    <span className="px-1.5 text-[11px] font-bold text-slate-700">
                                        {orderCurrentPage} / {totalOrderPages}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setOrderCurrentPage((prev) => Math.min(prev + 1, totalOrderPages))}
                                        disabled={orderCurrentPage >= totalOrderPages}
                                        className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                        title="Próxima página"
                                    >
                                        <ChevronRight className="h-3 w-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setOrderCurrentPage(totalOrderPages)}
                                        disabled={orderCurrentPage >= totalOrderPages}
                                        className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                        title="Última página"
                                    >
                                        <ChevronsRight className="h-3 w-3" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
export default OrderHistoryList
