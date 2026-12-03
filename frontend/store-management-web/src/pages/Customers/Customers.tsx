import {useEffect, useState, useCallback, useMemo} from 'react'
import type {SubmitEvent} from 'react'
import {Link} from 'react-router-dom'
import {
    Users,
    UserPlus,
    Search,
    Mail,
    Phone,
    MapPin,
    Edit2,
    Trash2,
    CheckCircle2,
    AlertCircle,
    X,
    RefreshCw,
    Fish,
    RotateCcw,
    Eye,
    EyeOff,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from 'lucide-react'
import {
    getUsers,
    createUser,
    updateUser,
    deleteUser,
    reactivateUser
} from '../../services/userService'
import type {User, CreateUserRequest} from '../../types/user'
import {matchesSearch} from '../../utils/searchUtils'
import {useToast} from '../../contexts/ToastContext'
import {useAuth} from '../../contexts/AuthContext'
import {
    maskBrazilianPhone,
    normalizePhone,
    validateBrazilianPhone,
    formatBrazilianPhone,
    handlePhoneKeyDown
} from '../../utils/phoneUtils'

function Customers() {
    const {toast} = useToast()
    const {isAdmin} = useAuth()
    const [customers, setCustomers] = useState<User[]>([])
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'INACTIVE' | 'ALL'>('ACTIVE')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Ocultar / recolher lista por padrão
    const [isListHidden, setIsListHidden] = useState(true)

    // Paginação
    const [currentPage, setCurrentPage] = useState(1)
    const [itemsPerPage, setItemsPerPage] = useState<number>(10)

    // Modal state for Create / Edit
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingCustomer, setEditingCustomer] = useState<User | null>(null)

    // Form inputs
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [phoneNumber, setPhoneNumber] = useState('')
    const [address, setAddress] = useState('')

    const [formLoading, setFormLoading] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)

    const loadCustomers = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
            const data = await getUsers(isAdmin)
            setCustomers(data)
        } catch {
            setError('Não foi possível carregar a lista de clientes.')
        } finally {
            setLoading(false)
        }
    }, [isAdmin])

    useEffect(() => {
        loadCustomers()
    }, [loadCustomers])

    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, statusFilter, itemsPerPage])

    // Filter customers by search term and active status
    const filteredCustomers = useMemo(() => {
        return customers.filter((c) => {
            if (statusFilter === 'ACTIVE' && c.active === false) return false
            if (statusFilter === 'INACTIVE' && c.active !== false) return false

            if (!searchTerm.trim()) return true
            return (
                matchesSearch(c.name, searchTerm) ||
                matchesSearch(c.email, searchTerm) ||
                matchesSearch(c.phoneNumber || '', searchTerm) ||
                matchesSearch(c.address || '', searchTerm)
            )
        })
    }, [customers, statusFilter, searchTerm])

    const totalItems = filteredCustomers.length
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
    const validCurrentPage = Math.min(Math.max(currentPage, 1), totalPages)
    const startIndex = totalItems === 0 ? 0 : (validCurrentPage - 1) * itemsPerPage
    const endIndex = Math.min(startIndex + itemsPerPage, totalItems)
    const paginatedCustomers = useMemo(() => {
        return filteredCustomers.slice(startIndex, endIndex)
    }, [filteredCustomers, startIndex, endIndex])

    const activeCount = customers.filter((c) => c.active !== false).length
    const inactiveCount = customers.filter((c) => c.active === false).length

    // Open Modal for New Customer
    function handleOpenNewModal() {
        setEditingCustomer(null)
        setName('')
        setEmail('')
        setPhoneNumber('')
        setAddress('')
        setFormError(null)
        setIsModalOpen(true)
    }

    // Open Modal for Editing Customer
    function handleOpenEditModal(customer: User) {
        setEditingCustomer(customer)
        setName(customer.name)
        setEmail(customer.email)
        setPhoneNumber(maskBrazilianPhone(customer.phoneNumber || ''))
        setAddress(customer.address || '')
        setFormError(null)
        setIsModalOpen(true)
    }

    // Handle Delete / Deactivate Customer
    async function handleDelete(customer: User) {
        const confirmed = window.confirm(
            `Deseja realmente desativar o cliente "${customer.name}"?`
        )
        if (!confirmed) return

        try {
            await deleteUser(customer.id)
            const msg = `Cliente "${customer.name}" desativado com sucesso.`
            setSuccessMessage(msg)
            toast.info(msg, 'Cliente Desativado')
            loadCustomers()
        } catch {
            toast.error('Não foi possível desativar o cliente.', 'Erro ao Desativar')
        }
    }

    // Handle Reactivate Customer
    async function handleReactivate(customer: User) {
        const confirmed = window.confirm(
            `Deseja realmente reativar o cliente "${customer.name}"?`
        )
        if (!confirmed) return

        try {
            await reactivateUser(customer.id)
            const msg = `Cliente "${customer.name}" reativado com sucesso!`
            setSuccessMessage(msg)
            toast.success(msg, 'Cliente Reativado')
            loadCustomers()
        } catch {
            toast.error('Não foi possível reativar o cliente.', 'Erro ao Reativar')
        }
    }

    // Handle Form Submit (Create or Update)
    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!name.trim() || !email.trim()) {
            setFormError('Nome e E-mail são obrigatórios.')
            return
        }

        const cleanPhone = normalizePhone(phoneNumber)
        if (cleanPhone) {
            const validation = validateBrazilianPhone(cleanPhone)
            if (!validation.valid) {
                const err = validation.error || 'Número de telefone inválido.'
                setFormError(err)
                toast.error(err, 'Telefone Inválido')
                return
            }
        }

        setFormLoading(true)
        setFormError(null)

        const payload: CreateUserRequest = {
            name: name.trim(),
            email: email.trim(),
            phoneNumber: cleanPhone || null,
            address: address.trim() || null,
        }

        try {
            if (editingCustomer) {
                await updateUser(editingCustomer.id, payload)
                const msg = `Cliente "${payload.name}" atualizado com sucesso!`
                setSuccessMessage(msg)
                toast.success(msg, 'Cliente Atualizado')
            } else {
                await createUser(payload)
                const msg = `Cliente "${payload.name}" cadastrado com sucesso!`
                setSuccessMessage(msg)
                toast.success(msg, 'Novo Cliente')
            }

            setIsModalOpen(false)
            loadCustomers()
        } catch (err: unknown) {
            const apiError = (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
            const errText = apiError?.message || apiError?.error || 'Erro ao salvar cliente. Verifique os dados informados.'
            setFormError(errText)
            toast.error(errText, 'Erro no Formulário')
        } finally {
            setFormLoading(false)
        }
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Clientes & Aquaristas
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Gerencie a base de clientes, contatos e histórico de atendimento da Bamba Aqua.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={loadCustomers}
                        className="p-2.5 text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-xl transition-all shadow-xs"
                        title="Atualizar lista"
                    >
                        <RefreshCw className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleOpenNewModal}
                        className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                        <UserPlus className="h-4 w-4" />
                        <span>Novo Cliente</span>
                    </button>
                </div>
            </div>

            {/* Success notification */}
            {successMessage && (
                <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium animate-in fade-in">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{successMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSuccessMessage(null)}
                        className="text-emerald-700 hover:text-emerald-900 text-sm font-bold"
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Search and Filters Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Buscar por nome, e-mail, telefone ou endereço..."
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-100 transition-all placeholder:text-slate-400"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {isAdmin && (
                        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                            <button
                                type="button"
                                onClick={() => setStatusFilter('ACTIVE')}
                                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                                    statusFilter === 'ACTIVE'
                                        ? 'bg-white text-sky-700 shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Ativos ({activeCount})
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatusFilter('INACTIVE')}
                                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                                    statusFilter === 'INACTIVE'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Inativos ({inactiveCount})
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatusFilter('ALL')}
                                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                                    statusFilter === 'ALL'
                                        ? 'bg-white text-slate-900 shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Todos ({customers.length})
                            </button>
                        </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{filteredCustomers.length}</span>
                        <span>de {customers.length} clientes</span>
                    </div>

                    {/* Toggle Ocultar/Mostrar Lista */}
                    <button
                        type="button"
                        onClick={() => setIsListHidden(!isListHidden)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
                            isListHidden
                                ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                        title={isListHidden ? 'Exibir tabela completa de clientes' : 'Ocultar tabela de clientes'}
                    >
                        {isListHidden ? (
                            <>
                                <Eye className="h-3.5 w-3.5 text-sky-600" />
                                <span>Mostrar Lista</span>
                            </>
                        ) : (
                            <>
                                <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                                <span>Ocultar Lista</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Customers Table / Grid */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                {error && (
                    <div className="p-4 bg-rose-50 text-rose-700 text-xs text-center border-b border-rose-100">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                        Carregando lista de clientes...
                    </div>
                ) : isListHidden && !searchTerm.trim() ? (
                    <div className="py-12 px-4 text-center max-w-md mx-auto space-y-3">
                        <div className="h-12 w-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
                            <Users className="h-6 w-6" />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900">Lista de Clientes Recolhida</h4>
                            <p className="text-xs text-slate-500 mt-1">
                                A lista completa está oculta para uma navegação mais limpa. Digite no campo de busca acima para pesquisar qualquer cliente ou clique abaixo para exibir todos.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsListHidden(false)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Exibir Lista ({customers.length} clientes)</span>
                        </button>
                    </div>
                ) : filteredCustomers.length === 0 ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                        {customers.length === 0
                            ? 'Nenhum cliente cadastrado ainda. Clique em "+ Novo Cliente" para começar.'
                            : `Nenhum cliente corresponde à busca "${searchTerm}".`}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-600">
                            <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                                <tr>
                                    <th className="py-3.5 px-5 font-semibold">Cliente</th>
                                    <th className="py-3.5 px-5 font-semibold">Contato</th>
                                    <th className="py-3.5 px-5 font-semibold">Endereço</th>
                                    <th className="py-3.5 px-4 font-semibold text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {paginatedCustomers.map((customer) => {
                                    // Initials for avatar
                                    const initials = customer.name
                                        .split(' ')
                                        .filter(Boolean)
                                        .slice(0, 2)
                                        .map((n) => n[0])
                                        .join('')
                                        .toUpperCase()

                                    return (
                                        <tr key={customer.id} className="hover:bg-slate-50/70 transition-colors">
                                            {/* Name & Avatar */}
                                            <td className="py-3.5 px-5">
                                                <Link
                                                    to={`/customers/${customer.id}`}
                                                    className="flex items-center gap-3 group"
                                                >
                                                    <div className="h-9 w-9 rounded-xl bg-sky-100 group-hover:bg-sky-200 text-sky-800 flex items-center justify-center font-bold text-xs shrink-0 transition-colors">
                                                        {initials || 'C'}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <p className={`font-bold text-sm transition-colors ${
                                                                customer.active === false
                                                                    ? 'text-slate-500 line-through'
                                                                    : 'text-slate-900 group-hover:text-sky-700'
                                                            }`}>
                                                                {customer.name}
                                                            </p>
                                                            {customer.active === false && (
                                                                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                                                                    Inativo
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-400">
                                                            ID #{customer.id} • Clique para ver aquários
                                                        </p>
                                                    </div>
                                                </Link>
                                            </td>

                                            {/* Contact */}
                                            <td className="py-3.5 px-5 space-y-1">
                                                <div className="flex items-center gap-1.5 text-slate-700">
                                                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                    <span>{customer.email}</span>
                                                </div>
                                                {customer.phoneNumber && (
                                                    <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px]">
                                                        <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                                                        <span>{formatBrazilianPhone(customer.phoneNumber)}</span>
                                                    </div>
                                                )}
                                            </td>

                                            {/* Address */}
                                            <td className="py-3.5 px-5 max-w-xs">
                                                {customer.address ? (
                                                    <div className="flex items-start gap-1.5 text-slate-600 text-[11px]">
                                                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                                                        <span className="truncate">{customer.address}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400 text-[11px] italic">
                                                        Não informado
                                                    </span>
                                                )}
                                            </td>

                                            {/* Action Buttons */}
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Link
                                                        to={`/customers/${customer.id}`}
                                                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 rounded-xl transition-all shadow-2xs mr-1"
                                                        title="Abrir caderno de aquários e parâmetros deste cliente"
                                                    >
                                                        <Fish className="h-3.5 w-3.5 text-sky-600" />
                                                        <span>Aquários & Parâmetros</span>
                                                    </Link>

                                                    {customer.active !== false && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenEditModal(customer)}
                                                            className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                                                            title="Editar cliente"
                                                        >
                                                            <Edit2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    )}
                                                    {isAdmin && (
                                                        customer.active === false ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleReactivate(customer)}
                                                                className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                                                title="Reativar cliente"
                                                            >
                                                                <RotateCcw className="h-3.5 w-3.5" />
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(customer)}
                                                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                                title="Desativar cliente"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        )
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginação */}
                    <div className="p-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <div className="flex items-center gap-3">
                            <span>
                                Mostrando <strong>{startIndex + 1}</strong> a <strong>{endIndex}</strong> de <strong>{totalItems}</strong> clientes
                            </span>
                            <div className="flex items-center gap-1.5 pl-3 border-l border-slate-200">
                                <span className="text-[11px]">Por página:</span>
                                <select
                                    value={itemsPerPage}
                                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                                    className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 focus:outline-hidden"
                                >
                                    <option value={10}>10</option>
                                    <option value={20}>20</option>
                                    <option value={50}>50</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                title="Primeira página"
                                disabled={validCurrentPage <= 1}
                                onClick={() => setCurrentPage(1)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronsLeft className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                title="Página anterior"
                                disabled={validCurrentPage <= 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>

                            <span className="px-3 py-1 font-semibold text-slate-700">
                                Página {validCurrentPage} de {totalPages}
                            </span>

                            <button
                                type="button"
                                title="Próxima página"
                                disabled={validCurrentPage >= totalPages}
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                title="Última página"
                                disabled={validCurrentPage >= totalPages}
                                onClick={() => setCurrentPage(totalPages)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronsRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                    </>
                )}
            </div>

            {/* Modal: New / Edit Customer */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 border border-slate-200">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                                    <Users className="h-4 w-4" />
                                </div>
                                <h3 className="text-base font-bold text-slate-900">
                                    {editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {formError && (
                            <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{formError}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Nome Completo <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Ex: Carlos Silva"
                                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-100 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    E-mail <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="carlos.silva@email.com"
                                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-100 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Telefone / WhatsApp (Opcional)
                                </label>
                                <div className="relative">
                                    <input
                                        type="tel"
                                        value={phoneNumber}
                                        onKeyDown={handlePhoneKeyDown}
                                        onChange={(e) => setPhoneNumber(maskBrazilianPhone(e.target.value))}
                                        placeholder="(21) 99999-9999"
                                        maxLength={15}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-100 transition-all"
                                    />
                                    {phoneNumber && (
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono pointer-events-none">
                                            {normalizePhone(phoneNumber).length}/11
                                        </span>
                                    )}
                                </div>
                                <span className="text-[10px] text-slate-400 block mt-1">
                                    Digite os números com DDD. Máscara aplicada automaticamente: (DD) 9XXXX-XXXX
                                </span>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Endereço Completo (Opcional)
                                </label>
                                <input
                                    type="text"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="Rua das Acácias, 123 - Bairro, Cidade - RJ"
                                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-100 transition-all"
                                />
                            </div>

                            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={formLoading}
                                    className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
                                >
                                    {formLoading
                                        ? 'Salvando...'
                                        : editingCustomer
                                        ? 'Salvar Alterações'
                                        : 'Cadastrar Cliente'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Customers