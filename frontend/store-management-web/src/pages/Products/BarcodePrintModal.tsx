import {useState, useMemo, useEffect, useRef} from 'react'
import {createPortal} from 'react-dom'
import {
    X,
    Printer,
    Barcode,
    Search,
    Plus,
    Minus,
    Trash2,
    Sparkles,
    Fish,
    Package,
    Settings2,
    AlertCircle,
    Layers,
    Tag
} from 'lucide-react'
import type {Product} from '../../types/product'
import {BarcodeSvg} from '../../components/common/BarcodeSvg'
import {getSubCategoryLabel} from '../../utils/animalImages'
import {matchesSearch} from '../../utils/searchUtils'
import {generateInternalBarcode, updateProduct} from '../../services/productService'
import {useToast} from '../../contexts/ToastContext'

export type PrintLayoutMode = 'table_3col' | 'table_2col' | 'labels_3x10' | 'tank_cards'

interface QueuedItem {
    product: Product
    count: number
}

interface BarcodePrintModalProps {
    isOpen: boolean
    onClose: () => void
    products: Product[]
    onProductsUpdated?: (updated: Product[]) => void
    initialProduct?: Product | null
}

export default function BarcodePrintModal({
    isOpen,
    onClose,
    products,
    onProductsUpdated,
    initialProduct
}: BarcodePrintModalProps) {
    const {toast} = useToast()

    // Fila de itens selecionados para impressão
    const [queue, setQueue] = useState<QueuedItem[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [filterCategory, setFilterCategory] = useState<'ALL' | 'LIVING' | 'PRODUCT'>('ALL')
    const [layoutMode, setLayoutMode] = useState<PrintLayoutMode>('table_3col')

    // Opções de personalização visual da folha
    const [showPrice, setShowPrice] = useState(true)
    const [showSubCategory, setShowSubCategory] = useState(true)
    const [showStoreBrand, setShowStoreBrand] = useState(true)
    const [storeTitle, setStoreTitle] = useState('BAMBA AQUA')
    const [isGeneratingMissing, setIsGeneratingMissing] = useState(false)

    const searchInputRef = useRef<HTMLInputElement>(null)

    // Inicialização ao abrir ou quando initialProduct mudar
    useEffect(() => {
        if (isOpen) {
            if (initialProduct) {
                setQueue((prev) => {
                    const exists = prev.some((item) => item.product.id === initialProduct.id)
                    if (exists) return prev
                    return [{product: initialProduct, count: 1}, ...prev]
                })
            }
        }
    }, [isOpen, initialProduct])

    // Fecha com ESC
    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape' && isOpen) {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])

    // Produtos disponíveis na busca
    const searchResults = useMemo(() => {
        if (!searchQuery.trim() && filterCategory === 'ALL') return []
        return products
            .filter((p) => {
                if (filterCategory !== 'ALL' && p.type !== filterCategory) return false
                if (!searchQuery.trim()) return true
                return matchesSearch(p.name, searchQuery, p.barcode)
            })
            .slice(0, 10)
    }, [products, searchQuery, filterCategory])

    // Total de etiquetas / cartões
    const totalLabelsCount = useMemo(() => {
        return queue.reduce((sum, item) => sum + item.count, 0)
    }, [queue])

    // Itens sem código de barras na fila
    const missingBarcodeItems = useMemo(() => {
        return queue.filter((item) => !item.product.barcode || !item.product.barcode.trim())
    }, [queue])

    // Adiciona produto à fila
    function handleAddItem(product: Product) {
        setQueue((prev) => {
            const existingIndex = prev.findIndex((item) => item.product.id === product.id)
            if (existingIndex >= 0) {
                const next = [...prev]
                next[existingIndex] = {
                    ...next[existingIndex],
                    count: next[existingIndex].count + 1
                }
                return next
            }
            return [...prev, {product, count: 1}]
        })
        setSearchQuery('')
    }

    // Altera quantidade de cópias
    function handleUpdateCount(productId: number, delta: number) {
        setQueue((prev) =>
            prev
                .map((item) => {
                    if (item.product.id === productId) {
                        const newCount = item.count + delta
                        return newCount > 0 ? {...item, count: newCount} : null
                    }
                    return item
                })
                .filter(Boolean) as QueuedItem[]
        )
    }

    // Remove item da fila
    function handleRemoveItem(productId: number) {
        setQueue((prev) => prev.filter((item) => item.product.id !== productId))
    }

    // Limpa fila
    function handleClearQueue() {
        setQueue([])
    }

    // Adiciona todos os seres vivos
    function handleAddAllLiving() {
        const livingProducts = products.filter((p) => p.type === 'LIVING')
        if (livingProducts.length === 0) {
            toast.info('Nenhum ser-vivo encontrado no catálogo.', 'Aviso')
            return
        }

        setQueue((prev) => {
            const currentMap = new Map(prev.map((i) => [i.product.id, i]))
            for (const p of livingProducts) {
                if (!currentMap.has(p.id)) {
                    currentMap.set(p.id, {product: p, count: 1})
                }
            }
            return Array.from(currentMap.values())
        })
        toast.success(
            `${livingProducts.length} seres vivos adicionados à folha de impressão!`,
            'Seres Vivos na Fila'
        )
    }

    // Adiciona produtos com estoque > 0
    function handleAddInStock() {
        const inStock = products.filter((p) => p.quantity > 0)
        if (inStock.length === 0) {
            toast.info('Nenhum produto com estoque positivo.', 'Aviso')
            return
        }

        setQueue((prev) => {
            const currentMap = new Map(prev.map((i) => [i.product.id, i]))
            for (const p of inStock) {
                if (!currentMap.has(p.id)) {
                    currentMap.set(p.id, {product: p, count: 1})
                }
            }
            return Array.from(currentMap.values())
        })
        toast.success(
            `${inStock.length} itens em estoque adicionados à folha!`,
            'Itens em Estoque'
        )
    }

    // Gera códigos de barras internos para todos os itens da fila que não possuem
    async function handleGenerateMissingBarcodes() {
        if (missingBarcodeItems.length === 0) return
        setIsGeneratingMissing(true)

        try {
            const updatedProductsList: Product[] = []
            const newQueue = [...queue]

            for (let i = 0; i < newQueue.length; i++) {
                const item = newQueue[i]
                if (!item.product.barcode || !item.product.barcode.trim()) {
                    // Gera código EAN-13 no padrão GS1 (prefixo 20)
                    const generatedBarcode = await generateInternalBarcode()
                    const updated = await updateProduct(item.product.id, {
                        name: item.product.name,
                        type: item.product.type,
                        subCategory: item.product.subCategory,
                        barcode: generatedBarcode
                    })
                    newQueue[i] = {
                        ...item,
                        product: updated
                    }
                    updatedProductsList.push(updated)
                }
            }

            setQueue(newQueue)
            if (onProductsUpdated && updatedProductsList.length > 0) {
                onProductsUpdated(updatedProductsList)
            }
            toast.success(
                `${updatedProductsList.length} código(s) interno(s) EAN-13 gerado(s) e salvos com sucesso!`,
                'Códigos Gerados'
            )
        } catch (err) {
            console.error('Erro ao gerar códigos automáticos:', err)
            toast.error('Ocorreu um erro ao gerar alguns códigos de barra.', 'Erro')
        } finally {
            setIsGeneratingMissing(false)
        }
    }

    // Dispara a impressão nativa com isolamento no body
    function handlePrint() {
        if (queue.length === 0) {
            toast.error('Adicione ao menos um produto à fila para imprimir.', 'Fila Vazia')
            return
        }

        // Aguarda micro-render para garantir sincronização completa dos SVGs no portal
        requestAnimationFrame(() => {
            setTimeout(() => {
                window.print()
            }, 60)
        })
    }

    // Lista linear expandida de todos os cartões (respeitando a contagem 'count')
    const expandedCards = useMemo(() => {
        const list: {product: Product; indexInGroup: number}[] = []
        for (const item of queue) {
            for (let i = 0; i < item.count; i++) {
                list.push({product: item.product, indexInGroup: i})
            }
        }
        return list
    }, [queue])

    // Quantidade calibrada de cartões por página física A4 para evitar quebras no meio do cartão
    const itemsPerPage = useMemo(() => {
        switch (layoutMode) {
            case 'table_2col':
                return 12 // 6 linhas x 2 colunas
            case 'table_3col':
                return 18 // 6 linhas x 3 colunas
            case 'labels_3x10':
                return 30 // Padrão universal Pimaco (10 linhas x 3 colunas)
            case 'tank_cards':
                return 24 // 6 linhas x 4 colunas
            default:
                return 18
        }
    }, [layoutMode])

    // Divisão matemática dos itens em páginas físicas discretas
    const pages = useMemo(() => {
        if (expandedCards.length === 0) return []
        const result: typeof expandedCards[] = []
        for (let i = 0; i < expandedCards.length; i += itemsPerPage) {
            result.push(expandedCards.slice(i, i + itemsPerPage))
        }
        return result
    }, [expandedCards, itemsPerPage])

    // Renderizador unificado dos cartões para tela e impressão
    function renderPageCards(pageItems: typeof expandedCards) {
        if (layoutMode === 'table_2col') {
            return (
                <div className="grid grid-cols-2 gap-3">
                    {pageItems.map(({product, indexInGroup}, idx) => (
                        <div
                            key={`${product.id}-${indexInGroup}-${idx}`}
                            className="barcode-print-card border border-slate-300 rounded-xl p-3 bg-white flex items-center justify-between gap-3 shadow-2xs"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="font-bold text-xs text-slate-900 line-clamp-2 leading-tight">
                                    {product.name}
                                </div>
                                <div className="mt-1 space-y-0.5">
                                    {showSubCategory && product.subCategory && (
                                        <div className="text-[10px] text-slate-500 font-medium truncate">
                                            {getSubCategoryLabel(product.subCategory)}
                                        </div>
                                    )}
                                    {showPrice && (
                                        <div className="font-mono font-black text-sm text-emerald-800">
                                            R$ {Number(product.salePrice || 0).toFixed(2)}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="shrink-0 flex items-center justify-center">
                                {product.barcode ? (
                                    <BarcodeSvg
                                        value={product.barcode}
                                        width={1.45}
                                        height={40}
                                        fontSize={10}
                                        margin={2}
                                    />
                                ) : (
                                    <div className="py-2 text-[10px] text-amber-700 font-semibold">
                                        (Sem código)
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )
        }

        if (layoutMode === 'table_3col') {
            return (
                <div className="grid grid-cols-3 gap-2.5">
                    {pageItems.map(({product, indexInGroup}, idx) => (
                        <div
                            key={`${product.id}-${indexInGroup}-${idx}`}
                            className="barcode-print-card border border-slate-300 rounded-lg p-2.5 bg-white flex flex-col justify-between shadow-2xs"
                        >
                            <div>
                                <div className="font-bold text-xs text-slate-900 line-clamp-2 leading-tight">
                                    {product.name}
                                </div>
                                <div className="flex items-center justify-between gap-1 mt-1">
                                    {showSubCategory && product.subCategory && (
                                        <span className="text-[9px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded-sm truncate">
                                            {getSubCategoryLabel(product.subCategory)}
                                        </span>
                                    )}
                                    {showPrice && (
                                        <span className="font-mono font-bold text-xs text-emerald-800 ml-auto">
                                            R$ {Number(product.salePrice || 0).toFixed(2)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="mt-2 pt-1 border-t border-slate-100 flex items-center justify-center">
                                {product.barcode ? (
                                    <BarcodeSvg
                                        value={product.barcode}
                                        width={1.25}
                                        height={32}
                                        fontSize={9}
                                        margin={2}
                                    />
                                ) : (
                                    <div className="py-2 text-[10px] text-amber-700 font-semibold text-center">
                                        (Sem código)
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )
        }

        if (layoutMode === 'labels_3x10') {
            return (
                <div className="grid grid-cols-3 gap-x-2 gap-y-1.5">
                    {pageItems.map(({product, indexInGroup}, idx) => (
                        <div
                            key={`${product.id}-${indexInGroup}-${idx}`}
                            className="barcode-print-card border border-dashed border-slate-300 rounded-md p-1.5 bg-white flex flex-col justify-between text-center min-h-[25mm]"
                        >
                            <div>
                                {showStoreBrand && (
                                    <div className="text-[8px] tracking-widest uppercase font-bold text-slate-500">
                                        {storeTitle}
                                    </div>
                                )}
                                <div className="font-bold text-[10px] text-slate-900 truncate leading-tight">
                                    {product.name}
                                </div>
                                {showPrice && (
                                    <div className="font-mono font-bold text-[10px] text-slate-900">
                                        R$ {Number(product.salePrice || 0).toFixed(2)}
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-center">
                                {product.barcode ? (
                                    <BarcodeSvg
                                        value={product.barcode}
                                        width={1.05}
                                        height={22}
                                        fontSize={8}
                                        margin={1}
                                    />
                                ) : (
                                    <div className="text-[8px] text-amber-700 font-semibold">
                                        (Sem código)
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )
        }

        // tank_cards
        return (
            <div className="grid grid-cols-4 gap-2">
                {pageItems.map(({product, indexInGroup}, idx) => (
                    <div
                        key={`${product.id}-${indexInGroup}-${idx}`}
                        className="barcode-print-card border-2 border-slate-400 rounded-lg p-2 bg-white flex flex-col justify-between text-center"
                    >
                        <div className="bg-slate-900 text-white rounded-xs py-0.5 px-1 mb-1">
                            <div className="text-[8px] font-black tracking-wider uppercase">
                                {storeTitle}
                            </div>
                        </div>

                        <div className="font-bold text-[10px] text-slate-900 line-clamp-2 leading-tight">
                            {product.name}
                        </div>

                        {showSubCategory && product.subCategory && (
                            <div className="text-[8px] text-slate-500 font-medium truncate mt-0.5">
                                {getSubCategoryLabel(product.subCategory)}
                            </div>
                        )}

                        {showPrice && (
                            <div className="mt-1 font-mono font-black text-xs text-slate-900 bg-slate-100 rounded-sm py-0.5">
                                R$ {Number(product.salePrice || 0).toFixed(2)}
                            </div>
                        )}

                        <div className="mt-1.5 pt-1 border-t border-slate-100 flex items-center justify-center">
                            {product.barcode ? (
                                <BarcodeSvg
                                    value={product.barcode}
                                    width={1.0}
                                    height={26}
                                    fontSize={8}
                                    margin={1}
                                />
                            ) : (
                                <div className="text-[8px] text-amber-700 font-semibold">
                                    (Sem código)
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white w-full max-w-7xl h-[94vh] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                {/* Header Superior do Modal */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shadow-xs">
                            <Barcode className="h-5 w-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base font-bold text-slate-900">
                                    Folha de Balcão & Impressão de Códigos de Barra
                                </h2>
                                <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-full">
                                    Padrão GS1 EAN-13
                                </span>
                            </div>
                            <p className="text-xs text-slate-500">
                                Crie folhas A4 para bipagem rápida no balcão ou etiquetas adesivas para colar em aquários.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handlePrint}
                            disabled={queue.length === 0}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:cursor-not-allowed"
                            title="Imprimir folha de etiquetas"
                        >
                            <Printer className="h-4 w-4" />
                            <span>Imprimir Folha ({totalLabelsCount})</span>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Corpo Principal Dividido em 2 Painéis */}
                <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                    {/* Painel Esquerdo: Seleção, Fila e Configurações */}
                    <div className="w-full lg:w-[420px] border-r border-slate-200 flex flex-col bg-slate-50/50 shrink-0 overflow-y-auto">
                        <div className="p-4 space-y-4">
                            {/* Bloco 1: Ações Rápidas em Lote */}
                            <div className="space-y-2">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Adicionar em Lote
                                </span>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={handleAddAllLiving}
                                        className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-sky-50 text-sky-700 border border-slate-200 hover:border-sky-300 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer"
                                    >
                                        <Fish className="h-3.5 w-3.5 text-sky-600" />
                                        <span>Todos Seres Vivos</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleAddInStock}
                                        className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 hover:border-emerald-300 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer"
                                    >
                                        <Package className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>Itens em Estoque</span>
                                    </button>
                                </div>
                            </div>

                            {/* Bloco 2: Busca Rápida de Produtos */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                        Pesquisar Item Específico
                                    </label>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setFilterCategory('ALL')}
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                                                filterCategory === 'ALL'
                                                    ? 'bg-slate-900 text-white'
                                                    : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            Todos
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFilterCategory('LIVING')}
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                                                filterCategory === 'LIVING'
                                                    ? 'bg-sky-600 text-white'
                                                    : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            Seres Vivos
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFilterCategory('PRODUCT')}
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                                                filterCategory === 'PRODUCT'
                                                    ? 'bg-slate-700 text-white'
                                                    : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            Produtos
                                        </button>
                                    </div>
                                </div>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Ex: Peixe Palhaço, Betta, Ração..."
                                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>

                                {/* Resultados da Busca Dropdown */}
                                {searchQuery.trim().length > 0 && (
                                    <div className="bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                                        {searchResults.length === 0 ? (
                                            <div className="p-3 text-center text-xs text-slate-400">
                                                Nenhum produto encontrado.
                                            </div>
                                        ) : (
                                            searchResults.map((p) => {
                                                const inQueue = queue.some((i) => i.product.id === p.id)
                                                return (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() => handleAddItem(p)}
                                                        className="w-full text-left p-2.5 hover:bg-sky-50 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                                                    >
                                                        <div className="min-w-0">
                                                            <div className="text-xs font-semibold text-slate-800 truncate">
                                                                {p.name}
                                                            </div>
                                                            <div className="text-[10px] text-slate-400 flex items-center gap-2">
                                                                <span>{p.type === 'LIVING' ? 'Ser-vivo' : 'Produto'}</span>
                                                                <span>•</span>
                                                                <span className="font-mono">{p.barcode || 'Sem código'}</span>
                                                            </div>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <div className="text-xs font-bold text-emerald-600 font-mono">
                                                                R$ {Number(p.salePrice || 0).toFixed(2)}
                                                            </div>
                                                            {inQueue ? (
                                                                <span className="text-[9px] text-sky-700 font-semibold bg-sky-100 px-1.5 py-0.2 rounded-sm">
                                                                    Na fila (+1)
                                                                </span>
                                                            ) : (
                                                                <span className="text-[10px] text-sky-600 font-semibold">
                                                                    + Adicionar
                                                                </span>
                                                            )}
                                                        </div>
                                                    </button>
                                                )
                                            })
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Alerta de Itens Sem Código de Barras com Botão para Gerar Automaticamente */}
                            {missingBarcodeItems.length > 0 && (
                                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                                    <div className="flex items-start gap-2">
                                        <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                        <div className="text-xs text-amber-800">
                                            <strong>{missingBarcodeItems.length} item(ns) na fila</strong> ainda não têm
                                            código de barras cadastrado.
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleGenerateMissingBarcodes}
                                        disabled={isGeneratingMissing}
                                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                                    >
                                        <Sparkles className="h-3.5 w-3.5" />
                                        <span>
                                            {isGeneratingMissing
                                                ? 'Gerando códigos GS1...'
                                                : 'Gerar Códigos Internos Automaticamente'}
                                        </span>
                                    </button>
                                </div>
                            )}

                            {/* Bloco 3: Lista da Fila com Controles de Quantidade */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                        <Layers className="h-3.5 w-3.5" />
                                        <span>Itens na Folha ({queue.length})</span>
                                    </span>
                                    {queue.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleClearQueue}
                                            className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                                        >
                                            Limpar Fila
                                        </button>
                                    )}
                                </div>

                                {queue.length === 0 ? (
                                    <div className="p-6 bg-white border border-dashed border-slate-200 rounded-xl text-center space-y-1">
                                        <Tag className="h-6 w-6 text-slate-300 mx-auto" />
                                        <p className="text-xs font-medium text-slate-600">Fila de impressão vazia</p>
                                        <p className="text-[11px] text-slate-400">
                                            Adicione seres vivos ou pesquise produtos acima.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                                        {queue.map(({product, count}) => (
                                            <div
                                                key={product.id}
                                                className="p-2 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between gap-2 text-xs"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="font-semibold text-slate-800 truncate" title={product.name}>
                                                        {product.name}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                                                        {product.barcode ? (
                                                            <span className="font-mono text-slate-500 font-medium">
                                                                {product.barcode}
                                                            </span>
                                                        ) : (
                                                            <span className="text-amber-600 font-semibold">
                                                                (sem código)
                                                            </span>
                                                        )}
                                                        <span>•</span>
                                                        <span className="text-emerald-600 font-mono font-bold">
                                                            R$ {Number(product.salePrice || 0).toFixed(2)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Stepper de Quantidade */}
                                                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateCount(product.id, -1)}
                                                        className="h-6 w-6 rounded-md bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                                                        title="Diminuir cópias"
                                                    >
                                                        <Minus className="h-3 w-3" />
                                                    </button>
                                                    <span className="w-6 text-center font-bold text-xs text-slate-800">
                                                        {count}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateCount(product.id, 1)}
                                                        className="h-6 w-6 rounded-md bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                                                        title="Aumentar cópias"
                                                    >
                                                        <Plus className="h-3 w-3" />
                                                    </button>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveItem(product.id)}
                                                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                                    title="Remover"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Bloco 4: Configuração do Modelo de Impressão */}
                            <div className="space-y-3 pt-3 border-t border-slate-200">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                    <Settings2 className="h-3.5 w-3.5" />
                                    <span>Modelo de Impressão</span>
                                </span>

                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setLayoutMode('table_3col')}
                                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                            layoutMode === 'table_3col'
                                                ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-200 text-sky-900'
                                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                                        }`}
                                    >
                                        <div className="font-bold text-xs">Tabela Balcão (3 Col)</div>
                                        <div className="text-[10px] text-slate-500 mt-0.5">
                                            Ideal para prancheta ou vidro do caixa
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setLayoutMode('table_2col')}
                                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                            layoutMode === 'table_2col'
                                                ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-200 text-sky-900'
                                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                                        }`}
                                    >
                                        <div className="font-bold text-xs">Tabela Balcão (2 Col)</div>
                                        <div className="text-[10px] text-slate-500 mt-0.5">
                                            Cartões largos com barras maiores
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setLayoutMode('labels_3x10')}
                                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                            layoutMode === 'labels_3x10'
                                                ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-200 text-sky-900'
                                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                                        }`}
                                    >
                                        <div className="font-bold text-xs">Etiquetas Adesivas (3x10)</div>
                                        <div className="text-[10px] text-slate-500 mt-0.5">
                                            Folhas destacáveis Pimaco (30/folha)
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setLayoutMode('tank_cards')}
                                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                            layoutMode === 'tank_cards'
                                                ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-200 text-sky-900'
                                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                                        }`}
                                    >
                                        <div className="font-bold text-xs">Fichas de Aquário</div>
                                        <div className="text-[10px] text-slate-500 mt-0.5">
                                            Mini cartões para recorte e vidro
                                        </div>
                                    </button>
                                </div>

                                {/* Opções de Exibição */}
                                <div className="space-y-2 pt-1 text-xs text-slate-700">
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={showPrice}
                                            onChange={(e) => setShowPrice(e.target.checked)}
                                            className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                        />
                                        <span>Exibir Preço de Venda (R$)</span>
                                    </label>

                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={showSubCategory}
                                            onChange={(e) => setShowSubCategory(e.target.checked)}
                                            className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                        />
                                        <span>Exibir Subcategoria / Espécie</span>
                                    </label>

                                    <div className="space-y-1">
                                        <label className="flex items-center gap-2 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={showStoreBrand}
                                                onChange={(e) => setShowStoreBrand(e.target.checked)}
                                                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                            />
                                            <span>Exibir Cabeçalho da Loja</span>
                                        </label>
                                        {showStoreBrand && (
                                            <input
                                                type="text"
                                                value={storeTitle}
                                                onChange={(e) => setStoreTitle(e.target.value.toUpperCase())}
                                                placeholder="Nome da loja (Ex: BAMBA AQUA)"
                                                className="w-full mt-1 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-sky-500 font-bold uppercase text-slate-800"
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Painel Direito: Pré-visualização da Folha A4 */}
                    <div className="flex-1 bg-slate-200/60 p-4 sm:p-6 overflow-y-auto flex flex-col items-center">
                        <div className="w-full max-w-4xl flex items-center justify-between pb-3 text-xs text-slate-600">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-800">Pré-visualização A4:</span>
                                <span className="bg-white px-2 py-0.5 rounded-full border border-slate-200 font-medium">
                                    {totalLabelsCount} {totalLabelsCount === 1 ? 'item' : 'itens'} no total
                                </span>
                            </div>
                            <span className="text-[11px] text-slate-500">
                                O layout abaixo reflete exatamente o que sairá na impressora.
                            </span>
                        </div>

                        {/* Lista de Folhas A4 Pré-visualizadas em Tela */}
                        {pages.length === 0 ? (
                            <div className="py-24 text-center space-y-2 text-slate-400">
                                <Barcode className="h-12 w-12 mx-auto stroke-1" />
                                <p className="text-sm font-medium">Nenhum produto selecionado para impressão</p>
                                <p className="text-xs">
                                    Adicione itens no painel lateral esquerdo para visualizar as folhas de códigos.
                                </p>
                            </div>
                        ) : (
                            <div className="w-full max-w-[210mm] space-y-6 my-2">
                                {pages.map((pageItems, pageIdx) => (
                                    <div
                                        key={`screen-page-${pageIdx}`}
                                        className="bg-white p-6 shadow-xl border border-slate-300 rounded-sm text-slate-900 text-xs min-h-[297mm] flex flex-col justify-between"
                                        style={{boxSizing: 'border-box'}}
                                    >
                                        <div>
                                            {showStoreBrand && layoutMode !== 'labels_3x10' && (
                                                <div className="mb-4 pb-2 border-b-2 border-slate-900 flex items-center justify-between">
                                                    <div>
                                                        <h1 className="text-base font-black tracking-wider uppercase">
                                                            {storeTitle} • TABELA DE BIPAGEM RÁPIDA
                                                        </h1>
                                                        <p className="text-[10px] text-slate-600">
                                                            Consulte e bipe diretamente no balcão de vendas • Gerado em{' '}
                                                            {new Date().toLocaleDateString('pt-BR')}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-[10px] font-mono bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-sm font-semibold">
                                                            FOLHA {pageIdx + 1} DE {pages.length}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                            {renderPageCards(pageItems)}
                                        </div>

                                        <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between font-mono">
                                            <span>Bamba Aqua • Sistema de Gestão</span>
                                            <span>Folha {pageIdx + 1} de {pages.length} ({expandedCards.length} itens)</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Portal de Impressão Direta no Body (Renderizado fora da tela para cálculos SVG síncronos) */}
            {createPortal(
                <div id="barcode-print-portal">
                    <style>{`
                        @media print {
                            @page {
                                size: A4 portrait;
                                margin: 8mm 6mm 8mm 6mm;
                            }
                            html, body {
                                background: #ffffff !important;
                                color: #000000 !important;
                                margin: 0 !important;
                                padding: 0 !important;
                                width: 100% !important;
                                -webkit-print-color-adjust: exact !important;
                                print-color-adjust: exact !important;
                            }
                            #root, .fixed:not(#barcode-print-portal) {
                                display: none !important;
                            }
                            #barcode-print-portal {
                                position: static !important;
                                left: 0 !important;
                                top: 0 !important;
                                width: 100% !important;
                                margin: 0 !important;
                                padding: 0 !important;
                                background: #ffffff !important;
                                display: block !important;
                                visibility: visible !important;
                                opacity: 1 !important;
                                z-index: auto !important;
                            }
                            .barcode-print-page {
                                display: flex !important;
                                flex-direction: column !important;
                                justify-content: space-between !important;
                                box-sizing: border-box !important;
                                width: 100% !important;
                                height: 275mm !important;
                                max-height: 275mm !important;
                                page-break-after: always !important;
                                break-after: page !important;
                                page-break-inside: avoid !important;
                                break-inside: avoid !important;
                                overflow: hidden !important;
                                padding: 0 !important;
                            }
                            .barcode-print-page:last-child {
                                page-break-after: auto !important;
                                break-after: auto !important;
                            }
                            .barcode-print-card {
                                page-break-inside: avoid !important;
                                break-inside: avoid !important;
                            }
                        }
                        @media screen {
                            #barcode-print-portal {
                                position: fixed !important;
                                left: -99999px !important;
                                top: 0 !important;
                                width: 210mm !important;
                                opacity: 0 !important;
                                pointer-events: none !important;
                                z-index: -9999 !important;
                            }
                        }
                    `}</style>

                    {pages.map((pageItems, pageIdx) => (
                        <div
                            key={`portal-page-${pageIdx}`}
                            className="barcode-print-page"
                        >
                            <div>
                                {showStoreBrand && layoutMode !== 'labels_3x10' && (
                                    <div className="mb-3 pb-1.5 border-b-2 border-slate-900 flex items-center justify-between">
                                        <div>
                                            <h1 className="text-[14px] font-black tracking-wider uppercase text-slate-900 leading-none">
                                                {storeTitle} • TABELA DE BIPAGEM RÁPIDA
                                            </h1>
                                            <p className="text-[9px] text-slate-500 mt-0.5">
                                                Consulte e bipe no balcão de vendas • Gerado em {new Date().toLocaleDateString('pt-BR')}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[9px] font-mono bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-sm font-bold text-slate-700">
                                                PÁGINA {pageIdx + 1} DE {pages.length} ({expandedCards.length} ITENS)
                                            </span>
                                        </div>
                                    </div>
                                )}
                                {renderPageCards(pageItems)}
                            </div>

                            <div className="pt-2 border-t border-slate-200 text-[9px] text-slate-400 flex items-center justify-between font-mono">
                                <span>Bamba Aqua • Sistema Integrado de Gestão & Balcão</span>
                                <span>Folha {pageIdx + 1} de {pages.length}</span>
                            </div>
                        </div>
                    ))}
                </div>,
                document.body
            )}
        </div>
    )
}
