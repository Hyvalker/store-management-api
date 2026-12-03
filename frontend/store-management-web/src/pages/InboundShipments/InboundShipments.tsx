import {useCallback, useEffect, useMemo, useState} from 'react'
import {Link} from 'react-router-dom'
import {
    Truck,
    PlusCircle,
    History,
    Search,
    RefreshCw,
    Eye,
    Edit2,
    CheckCircle2,
    Clock,
    Trash2,
    Building2,
    ClipboardList
} from 'lucide-react'
import {
    getInboundShipments,
    completeInboundShipment,
    deleteInboundShipment
} from '../../services/inboundShipmentService'
import {getSuppliers} from '../../services/supplierService'
import {getProducts} from '../../services/productService'
import type {InboundShipment, InboundShipmentStatus} from '../../types/inboundShipment'
import type {Supplier} from '../../types/supplier'
import type {Product} from '../../types/product'
import {matchesSearch} from '../../utils/searchUtils'
import {useToast} from '../../contexts/ToastContext'
import NewShipmentForm from './NewShipmentForm'
import ShipmentDetailModal from './ShipmentDetailModal'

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

function InboundShipments() {
    const {toast} = useToast()

    const [activeTab, setActiveTab] = useState<'new' | 'history'>('new')
    const [shipments, setShipments] = useState<InboundShipment[]>([])
    const [suppliers, setSuppliers] = useState<Supplier[]>([])
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)

    const [editingShipment, setEditingShipment] = useState<InboundShipment | null>(null)
    const [viewingShipment, setViewingShipment] = useState<InboundShipment | null>(null)
    const [completingId, setCompletingId] = useState<number | null>(null)

    // Filtros do Histórico
    const [statusFilter, setStatusFilter] = useState<'ALL' | InboundShipmentStatus>('ALL')
    const [searchTerm, setSearchTerm] = useState('')

    const loadAllData = useCallback(async () => {
        setLoading(true)
        try {
            const [shipmentsData, suppliersData, productsData] = await Promise.all([
                getInboundShipments(),
                getSuppliers(false),
                getProducts()
            ])
            setShipments(shipmentsData)
            setSuppliers(suppliersData)
            setProducts(productsData)
        } catch {
            toast.error('Não foi possível carregar os dados de remessas.', 'Erro')
        } finally {
            setLoading(false)
        }
    }, [toast])

    useEffect(() => {
        loadAllData()
    }, [loadAllData])

    const pendingCount = useMemo(
        () => shipments.filter((s) => s.status === 'PENDING').length,
        [shipments]
    )
    const completedCount = useMemo(
        () => shipments.filter((s) => s.status === 'COMPLETED').length,
        [shipments]
    )

    const filteredShipments = useMemo(() => {
        return shipments.filter((s) => {
            if (statusFilter !== 'ALL' && s.status !== statusFilter) return false
            if (!searchTerm.trim()) return true
            return (
                matchesSearch(s.supplierName, searchTerm, s.supplierDocument) ||
                matchesSearch(s.notes || '', searchTerm) ||
                matchesSearch(`#${s.id}`, searchTerm)
            )
        })
    }, [shipments, statusFilter, searchTerm])

    async function handleCompleteShipment(shipment: InboundShipment) {
        const totalUnits = shipment.items.reduce((sum, i) => sum + i.quantity, 0)
        const confirmed = window.confirm(
            `Confirma a conclusão da Remessa #${shipment.id} (${shipment.supplierName})?\n\n` +
                `• ${shipment.items.length} produto(s) / ${totalUnits} unidade(s)\n` +
                `• Total da remessa: ${formatCurrency(shipment.totalAmount)}\n\n` +
                `O estoque será incrementado, o Custo Médio Ponderado (CMP) recalculado e os novos preços de venda sugeridos serão aplicados.`
        )
        if (!confirmed) return

        setCompletingId(shipment.id)
        try {
            await completeInboundShipment(shipment.id)
            toast.success(
                `Remessa #${shipment.id} concluída! Estoque e CMP atualizados.`,
                'Remessa Efetivada'
            )
            setViewingShipment(null)
            await loadAllData()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            toast.error(data?.message || data?.error || 'Não foi possível concluir a remessa.', 'Erro')
        } finally {
            setCompletingId(null)
        }
    }

    async function handleDeleteShipment(shipment: InboundShipment) {
        if (!window.confirm(`Deseja excluir a remessa pendente #${shipment.id} (${shipment.supplierName})?`)) {
            return
        }
        try {
            await deleteInboundShipment(shipment.id)
            toast.info(`Remessa #${shipment.id} excluída.`, 'Remessa Excluída')
            if (editingShipment?.id === shipment.id) {
                setEditingShipment(null)
            }
            await loadAllData()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            toast.error(data?.message || data?.error || 'Não foi possível excluir a remessa.', 'Erro')
        }
    }

    function handleEditFromList(shipment: InboundShipment) {
        setViewingShipment(null)
        setEditingShipment(shipment)
        setActiveTab('new')
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Remessas de Entrada (Compras em Lote)
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Entrada de mercadorias com rateio proporcional de frete/extras, Custo Médio Ponderado (CMP) e ajuste rápido de preços.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        to="/pre-orders"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors"
                    >
                        <ClipboardList className="h-4 w-4 text-amber-600" />
                        <span>Pedidos (Pré-Remessas)</span>
                    </Link>

                    <Link
                        to="/suppliers"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                        <Building2 className="h-4 w-4 text-sky-600" />
                        <span>Gerenciar Fornecedores</span>
                    </Link>

                    {/* Tab Switcher */}
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                            type="button"
                            onClick={() => setActiveTab('new')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'new'
                                    ? 'bg-white text-sky-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <PlusCircle className="h-4 w-4" />
                            <span>{editingShipment ? `Editando #${editingShipment.id}` : 'Nova Remessa'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEditingShipment(null)
                                setActiveTab('history')
                            }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'history'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <History className="h-4 w-4" />
                            <span>Histórico ({shipments.length})</span>
                            {pendingCount > 0 && (
                                <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full font-bold">
                                    {pendingCount} pend.
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Active Tab Content */}
            {activeTab === 'new' ? (
                <NewShipmentForm
                    suppliers={suppliers}
                    products={products}
                    editingShipment={editingShipment}
                    onSupplierCreated={(created) =>
                        setSuppliers((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
                    }
                    onProductCreated={(created) => setProducts((prev) => [created, ...prev])}
                    onCancelEdit={() => {
                        setEditingShipment(null)
                        setActiveTab('history')
                    }}
                    onSuccess={async () => {
                        setEditingShipment(null)
                        await loadAllData()
                        setActiveTab('history')
                    }}
                />
            ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                            <Truck className="h-5 w-5 text-sky-600" />
                            <h2 className="text-base font-bold text-slate-900">
                                Histórico de Remessas
                            </h2>
                            <span className="text-xs bg-slate-100 text-slate-600 font-semibold px-2.5 py-0.5 rounded-full">
                                {filteredShipments.length} de {shipments.length}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('ALL')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === 'ALL'
                                            ? 'bg-white text-slate-900 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Todas ({shipments.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('PENDING')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === 'PENDING'
                                            ? 'bg-white text-amber-700 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Pendentes ({pendingCount})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('COMPLETED')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === 'COMPLETED'
                                            ? 'bg-white text-emerald-700 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Concluídas ({completedCount})
                                </button>
                            </div>

                            <div className="relative w-full sm:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Buscar fornecedor, #ID ou obs..."
                                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={loadAllData}
                                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                                title="Atualizar lista"
                            >
                                <RefreshCw className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="py-12 text-center text-xs text-slate-400">
                            Carregando remessas...
                        </div>
                    ) : filteredShipments.length === 0 ? (
                        <div className="py-12 text-center space-y-3">
                            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                                <Truck className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-slate-700">Nenhuma remessa encontrada</p>
                                <p className="text-xs text-slate-500 mt-1">
                                    Clique em "Nova Remessa" para lançar sua primeira entrada em lote com rateio.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs text-slate-600">
                                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-y border-slate-200/80">
                                    <tr>
                                        <th className="py-3 px-4 font-semibold">#ID / Data</th>
                                        <th className="py-3 px-4 font-semibold">Fornecedor</th>
                                        <th className="py-3 px-3 font-semibold text-center">Itens / Un.</th>
                                        <th className="py-3 px-3 font-semibold text-right">Produtos</th>
                                        <th className="py-3 px-3 font-semibold text-right">Frete + Extras</th>
                                        <th className="py-3 px-3 font-semibold text-right">Total Remessa</th>
                                        <th className="py-3 px-3 font-semibold text-center">Status</th>
                                        <th className="py-3 px-4 font-semibold text-center">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredShipments.map((s) => {
                                        const totalUnits = s.items.reduce((sum, i) => sum + i.quantity, 0)
                                        const extraTotal = Number(s.freightCost || 0) + Number(s.otherCosts || 0)
                                        const isPending = s.status === 'PENDING'

                                        return (
                                            <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                                                <td className="py-3 px-4">
                                                    <p className="font-bold text-slate-900">Remessa #{s.id}</p>
                                                    <p className="text-[11px] text-slate-500">{formatDate(s.shipmentDate)}</p>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <p className="font-bold text-slate-900">{s.supplierName}</p>
                                                    {s.notes && (
                                                        <p className="text-[11px] text-slate-500 line-clamp-1 max-w-xs">
                                                            {s.notes}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-center">
                                                    <span className="font-semibold text-slate-800">
                                                        {s.items.length} {s.items.length === 1 ? 'item' : 'itens'}
                                                    </span>
                                                    <span className="block text-[10px] text-slate-400">
                                                        {totalUnits} un.
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono text-slate-700">
                                                    {formatCurrency(s.productsTotal)}
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono text-amber-700">
                                                    {formatCurrency(extraTotal)}
                                                </td>
                                                <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                                                    {formatCurrency(s.totalAmount)}
                                                </td>
                                                <td className="py-3 px-3 text-center">
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                                            isPending
                                                                ? 'bg-amber-100 text-amber-800'
                                                                : 'bg-emerald-100 text-emerald-800'
                                                        }`}
                                                    >
                                                        {isPending ? (
                                                            <Clock className="h-3 w-3" />
                                                        ) : (
                                                            <CheckCircle2 className="h-3 w-3" />
                                                        )}
                                                        {isPending ? 'Pendente' : 'Concluída'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <div className="inline-flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewingShipment(s)}
                                                            className="inline-flex items-center gap-1 px-2 py-1 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                                                            title="Ver detalhes da remessa"
                                                        >
                                                            <Eye className="h-3.5 w-3.5" />
                                                            <span className="font-semibold">Detalhes</span>
                                                        </button>

                                                        {isPending && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleEditFromList(s)}
                                                                    className="inline-flex items-center gap-1 px-2 py-1 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                                                    title="Editar remessa pendente"
                                                                >
                                                                    <Edit2 className="h-3.5 w-3.5" />
                                                                    <span className="font-semibold">Editar</span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    disabled={completingId === s.id}
                                                                    onClick={() => handleCompleteShipment(s)}
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                                                    title="Concluir e efetivar entrada no estoque"
                                                                >
                                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                                    <span className="font-bold">
                                                                        {completingId === s.id ? '...' : 'Concluir'}
                                                                    </span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteShipment(s)}
                                                                    className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                                    title="Excluir remessa pendente"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Modal de Detalhes */}
            <ShipmentDetailModal
                shipment={viewingShipment}
                isOpen={!!viewingShipment}
                completing={viewingShipment != null && completingId === viewingShipment.id}
                onClose={() => setViewingShipment(null)}
                onEdit={handleEditFromList}
                onComplete={handleCompleteShipment}
            />
        </div>
    )
}

export default InboundShipments
