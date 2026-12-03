import {useState, useEffect, useCallback, useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {
    Lightbulb,
    Camera,
    AlertCircle,
    FileText,
    CheckCircle2,
    Clock,
    Plus,
    Search,
    Trash2,
    RefreshCw,
    X,
    ExternalLink,
    MessageSquare,
    Check,
    Eye,
    EyeOff,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from 'lucide-react'
import {
    getSystemNotes,
    createSystemNote,
    resolveSystemNote,
    reopenSystemNote,
    deleteSystemNote
} from '../../services/systemNoteService'
import {getProducts} from '../../services/productService'
import type {SystemNote, NoteType, NoteStatus, CreateSystemNoteRequest} from '../../types/systemNote'
import type {Product} from '../../types/product'
import {useAuth} from '../../contexts/AuthContext'
import {useToast} from '../../contexts/ToastContext'

const TYPE_CONFIG: Record<
    NoteType,
    {label: string; color: string; badgeBg: string; badgeText: string; icon: typeof Lightbulb}
> = {
    MISSING_PHOTO: {
        label: 'Foto Faltando',
        color: 'rose',
        badgeBg: 'bg-rose-50 border-rose-200',
        badgeText: 'text-rose-700',
        icon: Camera,
    },
    SUGGESTION: {
        label: 'Sugestão de Melhoria',
        color: 'sky',
        badgeBg: 'bg-sky-50 border-sky-200',
        badgeText: 'text-sky-700',
        icon: Lightbulb,
    },
    BUG_REPORT: {
        label: 'Problema / Falha',
        color: 'amber',
        badgeBg: 'bg-amber-50 border-amber-200',
        badgeText: 'text-amber-800',
        icon: AlertCircle,
    },
    GENERAL: {
        label: 'Anotação Geral',
        color: 'slate',
        badgeBg: 'bg-slate-100 border-slate-200',
        badgeText: 'text-slate-700',
        icon: FileText,
    },
}

function Notes() {
    const {operator, isSuperAdmin} = useAuth()
    const {toast} = useToast()
    const navigate = useNavigate()

    const [notes, setNotes] = useState<SystemNote[]>([])
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)
    const [statusFilter, setStatusFilter] = useState<'ALL' | NoteStatus>('PENDING')
    const [typeFilter, setTypeFilter] = useState<'ALL' | NoteType>('ALL')
    const [searchTerm, setSearchTerm] = useState('')

    // Ocultar/Mostrar lista (oculto por padrão) e Paginação
    const [isListHidden, setIsListHidden] = useState(true)
    const [currentPage, setCurrentPage] = useState(1)
    const [itemsPerPage, setItemsPerPage] = useState(6)

    // Modal Nova Anotação
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [modalType, setModalType] = useState<NoteType>('MISSING_PHOTO')
    const [modalTitle, setModalTitle] = useState('')
    const [modalContent, setModalContent] = useState('')
    const [modalProductId, setModalProductId] = useState<number | undefined>(undefined)
    const [modalProductName, setModalProductName] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const loadNotes = useCallback(async () => {
        setLoading(true)
        try {
            const list = await getSystemNotes()
            setNotes(list)
        } catch (err) {
            console.error('Falha ao carregar anotações:', err)
            toast.error('Erro ao carregar lista de anotações.', 'Erro')
        } finally {
            setLoading(false)
        }
    }, [toast])

    useEffect(() => {
        loadNotes()
        getProducts().then(setProducts).catch(() => {})
    }, [loadNotes])

    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, statusFilter, typeFilter, itemsPerPage])

    async function handleCreateNote(e: React.FormEvent) {
        e.preventDefault()
        if (!modalTitle.trim()) {
            toast.error('O título da anotação é obrigatório.', 'Campo Obrigatório')
            return
        }

        setSubmitting(true)
        try {
            const req: CreateSystemNoteRequest = {
                type: modalType,
                title: modalTitle.trim(),
                content: modalContent.trim() || undefined,
                productId: modalProductId,
                productName: modalProductName.trim() || undefined,
                authorName: operator?.name || 'Operador',
            }

            const created = await createSystemNote(req)
            toast.success('Anotação registrada com sucesso!', 'Quadro Atualizado')
            setNotes((prev) => [created, ...prev])
            setIsCreateModalOpen(false)
            setModalTitle('')
            setModalContent('')
            setModalProductId(undefined)
            setModalProductName('')
        } catch (err) {
            console.error(err)
            toast.error('Não foi possível registrar a anotação.', 'Erro ao Salvar')
        } finally {
            setSubmitting(false)
        }
    }

    async function handleResolve(id: number) {
        try {
            const updated = await resolveSystemNote(id)
            toast.success('Anotação marcada como resolvida!', 'Concluído')
            setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
        } catch (err) {
            console.error(err)
            toast.error('Erro ao marcar anotação como resolvida.', 'Erro')
        }
    }

    async function handleReopen(id: number) {
        try {
            const updated = await reopenSystemNote(id)
            toast.info('Anotação reaberta para status pendente.', 'Reaberta')
            setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
        } catch (err) {
            console.error(err)
            toast.error('Erro ao reabrir anotação.', 'Erro')
        }
    }

    async function handleDelete(id: number) {
        if (!window.confirm('Deseja realmente excluir permanentemente esta anotação?')) return
        try {
            await deleteSystemNote(id)
            toast.info('Anotação excluída.', 'Removido')
            setNotes((prev) => prev.filter((n) => n.id !== id))
        } catch (err) {
            console.error(err)
            toast.error('Erro ao excluir anotação. Apenas administradores podem excluir.', 'Permissão')
        }
    }

    // Filtragem por status, tipo e busca textual
    const filteredNotes = useMemo(() => {
        return notes.filter((n) => {
            if (statusFilter !== 'ALL' && n.status !== statusFilter) return false
            if (typeFilter !== 'ALL' && n.type !== typeFilter) return false
            if (!searchTerm.trim()) return true
            const term = searchTerm.toLowerCase()
            return (
                n.title.toLowerCase().includes(term) ||
                (n.content && n.content.toLowerCase().includes(term)) ||
                (n.productName && n.productName.toLowerCase().includes(term)) ||
                (n.authorName && n.authorName.toLowerCase().includes(term))
            )
        })
    }, [notes, statusFilter, typeFilter, searchTerm])

    const totalItems = filteredNotes.length
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
    const validCurrentPage = Math.min(Math.max(currentPage, 1), totalPages)
    const startIndex = totalItems === 0 ? 0 : (validCurrentPage - 1) * itemsPerPage
    const endIndex = Math.min(startIndex + itemsPerPage, totalItems)
    const paginatedNotes = useMemo(() => {
        return filteredNotes.slice(startIndex, endIndex)
    }, [filteredNotes, startIndex, endIndex])

    const pendingPhotosCount = notes.filter(
        (n) => n.type === 'MISSING_PHOTO' && n.status === 'PENDING'
    ).length
    const pendingSuggestionsCount = notes.filter(
        (n) => n.type === 'SUGGESTION' && n.status === 'PENDING'
    ).length
    const pendingBugsCount = notes.filter(
        (n) => n.type === 'BUG_REPORT' && n.status === 'PENDING'
    ).length
    const totalPendingCount = notes.filter((n) => n.status === 'PENDING').length
    const totalResolvedCount = notes.filter((n) => n.status === 'RESOLVED').length

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
                        <MessageSquare className="h-6 w-6 text-sky-600" />
                        <span>Anotações & Demandas do Sistema</span>
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        {isSuperAdmin
                            ? 'Painel técnico: acompanhe, analise e conclua melhorias, bugs e solicitações de fotos enviadas pela equipe.'
                            : 'Canal direto com o desenvolvedor: reporte problemas no sistema, sugira melhorias ou solicite inclusão de fotos.'}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={loadNotes}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-colors"
                        title="Atualizar lista"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">Atualizar</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-all"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Nova Sugestão / Demanda</span>
                    </button>
                </div>
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider">Pendências Totais</span>
                        <Clock className="h-4 w-4 text-amber-500" />
                    </div>
                    <p className="text-2xl font-black text-slate-900">{totalPendingCount}</p>
                    <span className="text-[10px] text-slate-400">Aguardando atendimento</span>
                </div>

                <div className="bg-white rounded-2xl border border-rose-200 bg-rose-50/20 p-4 shadow-xs">
                    <div className="flex items-center justify-between text-rose-600 mb-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider">Fotos Faltando</span>
                        <Camera className="h-4 w-4 text-rose-500" />
                    </div>
                    <p className="text-2xl font-black text-rose-700">{pendingPhotosCount}</p>
                    <span className="text-[10px] text-rose-500 font-medium">Produtos sem imagem</span>
                </div>

                <div className="bg-white rounded-2xl border border-sky-200 bg-sky-50/20 p-4 shadow-xs">
                    <div className="flex items-center justify-between text-sky-600 mb-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider">Sugestões / Ideias</span>
                        <Lightbulb className="h-4 w-4 text-sky-500" />
                    </div>
                    <p className="text-2xl font-black text-sky-700">{pendingSuggestionsCount}</p>
                    <span className="text-[10px] text-sky-500 font-medium">Melhorias operacionais</span>
                </div>

                <div className="bg-white rounded-2xl border border-amber-200 bg-amber-50/20 p-4 shadow-xs">
                    <div className="flex items-center justify-between text-amber-600 mb-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider">Falhas / Bugs</span>
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                    </div>
                    <p className="text-2xl font-black text-amber-800">{pendingBugsCount}</p>
                    <span className="text-[10px] text-amber-600 font-medium">Correções apontadas</span>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Status Tabs */}
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start">
                        <button
                            type="button"
                            onClick={() => setStatusFilter('PENDING')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                statusFilter === 'PENDING'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Pendentes ({totalPendingCount})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('RESOLVED')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                statusFilter === 'RESOLVED'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Resolvidos ({totalResolvedCount})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('ALL')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                statusFilter === 'ALL'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Todos ({notes.length})
                        </button>
                    </div>

                    {/* Search, Category Filter & Hide/Show Toggle */}
                    <div className="flex flex-wrap flex-1 max-w-2xl items-center justify-end gap-2">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar por título, produto ou operador..."
                                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-sky-500 font-medium"
                            />
                        </div>

                        <select
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | NoteType)}
                            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-hidden focus:border-sky-500"
                        >
                            <option value="ALL">Todos os Tipos</option>
                            <option value="MISSING_PHOTO">Fotos Faltando</option>
                            <option value="SUGGESTION">Sugestões</option>
                            <option value="BUG_REPORT">Problemas / Falhas</option>
                            <option value="GENERAL">Anotações Gerais</option>
                        </select>

                        {/* Toggle Ocultar/Mostrar Lista */}
                        <button
                            type="button"
                            onClick={() => setIsListHidden(!isListHidden)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
                                isListHidden
                                    ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                            }`}
                            title={isListHidden ? 'Exibir lista de anotações e sugestões' : 'Ocultar lista de anotações'}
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
            </div>

            {/* Notes List */}
            {loading ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-sky-600" />
                    Carregando anotações...
                </div>
            ) : isListHidden && !searchTerm.trim() ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs py-12 px-4 text-center max-w-full">
                    <div className="max-w-md mx-auto space-y-3">
                        <div className="h-12 w-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
                            <MessageSquare className="h-6 w-6" />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900">
                                Lista de Anotações e Sugestões Recolhida
                            </h4>
                            <p className="text-xs text-slate-500 mt-1">
                                A lista completa está oculta por padrão para evitar rolagem excessiva. Digite no campo de busca acima para pesquisar qualquer anotação ou clique abaixo para exibir a lista paginada.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsListHidden(false)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Exibir Lista ({filteredNotes.length} anotações)</span>
                        </button>
                    </div>
                </div>
            ) : filteredNotes.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
                    <Lightbulb className="h-10 w-10 text-slate-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">
                        Nenhuma anotação encontrada.
                    </p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                        {statusFilter === 'PENDING'
                            ? 'Parabéns! Todas as fotos e solicitações de melhoria estão resolvidas no momento.'
                            : 'Nenhum registro corresponde aos filtros selecionados.'}
                    </p>
                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Criar Nova Anotação</span>
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {paginatedNotes.map((note) => {
                            const typeInfo = TYPE_CONFIG[note.type] || TYPE_CONFIG.GENERAL
                            const Icon = typeInfo.icon
                            const isResolved = note.status === 'RESOLVED'
                            const createdDate = new Date(note.createdAt).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })

                            return (
                                <div
                                    key={note.id}
                                    className={`bg-white rounded-2xl border p-5 shadow-xs transition-all flex flex-col justify-between space-y-4 ${
                                        isResolved
                                            ? 'border-slate-200 bg-slate-50/50 opacity-80'
                                            : 'border-slate-200/90 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="space-y-3">
                                        {/* Card Top: Type badge & Status */}
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${typeInfo.badgeBg} ${typeInfo.badgeText}`}
                                            >
                                                <Icon className="h-3 w-3" />
                                                <span>{typeInfo.label}</span>
                                            </span>

                                            <span
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    isResolved
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-amber-50 text-amber-800 border border-amber-300'
                                                }`}
                                            >
                                                {isResolved ? (
                                                    <>
                                                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                                        <span>Resolvido</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Clock className="h-3 w-3 text-amber-600" />
                                                        <span>Pendente</span>
                                                    </>
                                                )}
                                            </span>
                                        </div>

                                        {/* Title & Content */}
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-sm leading-tight">
                                                {note.title}
                                            </h3>
                                            {note.content && (
                                                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                                                    {note.content}
                                                </p>
                                            )}
                                        </div>

                                        {/* Linked Product Box */}
                                        {note.productName && (
                                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <Camera className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                                                    <span className="text-slate-500 text-[11px]">Produto vinculado:</span>
                                                    <span className="font-bold text-slate-800 truncate">
                                                        {note.productName}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => navigate('/products')}
                                                    className="text-sky-600 hover:text-sky-800 text-[11px] font-bold flex items-center gap-1 shrink-0 ml-2"
                                                    title="Ir para o estoque de produtos"
                                                >
                                                    <span>Ver no estoque</span>
                                                    <ExternalLink className="h-3 w-3" />
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Footer & Actions */}
                                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-400">
                                        <div className="space-y-0.5">
                                            <p>
                                                Por: <strong className="text-slate-700 font-medium">{note.authorName || 'Operador'}</strong> em {createdDate}
                                            </p>
                                            {isResolved && note.resolvedBy && (
                                                <p className="text-emerald-700 font-medium">
                                                    Resolvido por {note.resolvedBy}
                                                </p>
                                            )}
                                        </div>

                                        {isSuperAdmin && (
                                            <div className="flex items-center gap-1.5 self-end sm:self-auto">
                                                {!isResolved ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleResolve(note.id)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                                                        title="Marcar como atendido/resolvido"
                                                    >
                                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                        <span>Concluir</span>
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleReopen(note.id)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                                        title="Reabrir anotação"
                                                    >
                                                        <RefreshCw className="h-3.5 w-3.5" />
                                                        <span>Reabrir</span>
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(note.id)}
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Excluir permanentemente"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Paginação */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <div className="flex items-center gap-3">
                            <span>
                                Mostrando <strong>{startIndex + 1}</strong> a <strong>{endIndex}</strong> de <strong>{totalItems}</strong> anotações
                            </span>
                            <div className="flex items-center gap-1.5 pl-3 border-l border-slate-200">
                                <span className="text-[11px]">Por página:</span>
                                <select
                                    value={itemsPerPage}
                                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                                    className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 focus:outline-hidden"
                                >
                                    <option value={6}>6</option>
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
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                <ChevronsLeft className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                title="Página anterior"
                                disabled={validCurrentPage <= 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                title="Última página"
                                disabled={validCurrentPage >= totalPages}
                                onClick={() => setCurrentPage(totalPages)}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                <ChevronsRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Nova Anotação / Sugestão */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                                <Plus className="h-4 w-4 text-sky-600" />
                                <span>Nova Anotação ou Sugestão</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsCreateModalOpen(false)}
                                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateNote} className="space-y-4 text-xs">
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                    Tipo de Registro *
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setModalType('MISSING_PHOTO')}
                                        className={`flex items-center gap-2 p-2 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                                            modalType === 'MISSING_PHOTO'
                                                ? 'bg-rose-50 border-rose-300 text-rose-800'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <Camera className="h-4 w-4 text-rose-600 shrink-0" />
                                        <span>Foto Faltando</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setModalType('SUGGESTION')}
                                        className={`flex items-center gap-2 p-2 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                                            modalType === 'SUGGESTION'
                                                ? 'bg-sky-50 border-sky-300 text-sky-800'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <Lightbulb className="h-4 w-4 text-sky-600 shrink-0" />
                                        <span>Sugestão</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setModalType('BUG_REPORT')}
                                        className={`flex items-center gap-2 p-2 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                                            modalType === 'BUG_REPORT'
                                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                                        <span>Problema / Bug</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setModalType('GENERAL')}
                                        className={`flex items-center gap-2 p-2 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                                            modalType === 'GENERAL'
                                                ? 'bg-slate-100 border-slate-300 text-slate-800'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <FileText className="h-4 w-4 text-slate-600 shrink-0" />
                                        <span>Anotação Geral</span>
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                    Título da Anotação *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={modalTitle}
                                    onChange={(e) => setModalTitle(e.target.value)}
                                    placeholder={
                                        modalType === 'MISSING_PHOTO'
                                            ? 'Ex: Foto para Zoanthus Fruit Loops'
                                            : modalType === 'SUGGESTION'
                                            ? 'Ex: Poder imprimir comprovante em papel térmico'
                                            : 'Ex: Erro ao calcular desconto no PIX...'
                                    }
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                    Vincular a um Produto da Loja (Opcional)
                                </label>
                                <select
                                    value={modalProductId || ''}
                                    onChange={(e) => {
                                        const val = e.target.value ? Number(e.target.value) : undefined
                                        setModalProductId(val)
                                        const prod = products.find((p) => p.id === val)
                                        setModalProductName(prod ? prod.name : '')
                                    }}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium"
                                >
                                    <option value="">Nenhum produto específico</option>
                                    {products.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                    Detalhes / Observações (Opcional)
                                </label>
                                <textarea
                                    rows={3}
                                    value={modalContent}
                                    onChange={(e) => setModalContent(e.target.value)}
                                    placeholder="Descreva detalhes que possam ajudar a resolver ou implementar..."
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium resize-none"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                                >
                                    {submitting ? 'Salvando...' : 'Registrar Anotação'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Notes
