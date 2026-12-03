import { useState, useEffect, useCallback, useRef } from 'react'
import {
    FileText,
    UploadCloud,
    Search,
    Download,
    Eye,
    Trash2,
    Calendar,
    DollarSign,
    CheckCircle2,
    Copy,
    Check,
    X,
    FileSpreadsheet,
    PackageOpen,
    RefreshCw,
    Building2,
    Sparkles,
    ListFilter
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import {
    listSupplierInvoices,
    parseInvoiceFile,
    saveSupplierInvoice,
    deleteSupplierInvoice,
    downloadInvoiceFile
} from '../../services/invoiceService'
import type { SupplierInvoice, InvoiceItem } from '../../types/invoice'

export default function Invoices() {
    const { isAdmin, isSuperAdmin } = useAuth()
    const { toast } = useToast()

    // Estados da listagem e busca
    const [invoices, setInvoices] = useState<SupplierInvoice[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')

    // Modal de upload / cadastro
    const [isUploadOpen, setIsUploadOpen] = useState(false)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [isParsing, setIsParsing] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Campos do formulário extraídos ou preenchidos
    const [supplierName, setSupplierName] = useState('')
    const [supplierCnpj, setSupplierCnpj] = useState('')
    const [invoiceNumber, setInvoiceNumber] = useState('')
    const [invoiceSeries, setInvoiceSeries] = useState('')
    const [accessKey, setAccessKey] = useState('')
    const [issueDate, setIssueDate] = useState('')
    const [totalAmount, setTotalAmount] = useState('')
    const [notes, setNotes] = useState('')
    const [extractedItems, setExtractedItems] = useState<InvoiceItem[]>([])

    // Modal de visualização de itens da nota
    const [viewingItemsInvoice, setViewingItemsInvoice] = useState<SupplierInvoice | null>(null)

    // Feedback de cópia da chave
    const [copiedKeyId, setCopiedKeyId] = useState<number | string | null>(null)

    const canDelete = isAdmin || isSuperAdmin

    const fetchInvoices = useCallback(async () => {
        try {
            setLoading(true)
            const data = await listSupplierInvoices({
                query: searchQuery.trim() || undefined,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
            })
            setInvoices(data)
        } catch (error) {
            console.error('Erro ao listar notas:', error)
            toast.error('Não foi possível carregar as notas fiscais.')
        } finally {
            setLoading(false)
        }
    }, [searchQuery, startDate, endDate, toast])

    useEffect(() => {
        fetchInvoices()
    }, [fetchInvoices])

    // Manipula o arquivo selecionado para auto-extração
    async function handleFileSelect(file: File) {
        setSelectedFile(file)
        setIsParsing(true)
        setExtractedItems([])

        try {
            const parsed = await parseInvoiceFile(file)
            if (parsed.supplierName) setSupplierName(parsed.supplierName)
            if (parsed.supplierCnpj) setSupplierCnpj(parsed.supplierCnpj)
            if (parsed.invoiceNumber) setInvoiceNumber(parsed.invoiceNumber)
            if (parsed.invoiceSeries) setInvoiceSeries(parsed.invoiceSeries)
            if (parsed.accessKey) setAccessKey(parsed.accessKey)
            if (parsed.issueDate) setIssueDate(parsed.issueDate)
            if (parsed.totalAmount !== undefined && parsed.totalAmount !== null) {
                setTotalAmount(parsed.totalAmount.toString())
            }
            if (parsed.items && parsed.items.length > 0) {
                setExtractedItems(parsed.items)
            }

            toast.success(
                `Dados extraídos automaticamente com sucesso do arquivo ${file.name}!`,
                'Leitura Inteligente'
            )
        } catch (err: unknown) {
            console.warn('Não foi possível extrair dados automaticamente:', err)
            toast.info(
                'O arquivo foi anexado, mas não foi possível extrair todos os dados automaticamente. Você pode preencher os campos manualmente.',
                'Aviso'
            )
        } finally {
            setIsParsing(false)
        }
    }

    function resetForm() {
        setSelectedFile(null)
        setSupplierName('')
        setSupplierCnpj('')
        setInvoiceNumber('')
        setInvoiceSeries('')
        setAccessKey('')
        setIssueDate('')
        setTotalAmount('')
        setNotes('')
        setExtractedItems([])
        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    function handleOpenUpload() {
        resetForm()
        setIsUploadOpen(true)
    }

    function handleCloseUpload() {
        resetForm()
        setIsUploadOpen(false)
    }

    async function handleSaveInvoice(e: React.FormEvent) {
        e.preventDefault()
        if (!selectedFile) {
            toast.error('Selecione um arquivo de nota fiscal (PDF ou XML).')
            return
        }
        if (!supplierName.trim()) {
            toast.error('Informe o nome do fornecedor.')
            return
        }

        try {
            setIsSaving(true)
            await saveSupplierInvoice({
                file: selectedFile,
                supplierName: supplierName.trim(),
                supplierCnpj: supplierCnpj.trim() || undefined,
                invoiceNumber: invoiceNumber.trim() || undefined,
                invoiceSeries: invoiceSeries.trim() || undefined,
                accessKey: accessKey.trim() || undefined,
                issueDate: issueDate || undefined,
                totalAmount: totalAmount ? parseFloat(totalAmount) : undefined,
                notes: notes.trim() || undefined,
                items: extractedItems,
            })

            toast.success('Nota fiscal de entrada arquivada com sucesso!')
            handleCloseUpload()
            fetchInvoices()
        } catch (error: unknown) {
            console.error('Erro ao salvar nota fiscal:', error)
            const data = (error as {response?: {data?: {error?: string; message?: string}}})?.response?.data
            toast.error(data?.error || data?.message || 'Falha ao arquivar nota fiscal.')
        } finally {
            setIsSaving(false)
        }
    }

    async function handleDelete(invoice: SupplierInvoice) {
        const confirmMsg = `Deseja realmente remover a nota fiscal Nº ${invoice.invoiceNumber || 'S/N'} do fornecedor "${invoice.supplierName}"? Essa ação não pode ser desfeita.`
        if (!window.confirm(confirmMsg)) return

        try {
            await deleteSupplierInvoice(invoice.id)
            toast.success('Nota fiscal removida com sucesso.')
            setInvoices((prev) => prev.filter((item) => item.id !== invoice.id))
        } catch (error) {
            console.error('Erro ao excluir nota fiscal:', error)
            toast.error('Não foi possível remover a nota fiscal.')
        }
    }

    function copyToClipboard(text: string, id: number | string) {
        navigator.clipboard.writeText(text)
        setCopiedKeyId(id)
        toast.info('Chave de acesso copiada para a área de transferência.')
        setTimeout(() => setCopiedKeyId(null), 2500)
    }

    // Cálculos de KPIs
    const totalCount = invoices.length
    const totalSum = invoices.reduce((acc, inv) => acc + (inv.totalAmount || 0), 0)
    const xmlCount = invoices.filter((inv) => inv.fileType === 'XML').length
    const pdfCount = invoices.filter((inv) => inv.fileType === 'PDF').length

    return (
        <div className="space-y-6">
            {/* Cabeçalho da Página */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-sky-100 text-sky-800 rounded-lg">
                            <FileSpreadsheet className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                Notas Fiscais de Entrada
                            </h1>
                            <p className="text-sm text-slate-500">
                                Arquivo digital seguro de XMLs e PDFs de fornecedores para conferência e fiscalizações.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={fetchInvoices}
                        className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
                        title="Atualizar lista"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        <span>Atualizar</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleOpenUpload}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors shadow-sm"
                    >
                        <UploadCloud className="h-4 w-4" />
                        <span>Arquivar Nova Nota</span>
                    </button>
                </div>
            </div>

            {/* Painel de Indicadores (KPIs) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Notas Arquivadas</p>
                        <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">no arquivo interno</p>
                    </div>
                    <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
                        <FileText className="h-6 w-6" />
                    </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total em Compras</p>
                        <h3 className="text-2xl font-bold text-emerald-600 mt-1">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalSum)}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">volume total registrado</p>
                    </div>
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                        <DollarSign className="h-6 w-6" />
                    </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Notas em XML</p>
                        <h3 className="text-2xl font-bold text-indigo-600 mt-1">{xmlCount}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">com itens detalhados</p>
                    </div>
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                        <PackageOpen className="h-6 w-6" />
                    </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">DANFEs em PDF</p>
                        <h3 className="text-2xl font-bold text-amber-600 mt-1">{pdfCount}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">visualização rápida</p>
                    </div>
                    <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                        <FileSpreadsheet className="h-6 w-6" />
                    </div>
                </div>
            </div>

            {/* Barra de Filtros e Busca */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <div className="md:col-span-5 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar por fornecedor, CNPJ, Nº da nota, chave..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                    </div>

                    <div className="md:col-span-3 flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                        <div className="flex items-center gap-1 w-full">
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full py-1.5 px-2 text-xs border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                title="Data inicial"
                            />
                            <span className="text-slate-400 text-xs">até</span>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full py-1.5 px-2 text-xs border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                title="Data final"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-4 flex items-center justify-end gap-2">
                        {(searchQuery || startDate || endDate) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchQuery('')
                                    setStartDate('')
                                    setEndDate('')
                                }}
                                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                                Limpar Filtros
                            </button>
                        )}
                        <span className="text-xs text-slate-500 font-medium">
                            {invoices.length} {invoices.length === 1 ? 'nota encontrada' : 'notas encontradas'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Listagem / Tabela de Notas Fiscais */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center">
                        <RefreshCw className="h-8 w-8 text-sky-600 animate-spin mx-auto mb-3" />
                        <p className="text-sm text-slate-500">Carregando notas fiscais...</p>
                    </div>
                ) : invoices.length === 0 ? (
                    <div className="p-12 text-center space-y-3">
                        <div className="p-3 bg-slate-100 text-slate-400 rounded-full w-12 h-12 flex items-center justify-center mx-auto">
                            <FileText className="h-6 w-6" />
                        </div>
                        <h3 className="text-base font-semibold text-slate-800">Nenhuma nota fiscal encontrada</h3>
                        <p className="text-sm text-slate-500 max-w-md mx-auto">
                            {searchQuery || startDate || endDate
                                ? 'Nenhuma nota corresponde aos filtros aplicados. Tente ajustar os parâmetros.'
                                : 'Você ainda não arquivou nenhuma nota de entrada. Clique no botão abaixo para subir seu primeiro XML ou PDF.'}
                        </p>
                        {!searchQuery && !startDate && !endDate && (
                            <button
                                type="button"
                                onClick={handleOpenUpload}
                                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors shadow-sm"
                            >
                                <UploadCloud className="h-4 w-4" />
                                <span>Arquivar Primeira Nota</span>
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                                <tr>
                                    <th className="px-4 py-3">Fornecedor</th>
                                    <th className="px-4 py-3">Número / Série</th>
                                    <th className="px-4 py-3">Emissão</th>
                                    <th className="px-4 py-3">Valor Total</th>
                                    <th className="px-4 py-3">Tipo</th>
                                    <th className="px-4 py-3">Itens</th>
                                    <th className="px-4 py-3 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {invoices.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                                        <td className="px-4 py-3.5">
                                            <div className="font-semibold text-slate-900 flex items-center gap-2">
                                                <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                                                <span>{inv.supplierName}</span>
                                            </div>
                                            {inv.supplierCnpj && (
                                                <div className="text-xs text-slate-500 mt-0.5">
                                                    CNPJ: {inv.supplierCnpj}
                                                </div>
                                            )}
                                            {inv.accessKey && (
                                                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-400 font-mono">
                                                    <span className="truncate max-w-[200px]" title={inv.accessKey}>
                                                        {inv.accessKey}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => copyToClipboard(inv.accessKey!, inv.id)}
                                                        className="text-slate-400 hover:text-sky-600 transition-colors p-0.5"
                                                        title="Copiar Chave de Acesso"
                                                    >
                                                        {copiedKeyId === inv.id ? (
                                                            <Check className="h-3 w-3 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="h-3 w-3" />
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="font-medium text-slate-800">
                                                {inv.invoiceNumber ? `NF-e Nº ${inv.invoiceNumber}` : 'S/N'}
                                            </div>
                                            {inv.invoiceSeries && (
                                                <div className="text-xs text-slate-500">Série: {inv.invoiceSeries}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                                            {inv.issueDate
                                                ? new Date(inv.issueDate + 'T00:00:00').toLocaleDateString('pt-BR')
                                                : '-'}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            <span className="font-semibold text-slate-900">
                                                {inv.totalAmount !== null && inv.totalAmount !== undefined
                                                    ? new Intl.NumberFormat('pt-BR', {
                                                          style: 'currency',
                                                          currency: 'BRL',
                                                      }).format(inv.totalAmount)
                                                    : '-'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            {inv.fileType === 'XML' ? (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                    XML
                                                </span>
                                            ) : inv.fileType === 'PDF' ? (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                                    PDF
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
                                                    {inv.fileType}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            {inv.items && inv.items.length > 0 ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingItemsInvoice(inv)}
                                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-200 transition-colors"
                                                >
                                                    <ListFilter className="h-3.5 w-3.5" />
                                                    <span>{inv.items.length} {inv.items.length === 1 ? 'item' : 'itens'}</span>
                                                </button>
                                            ) : (
                                                <span className="text-xs text-slate-400">Sem itens</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1">
                                                {inv.fileType === 'PDF' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => downloadInvoiceFile(inv.id, inv.fileName, false)}
                                                        className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                                                        title="Visualizar DANFE (PDF)"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => downloadInvoiceFile(inv.id, inv.fileName, true)}
                                                    className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                    title={`Baixar ${inv.fileName}`}
                                                >
                                                    <Download className="h-4 w-4" />
                                                </button>
                                                {canDelete && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(inv)}
                                                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                                        title="Remover nota fiscal"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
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

            {/* Modal de Upload e Extração Inteligente */}
            {isUploadOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
                    <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden">
                        {/* Header do Modal */}
                        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-sky-100 text-sky-800 rounded-lg">
                                    <Sparkles className="h-5 w-5" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">Arquivar Nota de Entrada</h2>
                                    <p className="text-xs text-slate-500">
                                        Envie o arquivo (.xml ou .pdf) para extração automática e conferência.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleCloseUpload}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Conteúdo do Formulário */}
                        <form onSubmit={handleSaveInvoice} className="flex-1 overflow-y-auto p-6 space-y-5">
                            {/* Dropzone de Arquivo */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Arquivo da Nota Fiscal (XML ou PDF) *
                                </label>
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                                        selectedFile
                                            ? 'border-sky-400 bg-sky-50/50'
                                            : 'border-slate-300 hover:border-sky-400 hover:bg-slate-50'
                                    }`}
                                >
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        accept=".xml,.pdf,application/xml,text/xml,application/pdf"
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                handleFileSelect(e.target.files[0])
                                            }
                                        }}
                                        className="hidden"
                                    />
                                    {isParsing ? (
                                        <div className="flex flex-col items-center gap-2 text-sky-700 py-2">
                                            <RefreshCw className="h-8 w-8 animate-spin" />
                                            <p className="text-sm font-semibold">Lendo e extraindo dados da nota...</p>
                                            <p className="text-xs text-sky-600">
                                                Identificando fornecedor, CNPJ, itens e totais
                                            </p>
                                        </div>
                                    ) : selectedFile ? (
                                        <div className="flex items-center justify-between text-left">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2.5 bg-sky-100 text-sky-700 rounded-lg">
                                                    {selectedFile.name.toLowerCase().endsWith('.xml') ? (
                                                        <PackageOpen className="h-6 w-6" />
                                                    ) : (
                                                        <FileText className="h-6 w-6" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-slate-900">
                                                        {selectedFile.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {(selectedFile.size / 1024).toFixed(1)} KB • Pronto para arquivar
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    resetForm()
                                                }}
                                                className="text-xs text-rose-600 hover:underline px-2 py-1"
                                            >
                                                Trocar
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-1 py-3">
                                            <UploadCloud className="h-9 w-9 text-sky-600 mx-auto" />
                                            <p className="text-sm font-medium text-slate-800">
                                                Arraste ou clique para selecionar o arquivo (.xml ou .pdf)
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                O sistema extrai o fornecedor, número, valor e itens automaticamente.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Campos Extraídos / Editáveis */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Fornecedor / Razão Social *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Ex: Ocean Corais Distribuidora Ltda"
                                        value={supplierName}
                                        onChange={(e) => setSupplierName(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        CNPJ do Fornecedor
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="00.000.000/0000-00"
                                        value={supplierCnpj}
                                        onChange={(e) => setSupplierCnpj(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Data de Emissão
                                    </label>
                                    <input
                                        type="date"
                                        value={issueDate}
                                        onChange={(e) => setIssueDate(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Número da NF-e
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Ex: 12345"
                                        value={invoiceNumber}
                                        onChange={(e) => setInvoiceNumber(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Série da NF-e
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Ex: 1"
                                        value={invoiceSeries}
                                        onChange={(e) => setInvoiceSeries(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Valor Total (R$)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={totalAmount}
                                        onChange={(e) => setTotalAmount(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Chave de Acesso (44 dígitos)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="44 dígitos da NF-e"
                                        value={accessKey}
                                        onChange={(e) => setAccessKey(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Observações Internas (Opcional)
                                    </label>
                                    <textarea
                                        rows={2}
                                        placeholder="Ex: Lote de corais LPS e SPS quarentenados, importação direta..."
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                                    />
                                </div>
                            </div>

                            {/* Prévia dos Itens Extraídos */}
                            {extractedItems.length > 0 && (
                                <div className="border border-slate-200 rounded-xl overflow-hidden">
                                    <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                            Itens Extraídos da Nota ({extractedItems.length})
                                        </span>
                                        <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                                            Extração Automática
                                        </span>
                                    </div>
                                    <div className="max-h-48 overflow-y-auto">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50/50 text-slate-500 border-b border-slate-100">
                                                <tr>
                                                    <th className="px-3 py-2">Descrição</th>
                                                    <th className="px-3 py-2">Qtd</th>
                                                    <th className="px-3 py-2">Valor Unit.</th>
                                                    <th className="px-3 py-2 text-right">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {extractedItems.map((item, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-50">
                                                        <td className="px-3 py-1.5 font-medium text-slate-800">
                                                            {item.name}
                                                            {item.code && (
                                                                <span className="text-[10px] text-slate-400 block font-mono">
                                                                    Cód: {item.code}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-1.5 text-slate-600">{item.quantity || '-'}</td>
                                                        <td className="px-3 py-1.5 text-slate-600">
                                                            {item.unitPrice ? `R$ ${item.unitPrice.toFixed(2)}` : '-'}
                                                        </td>
                                                        <td className="px-3 py-1.5 text-right font-semibold text-slate-900">
                                                            {item.totalPrice ? `R$ ${item.totalPrice.toFixed(2)}` : '-'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Rodapé do Modal */}
                            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={handleCloseUpload}
                                    className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving || isParsing || !selectedFile}
                                    className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg transition-colors shadow-sm"
                                >
                                    {isSaving ? (
                                        <>
                                            <RefreshCw className="h-4 w-4 animate-spin" />
                                            <span>Salvando no Arquivo...</span>
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="h-4 w-4" />
                                            <span>Confirmar e Arquivar Nota</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal de Detalhamento dos Itens de uma Nota Salva */}
            {viewingItemsInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
                    <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Itens da NF-e Nº {viewingItemsInvoice.invoiceNumber || 'S/N'}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Fornecedor: {viewingItemsInvoice.supplierName} • Total:{' '}
                                    {viewingItemsInvoice.totalAmount !== null && viewingItemsInvoice.totalAmount !== undefined
                                        ? new Intl.NumberFormat('pt-BR', {
                                              style: 'currency',
                                              currency: 'BRL',
                                          }).format(viewingItemsInvoice.totalAmount)
                                        : '-'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewingItemsInvoice(null)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            <table className="w-full text-left text-sm text-slate-700">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                                    <tr>
                                        <th className="px-3 py-2.5">Código</th>
                                        <th className="px-3 py-2.5">Produto / Descrição</th>
                                        <th className="px-3 py-2.5">NCM</th>
                                        <th className="px-3 py-2.5 text-right">Qtd</th>
                                        <th className="px-3 py-2.5 text-right">Unitário</th>
                                        <th className="px-3 py-2.5 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {viewingItemsInvoice.items.map((item, idx) => (
                                        <tr key={idx} className="hover:bg-slate-50/80">
                                            <td className="px-3 py-2.5 text-xs font-mono text-slate-500">
                                                {item.code || '-'}
                                            </td>
                                            <td className="px-3 py-2.5 font-medium text-slate-900">{item.name}</td>
                                            <td className="px-3 py-2.5 text-xs text-slate-500">{item.ncm || '-'}</td>
                                            <td className="px-3 py-2.5 text-right text-slate-800">
                                                {item.quantity !== undefined ? item.quantity : '-'}
                                            </td>
                                            <td className="px-3 py-2.5 text-right text-slate-800">
                                                {item.unitPrice
                                                    ? new Intl.NumberFormat('pt-BR', {
                                                          style: 'currency',
                                                          currency: 'BRL',
                                                      }).format(item.unitPrice)
                                                    : '-'}
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                                                {item.totalPrice
                                                    ? new Intl.NumberFormat('pt-BR', {
                                                          style: 'currency',
                                                          currency: 'BRL',
                                                      }).format(item.totalPrice)
                                                    : '-'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                            <span className="text-xs text-slate-500">
                                {viewingItemsInvoice.items.length} itens listados
                            </span>
                            <button
                                type="button"
                                onClick={() => setViewingItemsInvoice(null)}
                                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
