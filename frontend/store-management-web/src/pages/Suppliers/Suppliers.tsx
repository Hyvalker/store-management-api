import {useCallback, useEffect, useMemo, useState} from 'react'
import {
    Building2,
    Plus,
    Search,
    RefreshCw,
    Edit2,
    Trash2,
    RotateCcw,
    Phone,
    Mail,
    FileText
} from 'lucide-react'
import {
    getSuppliers,
    deactivateSupplier,
    reactivateSupplier
} from '../../services/supplierService'
import type {Supplier} from '../../types/supplier'
import {matchesSearch} from '../../utils/searchUtils'
import {useToast} from '../../contexts/ToastContext'
import SupplierFormModal from './SupplierFormModal'

function Suppliers() {
    const {toast} = useToast()

    const [suppliers, setSuppliers] = useState<Supplier[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'INACTIVE' | 'ALL'>('ACTIVE')

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)

    const loadSuppliers = useCallback(async () => {
        setLoading(true)
        try {
            const data = await getSuppliers(true)
            setSuppliers(data)
        } catch {
            toast.error('Não foi possível carregar os fornecedores.', 'Erro')
        } finally {
            setLoading(false)
        }
    }, [toast])

    useEffect(() => {
        loadSuppliers()
    }, [loadSuppliers])

    const filteredSuppliers = useMemo(() => {
        return suppliers.filter((s) => {
            if (statusFilter === 'ACTIVE' && !s.active) return false
            if (statusFilter === 'INACTIVE' && s.active) return false

            if (!searchTerm.trim()) return true
            return (
                matchesSearch(s.name, searchTerm, s.document) ||
                matchesSearch(s.email || '', searchTerm) ||
                matchesSearch(s.phone || '', searchTerm) ||
                matchesSearch(s.notes || '', searchTerm)
            )
        })
    }, [suppliers, statusFilter, searchTerm])

    const activeCount = useMemo(() => suppliers.filter((s) => s.active).length, [suppliers])
    const inactiveCount = useMemo(() => suppliers.filter((s) => !s.active).length, [suppliers])

    async function handleDeactivate(supplier: Supplier) {
        if (!window.confirm(`Deseja desativar o fornecedor "${supplier.name}"?`)) return
        try {
            await deactivateSupplier(supplier.id)
            toast.info(`Fornecedor "${supplier.name}" desativado.`, 'Fornecedor Desativado')
            loadSuppliers()
        } catch {
            toast.error('Não foi possível desativar o fornecedor.', 'Erro')
        }
    }

    async function handleReactivate(supplier: Supplier) {
        try {
            await reactivateSupplier(supplier.id)
            toast.success(`Fornecedor "${supplier.name}" reativado com sucesso!`, 'Fornecedor Reativado')
            loadSuppliers()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string}}})?.response?.data
            toast.error(data?.message || 'Não foi possível reativar o fornecedor.', 'Erro')
        }
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Gestão de Fornecedores
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Cadastre e gerencie distribuidores, importadores e parceiros para vincular às remessas de entrada.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setEditingSupplier(null)
                        setIsModalOpen(true)
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer self-start sm:self-auto"
                >
                    <Plus className="h-4 w-4" />
                    <span>Novo Fornecedor</span>
                </button>
            </div>

            {/* Main Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-sky-600" />
                        <h2 className="text-base font-bold text-slate-900">
                            Fornecedores Cadastrados
                        </h2>
                        <span className="text-xs bg-slate-100 text-slate-600 font-semibold px-2.5 py-0.5 rounded-full">
                            {filteredSuppliers.length} de {suppliers.length}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Status Filter */}
                        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                            <button
                                type="button"
                                onClick={() => setStatusFilter('ACTIVE')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    statusFilter === 'ACTIVE'
                                        ? 'bg-white text-sky-700 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Ativos ({activeCount})
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatusFilter('INACTIVE')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    statusFilter === 'INACTIVE'
                                        ? 'bg-white text-rose-700 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Inativos ({inactiveCount})
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatusFilter('ALL')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    statusFilter === 'ALL'
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Todos ({suppliers.length})
                            </button>
                        </div>

                        {/* Search */}
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar por nome, CNPJ, telefone..."
                                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:outline-hidden transition-all"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={loadSuppliers}
                            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                            title="Atualizar lista"
                        >
                            <RefreshCw className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                        Carregando fornecedores...
                    </div>
                ) : filteredSuppliers.length === 0 ? (
                    <div className="py-12 text-center space-y-3">
                        <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                            <Building2 className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-700">Nenhum fornecedor encontrado</p>
                            <p className="text-xs text-slate-500 mt-1">
                                Cadastre seu primeiro fornecedor para começar a registrar remessas de entrada.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-600">
                            <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-y border-slate-200/80">
                                <tr>
                                    <th className="py-3 px-4 font-semibold">Fornecedor</th>
                                    <th className="py-3 px-4 font-semibold">CNPJ / CPF</th>
                                    <th className="py-3 px-4 font-semibold">Contato</th>
                                    <th className="py-3 px-4 font-semibold">Observações</th>
                                    <th className="py-3 px-4 font-semibold text-center">Status</th>
                                    <th className="py-3 px-4 font-semibold text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredSuppliers.map((s) => (
                                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                                        <td className="py-3 px-4 font-bold text-slate-900">
                                            {s.name}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-slate-600">
                                            {s.document || '—'}
                                        </td>
                                        <td className="py-3 px-4">
                                            <div className="space-y-0.5">
                                                {s.phone && (
                                                    <div className="flex items-center gap-1.5 text-slate-700">
                                                        <Phone className="h-3 w-3 text-slate-400" />
                                                        <span>{s.phone}</span>
                                                    </div>
                                                )}
                                                {s.email && (
                                                    <div className="flex items-center gap-1.5 text-slate-500">
                                                        <Mail className="h-3 w-3 text-slate-400" />
                                                        <span>{s.email}</span>
                                                    </div>
                                                )}
                                                {!s.phone && !s.email && <span className="text-slate-400">—</span>}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 max-w-xs">
                                            {s.notes ? (
                                                <div className="flex items-start gap-1.5 text-slate-600">
                                                    <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                                                    <span className="line-clamp-2">{s.notes}</span>
                                                </div>
                                            ) : (
                                                <span className="text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span
                                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                                    s.active
                                                        ? 'bg-emerald-50 text-emerald-700'
                                                        : 'bg-rose-50 text-rose-700'
                                                }`}
                                            >
                                                {s.active ? 'Ativo' : 'Inativo'}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingSupplier(s)
                                                        setIsModalOpen(true)
                                                    }}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Editar fornecedor"
                                                >
                                                    <Edit2 className="h-3.5 w-3.5" />
                                                    <span className="font-semibold">Editar</span>
                                                </button>

                                                {s.active ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeactivate(s)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                        title="Desativar fornecedor"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                        <span className="font-semibold">Desativar</span>
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleReactivate(s)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                                        title="Reativar fornecedor"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                        <span className="font-semibold">Reativar</span>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <SupplierFormModal
                isOpen={isModalOpen}
                supplier={editingSupplier}
                onClose={() => {
                    setIsModalOpen(false)
                    setEditingSupplier(null)
                }}
                onSaved={() => loadSuppliers()}
            />
        </div>
    )
}

export default Suppliers
