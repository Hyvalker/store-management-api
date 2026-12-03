import {useState, useRef, useEffect} from 'react'
import type {SubmitEvent, KeyboardEvent} from 'react'
import {
    PlusCircle,
    CheckCircle2,
    AlertCircle,
    Percent,
    DollarSign,
    Layers,
    Sparkles,
    Check,
    Upload,
    Image as ImageIcon,
    Trash2,
    Camera
} from 'lucide-react'
import {createProduct, uploadProductImage, generateInternalBarcode} from '../../services/productService'
import {createSystemNote} from '../../services/systemNoteService'
import type {CreateProductRequest, ProductType, SubCategory} from '../../types/product'
import {searchMasterSpecies, type MasterSpecies} from '../../data/speciesMasterCatalog'
import {getSubCategoryLabel, getAnimalImage} from '../../utils/animalImages'
import {useAuth} from '../../contexts/AuthContext'
import {useToast} from '../../contexts/ToastContext'
import {compressImage} from '../../utils/imageCompressor'

interface ProductFormProps {
    onSuccess?: () => void
}

function ProductForm({onSuccess}: ProductFormProps) {
    const {operator} = useAuth()
    const {toast} = useToast()
    const [name, setName] = useState('')
    const [type, setType] = useState<ProductType>('PRODUCT')
    const [subCategory, setSubCategory] = useState<SubCategory | ''>('')
    const [quantity, setQuantity] = useState('')
    const [costPrice, setCostPrice] = useState('')
    const [salePrice, setSalePrice] = useState('')
    const [profitMargin, setProfitMargin] = useState('')
    const [barcode, setBarcode] = useState('')
    const [generatingBarcode, setGeneratingBarcode] = useState(false)

    async function handleGenerateBarcode() {
        setGeneratingBarcode(true)
        try {
            const code = await generateInternalBarcode()
            setBarcode(code)
            toast.info(`Código interno gerado: ${code}`, 'Código de Barras')
        } catch {
            toast.error('Não foi possível gerar código automático.', 'Erro')
        } finally {
            setGeneratingBarcode(false)
        }
    }
    const [customImageSlug, setCustomImageSlug] = useState('')
    const [customImagePreview, setCustomImagePreview] = useState<string | null>(null)
    const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
    const [requestMissingPhoto, setRequestMissingPhoto] = useState(false)
    const [missingPhotoNote, setMissingPhotoNote] = useState('')

    // Catálogo Mestre e Autocomplete
    const [speciesSuggestions, setSpeciesSuggestions] = useState<MasterSpecies[]>([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [selectedSpecies, setSelectedSpecies] = useState<MasterSpecies | null>(null)
    const [highlightedIndex, setHighlightedIndex] = useState(0)
    const suggestionsRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        function handleClickOutside(evt: MouseEvent) {
            if (suggestionsRef.current && !suggestionsRef.current.contains(evt.target as Node)) {
                setShowSuggestions(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    function handleNameChange(val: string) {
        setName(val)
        if (selectedSpecies && val !== selectedSpecies.name) {
            setSelectedSpecies(null)
        }
        if (val.trim().length >= 2) {
            const results = searchMasterSpecies(val, 8)
            setSpeciesSuggestions(results)
            setShowSuggestions(results.length > 0)
            setHighlightedIndex(0)
        } else {
            setSpeciesSuggestions([])
            setShowSuggestions(false)
        }
    }

    function handleSelectSpecies(sp: MasterSpecies) {
        setName(sp.name)
        setType('LIVING')
        setSubCategory(sp.subCategory)
        setSelectedSpecies(sp)
        setShowSuggestions(false)
        toast.info(
            `Espécie selecionada: ${sp.commonName} (${getSubCategoryLabel(sp.subCategory)})`,
            'Catálogo Mestre'
        )
    }

    function handleTypeChange(newType: ProductType) {
        setType(newType)
        setSubCategory('')
        if (newType === 'PRODUCT') {
            setSelectedSpecies(null)
        }
    }

    function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (!showSuggestions || speciesSuggestions.length === 0) return

        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setHighlightedIndex((prev) => (prev + 1) % speciesSuggestions.length)
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHighlightedIndex(
                (prev) => (prev - 1 + speciesSuggestions.length) % speciesSuggestions.length
            )
        } else if (e.key === 'Enter') {
            if (showSuggestions && speciesSuggestions[highlightedIndex]) {
                e.preventDefault()
                handleSelectSpecies(speciesSuggestions[highlightedIndex])
            }
        } else if (e.key === 'Escape') {
            setShowSuggestions(false)
        }
    }

    const [lastEditedPriceField, setLastEditedPriceField] = useState<
        'salePrice' | 'profitMargin' | null
    >(null)

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()

        setLoading(true)
        setError(null)
        setSuccess(false)

        try {
            // Respeita estritamente a decisão manual de tipo e subcategoria do lojista.
            // Se o tipo for PRODUCT, nunca busca automaticamente no catálogo de seres vivos.
            const matchedSpecies =
                type === 'LIVING'
                    ? selectedSpecies || searchMasterSpecies(name.trim(), 1)[0]
                    : null
            const resolvedType: ProductType = type
            const resolvedSubCategory: SubCategory | undefined =
                subCategory !== ''
                    ? subCategory
                    : type === 'LIVING'
                    ? matchedSpecies?.subCategory
                    : undefined
            const resolvedImageSlug =
                customImageSlug.trim() ||
                (type === 'LIVING' ? matchedSpecies?.imageSlug : undefined)

            const data: CreateProductRequest = {
                name: name.trim(),
                type: resolvedType,
                quantity: Number(quantity),
                costPrice: Number(costPrice),
                barcode: barcode.trim() || null,
                subCategory: resolvedSubCategory,
                imageSlug: resolvedImageSlug,
            }

            const cost = Number(costPrice)
            if (cost === 0) {
                // Para custo zero o backend exige apenas preço de venda
                data.salePrice = Number(salePrice || 0)
            } else if (lastEditedPriceField === 'salePrice' && salePrice !== '' && Number(salePrice) >= 0) {
                data.salePrice = Number(salePrice)
            } else if (profitMargin !== '' && Number(profitMargin) >= 0) {
                data.profitMargin = Number(profitMargin)
            } else if (salePrice !== '' && Number(salePrice) >= 0) {
                data.salePrice = Number(salePrice)
            }

            const createdProduct = await createProduct(data)

            if (selectedImageFile) {
                try {
                    await uploadProductImage(createdProduct.id, selectedImageFile)
                } catch (uploadErr) {
                    console.error('Falha ao enviar imagem customizada:', uploadErr)
                    toast.error('Produto criado, mas houve falha ao enviar a foto. Edite o produto para tentar novamente.', 'Aviso de Foto')
                }
            } else if (requestMissingPhoto) {
                try {
                    await createSystemNote({
                        type: 'MISSING_PHOTO',
                        title: `Foto pendente: ${createdProduct.name}`,
                        content: missingPhotoNote.trim() || 'Foto solicitada durante o cadastro de novo produto.',
                        productId: createdProduct.id,
                        productName: createdProduct.name,
                        authorName: operator?.name || 'Operador',
                    })
                    toast.info('Solicitação de foto registrada no quadro de anotações.', 'Foto Solicitada')
                } catch (noteErr) {
                    console.error('Falha ao registrar solicitação de foto:', noteErr)
                }
            }

            setSuccess(true)
            toast.success(`"${data.name}" cadastrado com sucesso no catálogo!`, 'Novo Produto')

            setName('')
            setType('PRODUCT')
            setSubCategory('')
            setSelectedSpecies(null)
            setSpeciesSuggestions([])
            setShowSuggestions(false)
            setQuantity('')
            setCostPrice('')
            setSalePrice('')
            setProfitMargin('')
            setBarcode('')
            setCustomImageSlug('')
            setCustomImagePreview(null)
            setSelectedImageFile(null)
            setRequestMissingPhoto(false)
            setMissingPhotoNote('')
            setLastEditedPriceField(null)

            if (onSuccess) {
                onSuccess()
            }
        } catch (err: unknown) {
            console.error(err)
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const backendMsg = data?.message || data?.error || null
            const errorMsg =
                backendMsg ||
                'Não foi possível cadastrar o produto. Verifique se o nome já existe no catálogo.'
            setError(errorMsg)
            toast.error(errorMsg, 'Erro no Cadastro')
        } finally {
            setLoading(false)
        }
    }

    function handleCostPriceChange(value: string) {
        setCostPrice(value)
        const cost = Number(value)
        if (value === '' || isNaN(cost) || cost <= 0) return

        if (lastEditedPriceField === 'salePrice' && salePrice !== '') {
            const sale = Number(salePrice)
            if (!isNaN(sale) && sale >= 0) {
                const margin = ((sale - cost) / cost) * 100
                setProfitMargin(margin.toFixed(2))
            }
        } else if (lastEditedPriceField === 'profitMargin' && profitMargin !== '') {
            const margin = Number(profitMargin)
            if (!isNaN(margin) && margin >= 0) {
                const sale = cost * (1 + margin / 100)
                setSalePrice(sale.toFixed(2))
            }
        }
    }

    function handleSalePriceChange(value: string) {
        setSalePrice(value)
        setLastEditedPriceField('salePrice')

        const cost = Number(costPrice)
        const sale = Number(value)
        if (costPrice === '' || isNaN(cost) || cost <= 0 || value === '' || isNaN(sale) || sale < 0) return

        const margin = ((sale - cost) / cost) * 100
        setProfitMargin(margin.toFixed(2))
    }

    function handleProfitMarginChange(value: string) {
        setProfitMargin(value)
        setLastEditedPriceField('profitMargin')

        const cost = Number(costPrice)
        const margin = Number(value)
        if (costPrice === '' || isNaN(cost) || cost <= 0 || value === '' || isNaN(margin) || margin < 0) return

        const sale = cost * (1 + margin / 100)
        setSalePrice(sale.toFixed(2))
    }

    async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return

        if (!file.type.startsWith('image/')) {
            toast.error('O arquivo selecionado deve ser uma imagem válida (JPG, PNG, WEBP).', 'Arquivo Inválido')
            return
        }

        try {
            // Compressão e redimensionamento automático para catálogo (~250KB)
            const optimizedFile = await compressImage(file)
            setSelectedImageFile(optimizedFile)

            const reader = new FileReader()
            reader.onload = (event) => {
                const dataUrl = event.target?.result as string
                setCustomImagePreview(dataUrl)
                toast.success('Foto carregada e otimizada para o novo item!', 'Curadoria de Imagem')
            }
            reader.readAsDataURL(optimizedFile)
        } catch {
            setSelectedImageFile(file)
        }
    }

    function handleRemovePhoto() {
        setSelectedImageFile(null)
        setCustomImageSlug('')
        setCustomImagePreview(null)
    }

    const calculatedProfitReais =
        costPrice && salePrice && Number(salePrice) > Number(costPrice)
            ? (Number(salePrice) - Number(costPrice)).toFixed(2)
            : null

    const hasAssociatedPhoto = Boolean(
        customImagePreview ||
        selectedImageFile ||
        customImageSlug ||
        (selectedSpecies?.imageSlug && getAnimalImage({name, imageSlug: selectedSpecies.imageSlug})) ||
        (name.trim().length >= 2 && getAnimalImage({name}))
    )

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs max-w-4xl">
            <div className="flex items-center gap-3 mb-6">
                <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <PlusCircle className="h-5 w-5" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900">
                        Novo Produto no Catálogo
                    </h2>
                    <p className="text-xs text-slate-500">
                        Use este formulário para adicionar itens ou seres vivos que ainda não existiam na loja.
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Bloco 1: Identificação */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2 relative" ref={suggestionsRef}>
                        <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="new-name" className="block text-xs font-semibold text-slate-700">
                                Nome Completo do Item <span className="text-rose-500">*</span>
                            </label>
                            <span className="text-[10px] text-slate-600 flex items-center gap-1 font-medium">
                                <Sparkles className="h-3 w-3 text-amber-500" />
                                Sugestões do Catálogo Mestre ativas
                            </span>
                        </div>

                        <div className="relative">
                            <input
                                id="new-name"
                                type="text"
                                required
                                value={name}
                                onChange={(e) => handleNameChange(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onFocus={() => {
                                    if (name.trim().length >= 2 && speciesSuggestions.length > 0) {
                                        setShowSuggestions(true)
                                    }
                                }}
                                placeholder="Digite para buscar ex.: 'Storm Black', 'Discus', 'Zoanthus', 'Ração'..."
                                autoComplete="off"
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-medium placeholder:text-slate-400"
                            />

                            {/* Dropdown de Autocomplete */}
                            {showSuggestions && speciesSuggestions.length > 0 && (
                                <div className="absolute z-50 left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-72 overflow-y-auto">
                                    <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                                        <span>Sugestões da Base de Espécies</span>
                                        <span>Pressione Enter para selecionar</span>
                                    </div>
                                    <div className="divide-y divide-slate-50">
                                        {speciesSuggestions.map((sp, idx) => (
                                            <button
                                                key={sp.id}
                                                type="button"
                                                onClick={() => handleSelectSpecies(sp)}
                                                onMouseEnter={() => setHighlightedIndex(idx)}
                                                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between transition-colors ${
                                                    idx === highlightedIndex
                                                        ? 'bg-amber-500/10 text-slate-900'
                                                        : 'hover:bg-slate-50 text-slate-700'
                                                }`}
                                            >
                                                <div className="flex flex-col pr-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-bold text-slate-900">
                                                            {sp.commonName}
                                                        </span>
                                                        <span className="text-[11px] italic text-slate-500">
                                                            ({sp.scientificName})
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                                                        <span>{sp.familyGroup} • {sp.section}</span>
                                                        {sp.synonyms && sp.synonyms.length > 0 && (
                                                            <span className="text-slate-400 italic">
                                                                (ou: {sp.synonyms.slice(0, 2).join(', ')})
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/60">
                                                    {getSubCategoryLabel(sp.subCategory)}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Badge de Reconhecimento */}
                        {selectedSpecies && (
                            <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-800">
                                <div className="flex items-center gap-2">
                                    <Check className="h-4 w-4 text-emerald-600" />
                                    <span>
                                        <strong>Espécie Oficial Reconhecida:</strong> {selectedSpecies.commonName} •{' '}
                                        {getSubCategoryLabel(selectedSpecies.subCategory)}
                                    </span>
                                </div>
                                <span className="text-[11px] text-emerald-700 font-mono">
                                    Imagem: {selectedSpecies.imageSlug}
                                </span>
                            </div>
                        )}
                    </div>

                    <div>
                        <label htmlFor="new-type" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Classificação / Tipo <span className="text-rose-500">*</span>
                        </label>
                        <select
                            id="new-type"
                            value={type}
                            onChange={(e) => handleTypeChange(e.target.value as ProductType)}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-medium"
                        >
                            <option value="PRODUCT">Produto (Ração, Equipamento, Sal)</option>
                            <option value="LIVING">Ser-vivo (Peixe, Coral, Invertebrado)</option>
                        </select>
                    </div>
                </div>

                {/* Bloco 2: Subcategoria, Código e Quantidade Inicial */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label htmlFor="new-subcategory" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Subcategoria (Opcional / Automática)
                        </label>
                        <select
                            id="new-subcategory"
                            value={subCategory}
                            onChange={(e) => setSubCategory(e.target.value as SubCategory | '')}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-medium"
                        >
                            <option value="">Automática pelo Nome</option>
                            {type === 'LIVING' ? (
                                <>
                                    <option value="CORAL">Corais & Anêmonas</option>
                                    <option value="MARINE_FISH">Peixes Marinhos</option>
                                    <option value="FRESHWATER_FISH">Peixes de Água Doce</option>
                                    <option value="MARINE_INVERTEBRATE">Invertebrados Marinhos</option>
                                    <option value="FRESHWATER_INVERTEBRATE">Invertebrados de Água Doce</option>
                                    <option value="PLANT">Plantas Aquáticas</option>
                                    <option value="OTHER_LIVING">Outros Seres Vivos</option>
                                </>
                            ) : (
                                <>
                                    <option value="EQUIPMENT">Equipamentos</option>
                                    <option value="SUPPLY">Suprimentos & Alimentos</option>
                                    <option value="OTHER_PRODUCT">Outros Produtos</option>
                                </>
                            )}
                        </select>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="new-barcode" className="block text-xs font-semibold text-slate-700">
                                Código de Barras (Opcional)
                            </label>
                            <button
                                type="button"
                                onClick={handleGenerateBarcode}
                                disabled={generatingBarcode}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 disabled:opacity-50 cursor-pointer"
                                title="Gerar código interno EAN-13 no padrão GS1 (prefixo 20) com dígito verificador"
                            >
                                <Sparkles className="h-3 w-3" />
                                <span>{generatingBarcode ? 'Gerando...' : 'Gerar Código Interno'}</span>
                            </button>
                        </div>
                        <input
                            id="new-barcode"
                            type="text"
                            value={barcode}
                            onChange={(e) => setBarcode(e.target.value)}
                            placeholder="Deixe em branco para gerar automaticamente ao salvar"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-mono placeholder:text-slate-400"
                        />
                        <span className="text-[11px] text-slate-400 mt-1 block">
                            Se deixar em branco, o sistema gera automaticamente um código EAN-13 interno exclusivo (sem colisão com produtos comerciais).
                        </span>
                    </div>

                    <div>
                        <label htmlFor="new-quantity" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Quantidade Inicial em Estoque <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="new-quantity"
                            type="number"
                            min="0"
                            required
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder="Ex: 15"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-semibold"
                        />
                    </div>
                </div>

                {/* Bloco 3: Preços e Margem (Card Financeiro) */}
                <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        <Layers className="h-4 w-4 text-sky-600" />
                        <span>Precificação & Margem de Lucro</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="new-cost" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Preço de Custo Unitário <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                                    R$
                                </span>
                                <input
                                    id="new-cost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    required
                                    value={costPrice}
                                    onChange={(e) => handleCostPriceChange(e.target.value)}
                                    placeholder="0,00"
                                    className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-semibold"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="new-margin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Margem de Lucro Desejada (%)
                            </label>
                            <div className="relative">
                                <input
                                    id="new-margin"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={profitMargin}
                                    onChange={(e) => handleProfitMarginChange(e.target.value)}
                                    placeholder="Ex: 85"
                                    className="w-full px-3.5 py-2.5 pr-8 bg-white border border-slate-300 rounded-xl text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-semibold"
                                />
                                <Percent className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="new-sale" className="block text-xs font-bold text-sky-700 mb-1.5">
                                Preço Final de Venda
                            </label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-sky-700">
                                    R$
                                </span>
                                <input
                                    id="new-sale"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={salePrice}
                                    onChange={(e) => handleSalePriceChange(e.target.value)}
                                    placeholder="0,00"
                                    className="w-full pl-9 pr-3.5 py-2.5 bg-sky-50/50 border-2 border-sky-500 rounded-xl text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-100 transition-all font-bold text-slate-900"
                                />
                            </div>
                        </div>
                    </div>

                    {calculatedProfitReais && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200/80 rounded-xl flex items-center justify-between text-xs text-emerald-900">
                            <span className="flex items-center gap-1.5 font-medium">
                                <DollarSign className="h-4 w-4 text-emerald-700" />
                                Lucro Bruto Estimado por Unidade:
                            </span>
                            <span className="font-bold text-sm text-emerald-900">
                                R$ {calculatedProfitReais} ({profitMargin}%)
                            </span>
                        </div>
                    )}
                </div>

                {/* Bloco 4: Foto do Produto & Curadoria Visual */}
                <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                            <ImageIcon className="h-4 w-4 text-sky-600" />
                            <span>Foto do Produto (Opcional / Curadoria)</span>
                        </span>
                        <span className="text-[10px] text-slate-500 font-normal">
                            Autonomia do Operador
                        </span>
                    </div>

                    <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-slate-200">
                        <div className="h-16 w-20 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-slate-800 flex items-center justify-center">
                            {customImagePreview || (selectedSpecies?.imageSlug && getAnimalImage({name, imageSlug: selectedSpecies.imageSlug})) ? (
                                <img
                                    src={customImagePreview || getAnimalImage({name, imageSlug: selectedSpecies?.imageSlug}) || ''}
                                    alt={name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="text-center p-1 text-[10px] text-slate-400">
                                    Card padrão
                                </div>
                            )}
                        </div>

                        <div className="flex-1 space-y-1.5">
                            <div className="text-xs text-slate-600">
                                {selectedImageFile ? (
                                    <span>Nova foto selecionada: <code className="font-mono text-[11px] text-slate-800 bg-slate-50 px-1 py-0.5 rounded-md border border-slate-200">{selectedImageFile.name}</code></span>
                                ) : customImageSlug ? (
                                    <span>Foto personalizada: <code className="font-mono text-[11px] text-slate-800 bg-slate-50 px-1 py-0.5 rounded-md border border-slate-200">{customImageSlug}</code></span>
                                ) : selectedSpecies?.imageSlug ? (
                                    <span>Foto do Catálogo Mestre vinculada automaticamente.</span>
                                ) : (
                                    <span className="text-slate-400 italic">Nenhuma foto (renderiza card visual elegante com ícone).</span>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handlePhotoUpload}
                                    className="hidden"
                                    id="new-photo-upload"
                                />
                                <label
                                    htmlFor="new-photo-upload"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                                >
                                    <Upload className="h-3.5 w-3.5 text-sky-600" />
                                    <span>Subir Foto</span>
                                </label>

                                {(selectedImageFile || customImagePreview || customImageSlug) && (
                                    <button
                                        type="button"
                                        onClick={handleRemovePhoto}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        <span>Remover</span>
                                    </button>
                                )}
                            </div>

                            {/* Botão de Solicitar Foto - Exibido EXCLUSIVAMENTE ao cadastrar produto novo sem foto associada */}
                            {!hasAssociatedPhoto && (
                                <div className="pt-2 border-t border-slate-100 space-y-2">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setRequestMissingPhoto(!requestMissingPhoto)}
                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                                requestMissingPhoto
                                                    ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-xs'
                                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                                            }`}
                                        >
                                            <Camera className="h-3.5 w-3.5 text-amber-600" />
                                            <span>
                                                {requestMissingPhoto
                                                    ? '✓ Foto Marcada para Solicitação'
                                                    : 'Solicitar Foto deste Produto'}
                                            </span>
                                        </button>
                                        {requestMissingPhoto && (
                                            <span className="text-[11px] text-amber-700 font-medium">
                                                Será adicionada ao quadro de Anotações & Sugestões
                                            </span>
                                        )}
                                    </div>

                                    {requestMissingPhoto && (
                                        <input
                                            type="text"
                                            value={missingPhotoNote}
                                            onChange={(e) => setMissingPhotoNote(e.target.value)}
                                            placeholder="Observação da foto (opcional, ex: Morfo verde, foto em alta resolução...)"
                                            className="w-full px-2.5 py-1.5 text-xs bg-amber-50/50 border border-amber-200 rounded-lg text-slate-800 placeholder:text-amber-400 focus:outline-hidden focus:border-amber-400 font-medium"
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {success && (
                    <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-medium">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Produto cadastrado com sucesso no catálogo!</span>
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50"
                    >
                        <PlusCircle className="h-4 w-4" />
                        <span>{loading ? 'Cadastrando...' : 'Cadastrar Produto no Catálogo'}</span>
                    </button>
                </div>
            </form>
        </div>
    )
}

export default ProductForm