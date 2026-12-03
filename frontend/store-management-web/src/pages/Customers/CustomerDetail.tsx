import {useState, useEffect, useCallback} from 'react'
import type {FormEvent} from 'react'
import {useParams, useNavigate} from 'react-router-dom'
import {Fish, Plus, Activity, BookOpen, AlertCircle} from 'lucide-react'
import {getUser} from '../../services/userService'
import {useAuth} from '../../contexts/AuthContext'
import {
    getAquariumsByUser,
    createAquarium,
    updateAquarium,
    deleteAquarium,
    getWaterTests,
    createWaterTest,
    updateWaterTest,
    deleteWaterTest,
    getAquariumNotes,
    createAquariumNote,
    updateAquariumNote,
    deleteAquariumNote
} from '../../services/aquariumService'
import {getOrdersByCustomer, cancelOrder} from '../../services/orderService'
import {getProducts} from '../../services/productService'
import {getPaymentDiscounts, fetchPaymentDiscounts, type PaymentDiscountSettings} from '../../services/settingsService'
import {evaluateParameter, fetchWaterParameterRules, type WaterParameterKey} from '../../services/waterParameterRulesService'
import {useToast} from '../../contexts/ToastContext'

import type {User} from '../../types/user'
import type {Product} from '../../types/product'
import type {
    Aquarium,
    CreateAquariumRequest,
    WaterParameterTest,
    CreateWaterParameterTestRequest,
    AquariumType,
    AquariumNote,
    CreateAquariumNoteRequest
} from '../../types/aquarium'
import type {OrderResponse} from '../../types/order'

// Subcomponents
import {CustomerHeader} from './components/CustomerHeader'
import {CustomerAquariumSelector} from './components/CustomerAquariumSelector'
import {CustomerWaterTestsTab} from './components/CustomerWaterTestsTab'
import {CustomerAquariumNotesTab} from './components/CustomerAquariumNotesTab'
import {CustomerOrdersSection} from './components/CustomerOrdersSection'
import {CustomerAquariumModal} from './components/CustomerAquariumModal'
import {CustomerWaterTestModal} from './components/CustomerWaterTestModal'
import {CustomerAquariumNoteModal} from './components/CustomerAquariumNoteModal'
import {CustomerOrderDetailModal} from './components/CustomerOrderDetailModal'
import PayPendingOrderModal from '../../components/orders/PayPendingOrderModal'
import {BallingCalculatorModal} from '../../components/aquarium/BallingCalculatorModal'

function CustomerDetail() {
    const {toast} = useToast()
    const {id} = useParams<{id: string}>()
    const navigate = useNavigate()
    const customerId = Number(id)

    const {operator, isAdmin} = useAuth()

    // Data States
    const [customer, setCustomer] = useState<User | null>(null)
    const [aquariums, setAquariums] = useState<Aquarium[]>([])
    const [selectedAquarium, setSelectedAquarium] = useState<Aquarium | null>(null)
    const [activeTab, setActiveTab] = useState<'parameters' | 'notes'>('parameters')
    const [tests, setTests] = useState<WaterParameterTest[]>([])
    const [notes, setNotes] = useState<AquariumNote[]>([])
    const [loadingCustomer, setLoadingCustomer] = useState(true)
    const [loadingTests, setLoadingTests] = useState(false)
    const [loadingNotes, setLoadingNotes] = useState(false)
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    // Aquarium Modal State
    const [isAquariumModalOpen, setIsAquariumModalOpen] = useState(false)
    const [editingAquarium, setEditingAquarium] = useState<Aquarium | null>(null)
    const [aqName, setAqName] = useState('')
    const [aqType, setAqType] = useState<AquariumType>('MARINE')
    const [aqVolume, setAqVolume] = useState<string>('')
    const [aqDescription, setAqDescription] = useState('')
    const [submittingAquarium, setSubmittingAquarium] = useState(false)

    // Test Modal State
    const [isTestModalOpen, setIsTestModalOpen] = useState(false)
    const [editingTest, setEditingTest] = useState<WaterParameterTest | null>(null)
    const [testDate, setTestDate] = useState('')
    const [testPh, setTestPh] = useState('')
    const [testAmmonia, setTestAmmonia] = useState('')
    const [testNitrite, setTestNitrite] = useState('')
    const [testNitrate, setTestNitrate] = useState('')
    const [testPhosphate, setTestPhosphate] = useState('')
    const [testKh, setTestKh] = useState('')
    const [testGh, setTestGh] = useState('')
    const [testSalinity, setTestSalinity] = useState('')
    const [testCalcium, setTestCalcium] = useState('')
    const [testMagnesium, setTestMagnesium] = useState('')
    const [testTemperature, setTestTemperature] = useState('')
    const [testSilicate, setTestSilicate] = useState('')
    const [testClientReport, setTestClientReport] = useState('')
    const [testDiagnosisNotes, setTestDiagnosisNotes] = useState('')
    const [submittingTest, setSubmittingTest] = useState(false)
    const [ballingModalTest, setBallingModalTest] = useState<WaterParameterTest | null>(null)

    // General Aquarium Note Modal State
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false)
    const [editingNote, setEditingNote] = useState<AquariumNote | null>(null)
    const [noteDate, setNoteDate] = useState('')
    const [noteTitle, setNoteTitle] = useState('')
    const [noteContent, setNoteContent] = useState('')
    const [submittingNote, setSubmittingNote] = useState(false)

    // Navigation between Aquariums and Orders
    const [activeSection, setActiveSection] = useState<'aquariums' | 'orders'>('aquariums')

    // Customer Orders States
    const [customerOrders, setCustomerOrders] = useState<OrderResponse[]>([])
    const [products, setProducts] = useState<Product[]>([])
    const [loadingOrders, setLoadingOrders] = useState(false)
    const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'PENDING' | 'PAID' | 'CANCELED'>('ALL')
    const [selectedOrderDetails, setSelectedOrderDetails] = useState<OrderResponse | null>(null)
    const [payingOrderTarget, setPayingOrderTarget] = useState<OrderResponse | null>(null)
    const [paymentDiscounts, setPaymentDiscounts] = useState<PaymentDiscountSettings>(getPaymentDiscounts())
    const [cancelingOrderId, setCancelingOrderId] = useState<number | null>(null)

    // WhatsApp / Clipboard Copy states
    const [copiedTestId, setCopiedTestId] = useState<number | null>(null)
    const [copiedNoteId, setCopiedNoteId] = useState<number | null>(null)

    // Helper for notification (local state + floating global toast)
    const notify = useCallback((msg: string, isError: boolean = false) => {
        if (isError) {
            setErrorMessage(msg)
            toast.error(msg)
            setTimeout(() => setErrorMessage(null), 4000)
        } else {
            setFeedbackMessage(msg)
            toast.success(msg)
            setTimeout(() => setFeedbackMessage(null), 4000)
        }
    }, [toast])

    const loadCustomerOrders = useCallback(async () => {
        if (!customerId) return
        setLoadingOrders(true)
        fetchPaymentDiscounts().then(setPaymentDiscounts).catch(() => {})
        fetchWaterParameterRules().catch(() => {})
        getProducts().then(setProducts).catch(() => {})
        try {
            const list = await getOrdersByCustomer(customerId)
            setCustomerOrders(list.sort((a, b) => b.id - a.id))
        } catch {
            notify('Erro ao carregar histórico de pedidos do cliente.', true)
        } finally {
            setLoadingOrders(false)
        }
    }, [customerId, notify])

    useEffect(() => {
        loadCustomerOrders()
    }, [loadCustomerOrders])

    function handleOpenPayCustomerOrder(order: OrderResponse) {
        setPayingOrderTarget(order)
    }

    async function handleCancelCustomerOrder(orderId: number) {
        const confirmed = window.confirm(
            `Deseja realmente cancelar o pedido #${orderId}? Os itens voltarão para o estoque.`
        )
        if (!confirmed) return

        setCancelingOrderId(orderId)
        try {
            const updated = await cancelOrder(orderId)
            toast.info(`Pedido #${orderId} cancelado. Estoque estornado com sucesso.`, 'Pedido Cancelado')
            setCustomerOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
            if (selectedOrderDetails?.id === orderId) {
                setSelectedOrderDetails(updated)
            }
            getProducts().then(setProducts).catch(() => {})
        } catch (err: unknown) {
            const apiError = (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
            const errorMsg = apiError?.message || apiError?.error || 'Não foi possível cancelar o pedido.'
            toast.error(errorMsg, 'Erro ao Cancelar')
        } finally {
            setCancelingOrderId(null)
        }
    }

    const loadCustomerData = useCallback(async () => {
        if (!customerId) return
        setLoadingCustomer(true)
        try {
            const [custData, aqList] = await Promise.all([
                getUser(customerId),
                getAquariumsByUser(customerId)
            ])
            setCustomer(custData)
            setAquariums(aqList)
            setSelectedAquarium(prev => prev || (aqList.length > 0 ? aqList[0] : null))
        } catch {
            notify('Erro ao carregar dados do cliente ou aquários.', true)
        } finally {
            setLoadingCustomer(false)
        }
    }, [customerId, notify])

    useEffect(() => {
        loadCustomerData()
    }, [loadCustomerData])

    const loadTestsForAquarium = useCallback(async (aquariumId: number) => {
        setLoadingTests(true)
        try {
            const data = await getWaterTests(aquariumId)
            setTests(data)
        } catch {
            notify('Erro ao carregar medições do aquário.', true)
        } finally {
            setLoadingTests(false)
        }
    }, [notify])

    const loadNotesForAquarium = useCallback(async (aquariumId: number) => {
        setLoadingNotes(true)
        try {
            const data = await getAquariumNotes(aquariumId)
            setNotes(data)
        } catch {
            notify('Erro ao carregar anotações do aquário.', true)
        } finally {
            setLoadingNotes(false)
        }
    }, [notify])

    useEffect(() => {
        if (selectedAquarium) {
            loadTestsForAquarium(selectedAquarium.id)
            loadNotesForAquarium(selectedAquarium.id)
        } else {
            setTests([])
            setNotes([])
        }
    }, [selectedAquarium, loadTestsForAquarium, loadNotesForAquarium])

    // --- Aquarium CRUD ---
    function openCreateAquariumModal() {
        setEditingAquarium(null)
        setAqName('')
        setAqType('MARINE')
        setAqVolume('')
        setAqDescription('')
        setIsAquariumModalOpen(true)
    }

    function openEditAquariumModal(aq: Aquarium) {
        setEditingAquarium(aq)
        setAqName(aq.name)
        setAqType(aq.type)
        setAqVolume(aq.volumeLiters ? String(aq.volumeLiters) : '')
        setAqDescription(aq.description || '')
        setIsAquariumModalOpen(true)
    }

    async function handleSaveAquarium(e: FormEvent) {
        e.preventDefault()
        if (!aqName.trim()) {
            notify('O nome do aquário é obrigatório.', true)
            return
        }

        setSubmittingAquarium(true)
        try {
            const payload: CreateAquariumRequest = {
                userId: customerId,
                name: aqName.trim(),
                type: aqType,
                volumeLiters: aqVolume ? Number(aqVolume) : undefined,
                description: aqDescription.trim() || undefined
            }

            if (editingAquarium) {
                const updated = await updateAquarium(editingAquarium.id, payload)
                setAquariums((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
                setSelectedAquarium(updated)
                notify('Aquário atualizado com sucesso!')
            } else {
                const created = await createAquarium(payload)
                setAquariums((prev) => [created, ...prev])
                setSelectedAquarium(created)
                notify('Aquário cadastrado com sucesso!')
            }
            setIsAquariumModalOpen(false)
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const backendMsg = data?.message || data?.error || 'Erro ao salvar aquário.'
            notify(backendMsg, true)
        } finally {
            setSubmittingAquarium(false)
        }
    }

    async function handleDeleteAquarium(aqId: number) {
        const confirmed = window.confirm(
            'Deseja realmente excluir este aquário e todas as suas medições de parâmetros?'
        )
        if (!confirmed) return

        try {
            await deleteAquarium(aqId)
            const remaining = aquariums.filter((a) => a.id !== aqId)
            setAquariums(remaining)
            setSelectedAquarium(remaining.length > 0 ? remaining[0] : null)
            notify('Aquário removido com sucesso.')
        } catch {
            notify('Erro ao excluir aquário.', true)
        }
    }

    function formatLocalDateTimePayload(dateStr?: string): string | undefined {
        if (!dateStr) return undefined
        const trimmed = dateStr.trim()
        if (trimmed.length === 16) {
            return `${trimmed}:00`
        }
        if (trimmed.length >= 19) {
            return trimmed.slice(0, 19)
        }
        return trimmed
    }

    // --- Tests CRUD ---
    function openCreateTestModal() {
        setEditingTest(null)
        const now = new Date()
        const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16)

        setTestDate(localIso)
        setTestPh('')
        setTestAmmonia('')
        setTestNitrite('')
        setTestNitrate('')
        setTestPhosphate('')
        setTestKh('')
        setTestGh('')
        setTestSalinity(selectedAquarium?.type === 'MARINE' ? '1.025' : '')
        setTestCalcium('')
        setTestMagnesium('')
        setTestTemperature('25.5')
        setTestSilicate('')
        setTestClientReport('')
        setTestDiagnosisNotes('')
        setIsTestModalOpen(true)
    }

    function openEditTestModal(test: WaterParameterTest) {
        setEditingTest(test)
        const dt = test.testDate ? test.testDate.slice(0, 16) : ''
        setTestDate(dt)
        setTestPh(test.ph !== undefined && test.ph !== null ? String(test.ph) : '')
        setTestAmmonia(test.ammonia !== undefined && test.ammonia !== null ? String(test.ammonia) : '')
        setTestNitrite(test.nitrite !== undefined && test.nitrite !== null ? String(test.nitrite) : '')
        setTestNitrate(test.nitrate !== undefined && test.nitrate !== null ? String(test.nitrate) : '')
        setTestPhosphate(test.phosphate !== undefined && test.phosphate !== null ? String(test.phosphate) : '')
        setTestKh(test.kh !== undefined && test.kh !== null ? String(test.kh) : '')
        setTestGh(test.gh !== undefined && test.gh !== null ? String(test.gh) : '')
        setTestSalinity(test.salinity !== undefined && test.salinity !== null ? String(test.salinity) : '')
        setTestCalcium(test.calcium !== undefined && test.calcium !== null ? String(test.calcium) : '')
        setTestMagnesium(test.magnesium !== undefined && test.magnesium !== null ? String(test.magnesium) : '')
        setTestTemperature(test.temperature !== undefined && test.temperature !== null ? String(test.temperature) : '')
        setTestSilicate(test.silicate !== undefined && test.silicate !== null ? String(test.silicate) : '')
        setTestClientReport(test.clientReport || '')
        setTestDiagnosisNotes(test.diagnosisNotes || '')
        setIsTestModalOpen(true)
    }

    async function handleSaveTest(e: FormEvent) {
        e.preventDefault()
        if (!selectedAquarium) return

        setSubmittingTest(true)
        try {
            const payload: CreateWaterParameterTestRequest = {
                aquariumId: selectedAquarium.id,
                testDate: formatLocalDateTimePayload(testDate),
                ph: testPh ? Number(testPh) : undefined,
                ammonia: testAmmonia ? Number(testAmmonia) : undefined,
                nitrite: testNitrite ? Number(testNitrite) : undefined,
                nitrate: testNitrate ? Number(testNitrate) : undefined,
                phosphate: testPhosphate ? Number(testPhosphate) : undefined,
                kh: testKh ? Number(testKh) : undefined,
                gh: testGh ? Number(testGh) : undefined,
                salinity: testSalinity ? Number(testSalinity) : undefined,
                calcium: testCalcium ? Number(testCalcium) : undefined,
                magnesium: testMagnesium ? Number(testMagnesium) : undefined,
                temperature: testTemperature ? Number(testTemperature) : undefined,
                silicate: testSilicate ? Number(testSilicate) : undefined,
                clientReport: testClientReport.trim() || undefined,
                diagnosisNotes: testDiagnosisNotes.trim() || undefined
            }

            if (editingTest) {
                const updated = await updateWaterTest(editingTest.id, payload)
                setTests((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
                notify('Medição atualizada com sucesso!')
            } else {
                const created = await createWaterTest(selectedAquarium.id, payload)
                setTests((prev) => [created, ...prev])
                setSelectedAquarium((prev) =>
                    prev ? {...prev, testsCount: prev.testsCount + 1} : null
                )
                setAquariums((prev) =>
                    prev.map((a) =>
                        a.id === selectedAquarium.id
                            ? {...a, testsCount: a.testsCount + 1}
                            : a
                    )
                )
                notify('Nova medição registrada com sucesso!')
            }
            setIsTestModalOpen(false)
        } catch {
            notify('Erro ao salvar medição.', true)
        } finally {
            setSubmittingTest(false)
        }
    }

    async function handleDeleteTest(testId: number) {
        const confirmed = window.confirm('Deseja excluir este registro de medição?')
        if (!confirmed) return

        try {
            await deleteWaterTest(testId)
            setTests((prev) => prev.filter((t) => t.id !== testId))
            setSelectedAquarium((prev) =>
                prev ? {...prev, testsCount: Math.max(0, prev.testsCount - 1)} : null
            )
            setAquariums((prev) =>
                prev.map((a) =>
                    a.id === selectedAquarium?.id
                        ? {...a, testsCount: Math.max(0, a.testsCount - 1)}
                        : a
                )
            )
            notify('Medição removida.')
        } catch {
            notify('Erro ao excluir medição.', true)
        }
    }

    async function handleSaveBallingDiagnosis(prescriptionText: string) {
        if (!ballingModalTest || !selectedAquarium) return
        const currentNotes = ballingModalTest.diagnosisNotes ? `${ballingModalTest.diagnosisNotes}\n\n` : ''
        const updatedNotes = `${currentNotes}${prescriptionText}`

        const payload: CreateWaterParameterTestRequest = {
            aquariumId: selectedAquarium.id,
            testDate: formatLocalDateTimePayload(ballingModalTest.testDate),
            ph: ballingModalTest.ph,
            ammonia: ballingModalTest.ammonia,
            nitrite: ballingModalTest.nitrite,
            nitrate: ballingModalTest.nitrate,
            phosphate: ballingModalTest.phosphate,
            kh: ballingModalTest.kh,
            gh: ballingModalTest.gh,
            salinity: ballingModalTest.salinity,
            calcium: ballingModalTest.calcium,
            magnesium: ballingModalTest.magnesium,
            temperature: ballingModalTest.temperature,
            silicate: ballingModalTest.silicate,
            clientReport: ballingModalTest.clientReport,
            diagnosisNotes: updatedNotes
        }

        const updated = await updateWaterTest(ballingModalTest.id, payload)
        setTests((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    }

    // Format & Copy Report to WhatsApp
    function copyReportToClipboard(t: WaterParameterTest) {
        if (!customer || !selectedAquarium) return

        const formattedDate = new Date(t.testDate).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })

        const paramsList: string[] = []
        const addParamLine = (key: WaterParameterKey, label: string, val: number | undefined | null, unit: string) => {
            if (val === undefined || val === null) return
            const evaluation = evaluateParameter(selectedAquarium.type, key, val)
            let statusSuffix = ''
            if (evaluation && evaluation.status !== 'DISABLED') {
                if (evaluation.status === 'IDEAL') {
                    statusSuffix = ' ✅ (Ideal)'
                } else if (evaluation.status === 'WARNING_LOW') {
                    statusSuffix = ` ⚠️ (Abaixo do Ideal • ${evaluation.targetRangeText})`
                } else if (evaluation.status === 'CRITICAL_LOW') {
                    statusSuffix = ` 🚨 (CRÍTICO: Muito Baixo! • ${evaluation.targetRangeText})`
                } else if (evaluation.status === 'WARNING_HIGH') {
                    statusSuffix = ` ⚠️ (Acima do Ideal • ${evaluation.targetRangeText})`
                } else if (evaluation.status === 'CRITICAL_HIGH') {
                    statusSuffix = ` 🚨 (CRÍTICO: Muito Alto! • ${evaluation.targetRangeText})`
                }
            }
            paramsList.push(`• ${label}: ${val}${unit ? ` ${unit}` : ''}${statusSuffix}`)
        }

        addParamLine('ph', 'pH', t.ph, '')
        addParamLine('temperature', 'Temperatura', t.temperature, '°C')
        addParamLine('salinity', 'Salinidade / Densidade', t.salinity, '')
        addParamLine('ammonia', 'Amônia (NH3)', t.ammonia, 'ppm')
        addParamLine('nitrite', 'Nitrito (NO2)', t.nitrite, 'ppm')
        addParamLine('nitrate', 'Nitrato (NO3)', t.nitrate, 'ppm')
        addParamLine('phosphate', 'Fosfato (PO4)', t.phosphate, 'ppm')
        addParamLine('kh', 'Reserva Alcalina (KH)', t.kh, 'dKH')
        addParamLine('gh', 'Dureza (GH)', t.gh, 'dGH')
        addParamLine('calcium', 'Cálcio (Ca)', t.calcium, 'ppm')
        addParamLine('magnesium', 'Magnésio (Mg)', t.magnesium, 'ppm')
        addParamLine('silicate', 'Silicato (SiO2)', t.silicate, 'ppm')

        let text = `🌊 *LAUDO TÉCNICO DE PARÂMETROS - BAMBA AQUA*\n`
        text += `👤 *Cliente:* ${customer.name}\n`
        text += `🐠 *Aquário:* ${selectedAquarium.name} (${selectedAquarium.type === 'MARINE' ? 'Marinho' : 'Água Doce'}${selectedAquarium.volumeLiters ? ` • ${selectedAquarium.volumeLiters}L` : ''})\n`
        text += `📅 *Data do Teste:* ${formattedDate}\n\n`

        if (t.clientReport) {
            text += `📝 *Relato Inicial:* ${t.clientReport}\n\n`
        }

        text += `🧪 *Parâmetros Medidos:*\n`
        text += paramsList.join('\n') + `\n\n`

        if (t.diagnosisNotes) {
            const operatorLabel = operator?.name || 'Equipe Bamba Aqua'
            text += `🩺 *Diagnóstico e Recomendações (${operatorLabel}):*\n${t.diagnosisNotes}\n\n`
        }

        text += `Qualquer dúvida estamos à disposição na loja! 🐠✨`

        navigator.clipboard.writeText(text)
        setCopiedTestId(t.id)
        notify('Laudo copiado! Agora é só colar no WhatsApp do cliente.')
        setTimeout(() => setCopiedTestId(null), 3000)
    }

    // --- General Aquarium Notes CRUD ---
    function openCreateNoteModal() {
        setEditingNote(null)
        const now = new Date()
        const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16)
        setNoteDate(localIso)
        setNoteTitle('')
        setNoteContent('')
        setIsNoteModalOpen(true)
    }

    function openEditNoteModal(note: AquariumNote) {
        setEditingNote(note)
        const dt = note.noteDate ? note.noteDate.slice(0, 16) : ''
        setNoteDate(dt)
        setNoteTitle(note.title || '')
        setNoteContent(note.content || '')
        setIsNoteModalOpen(true)
    }

    async function handleSaveNote(e: FormEvent) {
        e.preventDefault()
        if (!selectedAquarium) return
        if (!noteContent.trim()) {
            notify('O conteúdo da anotação é obrigatório.', true)
            return
        }

        setSubmittingNote(true)
        try {
            const payload: CreateAquariumNoteRequest = {
                aquariumId: selectedAquarium.id,
                noteDate: formatLocalDateTimePayload(noteDate),
                title: noteTitle.trim() || undefined,
                content: noteContent.trim(),
                authorName: operator?.name || 'Equipe Bamba Aqua'
            }

            if (editingNote) {
                const updated = await updateAquariumNote(editingNote.id, payload)
                setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
                notify('Anotação atualizada com sucesso!')
            } else {
                const created = await createAquariumNote(selectedAquarium.id, payload)
                setNotes((prev) => [created, ...prev])
                setSelectedAquarium((prev) =>
                    prev ? {...prev, notesCount: (prev.notesCount || 0) + 1} : null
                )
                setAquariums((prev) =>
                    prev.map((a) =>
                        a.id === selectedAquarium.id
                            ? {...a, notesCount: (a.notesCount || 0) + 1}
                            : a
                    )
                )
                notify('Anotação registrada no diário do aquário!')
            }
            setIsNoteModalOpen(false)
        } catch {
            notify('Erro ao salvar anotação.', true)
        } finally {
            setSubmittingNote(false)
        }
    }

    async function handleDeleteNote(noteId: number) {
        const confirmed = window.confirm('Deseja excluir esta anotação do diário?')
        if (!confirmed) return

        try {
            await deleteAquariumNote(noteId)
            setNotes((prev) => prev.filter((n) => n.id !== noteId))
            setSelectedAquarium((prev) =>
                prev ? {...prev, notesCount: Math.max(0, (prev.notesCount || 1) - 1)} : null
            )
            setAquariums((prev) =>
                prev.map((a) =>
                    a.id === selectedAquarium?.id
                        ? {...a, notesCount: Math.max(0, (a.notesCount || 1) - 1)}
                        : a
                )
            )
            notify('Anotação removida com sucesso.')
        } catch {
            notify('Erro ao excluir anotação.', true)
        }
    }

    function copyNoteToClipboard(n: AquariumNote) {
        if (!customer || !selectedAquarium) return

        const formattedDate = new Date(n.noteDate).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })

        let text = `📝 *DIÁRIO DO AQUÁRIO - BAMBA AQUA*\n`
        text += `👤 *Cliente:* ${customer.name}\n`
        text += `🐠 *Aquário:* ${selectedAquarium.name} (${selectedAquarium.type === 'MARINE' ? 'Marinho' : 'Água Doce'}${selectedAquarium.volumeLiters ? ` • ${selectedAquarium.volumeLiters}L` : ''})\n`
        text += `📅 *Data:* ${formattedDate}\n`
        if (n.authorName) {
            text += `✍️ *Registrado por:* ${n.authorName}\n`
        }
        if (n.title) {
            text += `📌 *Assunto:* ${n.title}\n`
        }
        text += `\n${n.content}\n\n`
        text += `Qualquer dúvida estamos à disposição! 🐠✨`

        navigator.clipboard.writeText(text)
        setCopiedNoteId(n.id)
        notify('Anotação copiada para a área de transferência!')
        setTimeout(() => setCopiedNoteId(null), 3000)
    }

    if (loadingCustomer) {
        return (
            <div className="py-20 text-center text-xs text-slate-400">
                Carregando ficha do cliente...
            </div>
        )
    }

    if (!customer) {
        return (
            <div className="text-center py-20 space-y-3">
                <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800">Cliente não encontrado.</p>
                <button
                    onClick={() => navigate('/customers')}
                    className="text-xs text-sky-600 font-semibold hover:underline cursor-pointer"
                >
                    Voltar para lista de clientes
                </button>
            </div>
        )
    }

    const pendingOrdersCount = customerOrders.filter((o) => o.status === 'PENDING').length

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-16">
            {/* Header, Customer Info and Main Section Navigation */}
            <CustomerHeader
                customer={customer}
                activeSection={activeSection}
                setActiveSection={setActiveSection}
                aquariumsCount={aquariums.length}
                ordersCount={customerOrders.length}
                pendingOrdersCount={pendingOrdersCount}
                feedbackMessage={feedbackMessage}
                errorMessage={errorMessage}
                onBack={() => navigate('/customers')}
            />

            {/* Section 1: Aquários & Caderno Técnico */}
            {activeSection === 'aquariums' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                    {/* Aquariums Selector */}
                    <CustomerAquariumSelector
                        aquariums={aquariums}
                        selectedAquarium={selectedAquarium}
                        onSelectAquarium={(aq) => setSelectedAquarium(aq)}
                        onCreateAquarium={openCreateAquariumModal}
                        onEditAquarium={openEditAquariumModal}
                        onDeleteAquarium={handleDeleteAquarium}
                        isAdmin={isAdmin}
                    />

                    {/* Active Aquarium Section: Tabs for Parameters vs General Journal Notes */}
                    {selectedAquarium && (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
                            {/* Header of Active Aquarium */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Fish className="h-5 w-5 text-sky-600" />
                                        <h2 className="text-base font-bold text-slate-900">
                                            {selectedAquarium.name}
                                        </h2>
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                                selectedAquarium.type === 'MARINE'
                                                    ? 'bg-sky-100 text-sky-800'
                                                    : 'bg-emerald-100 text-emerald-800'
                                            }`}
                                        >
                                            {selectedAquarium.type === 'MARINE' ? 'Marinho Reef' : 'Água Doce'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        {selectedAquarium.volumeLiters ? `${selectedAquarium.volumeLiters} Litros` : 'Volume não informado'}
                                        {selectedAquarium.description ? ` • ${selectedAquarium.description}` : ''}
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    {activeTab === 'parameters' ? (
                                        <button
                                            type="button"
                                            onClick={openCreateTestModal}
                                            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                                        >
                                            <Plus className="h-4 w-4" />
                                            <span>Registrar Nova Medição</span>
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={openCreateNoteModal}
                                            className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                                        >
                                            <Plus className="h-4 w-4" />
                                            <span>Nova Anotação no Caderno</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Section Switcher Tabs */}
                            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('parameters')}
                                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        activeTab === 'parameters'
                                            ? 'bg-slate-900 text-white shadow-xs'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                                    <span>Auditoria de Parâmetros ({tests.length})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('notes')}
                                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        activeTab === 'notes'
                                            ? 'bg-slate-900 text-white shadow-xs'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <BookOpen className="h-3.5 w-3.5 text-sky-400" />
                                    <span>Caderno de Anotações & Diário ({notes.length})</span>
                                </button>
                            </div>

                            {/* Tab 1: Water Parameter Tests */}
                            {activeTab === 'parameters' && (
                                <CustomerWaterTestsTab
                                    tests={tests}
                                    loadingTests={loadingTests}
                                    selectedAquarium={selectedAquarium}
                                    copiedTestId={copiedTestId}
                                    onCopyReport={copyReportToClipboard}
                                    onOpenBallingModal={(test) => setBallingModalTest(test)}
                                    onEditTest={openEditTestModal}
                                    onDeleteTest={handleDeleteTest}
                                />
                            )}

                            {/* Tab 2: General Aquarium Notes */}
                            {activeTab === 'notes' && (
                                <CustomerAquariumNotesTab
                                    notes={notes}
                                    loadingNotes={loadingNotes}
                                    copiedNoteId={copiedNoteId}
                                    onCopyNote={copyNoteToClipboard}
                                    onEditNote={openEditNoteModal}
                                    onDeleteNote={handleDeleteNote}
                                    onCreateNote={openCreateNoteModal}
                                />
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Section 2: Customer Orders History */}
            {activeSection === 'orders' && (
                <CustomerOrdersSection
                    customerOrders={customerOrders}
                    products={products}
                    loadingOrders={loadingOrders}
                    orderStatusFilter={orderStatusFilter}
                    setOrderStatusFilter={setOrderStatusFilter}
                    onRefreshOrders={loadCustomerOrders}
                    onSelectOrderDetails={(order) => setSelectedOrderDetails(order)}
                    onPayOrder={handleOpenPayCustomerOrder}
                    onCancelOrder={handleCancelCustomerOrder}
                    cancelingOrderId={cancelingOrderId}
                />
            )}

            {/* Modal: Criar / Editar Aquário */}
            <CustomerAquariumModal
                isOpen={isAquariumModalOpen}
                editingAquarium={editingAquarium}
                aqName={aqName}
                setAqName={setAqName}
                aqType={aqType}
                setAqType={setAqType}
                aqVolume={aqVolume}
                setAqVolume={setAqVolume}
                aqDescription={aqDescription}
                setAqDescription={setAqDescription}
                submitting={submittingAquarium}
                onClose={() => setIsAquariumModalOpen(false)}
                onSubmit={handleSaveAquarium}
            />

            {/* Modal: Novo / Editar Teste de Parâmetros */}
            <CustomerWaterTestModal
                isOpen={isTestModalOpen}
                editingTest={editingTest}
                selectedAquarium={selectedAquarium}
                operatorName={operator?.name}
                testDate={testDate}
                setTestDate={setTestDate}
                testClientReport={testClientReport}
                setTestClientReport={setTestClientReport}
                testDiagnosisNotes={testDiagnosisNotes}
                setTestDiagnosisNotes={setTestDiagnosisNotes}
                testPh={testPh}
                setTestPh={setTestPh}
                testSalinity={testSalinity}
                setTestSalinity={setTestSalinity}
                testTemperature={testTemperature}
                setTestTemperature={setTestTemperature}
                testAmmonia={testAmmonia}
                setTestAmmonia={setTestAmmonia}
                testNitrite={testNitrite}
                setTestNitrite={setTestNitrite}
                testNitrate={testNitrate}
                setTestNitrate={setTestNitrate}
                testPhosphate={testPhosphate}
                setTestPhosphate={setTestPhosphate}
                testKh={testKh}
                setTestKh={setTestKh}
                testGh={testGh}
                setTestGh={setTestGh}
                testCalcium={testCalcium}
                setTestCalcium={setTestCalcium}
                testMagnesium={testMagnesium}
                setTestMagnesium={setTestMagnesium}
                testSilicate={testSilicate}
                setTestSilicate={setTestSilicate}
                submitting={submittingTest}
                onClose={() => setIsTestModalOpen(false)}
                onSubmit={handleSaveTest}
            />

            {/* Modal: Cadastrar / Editar Anotação Geral do Aquário */}
            <CustomerAquariumNoteModal
                isOpen={isNoteModalOpen}
                editingNote={editingNote}
                selectedAquarium={selectedAquarium}
                noteDate={noteDate}
                setNoteDate={setNoteDate}
                noteTitle={noteTitle}
                setNoteTitle={setNoteTitle}
                noteContent={noteContent}
                setNoteContent={setNoteContent}
                submittingNote={submittingNote}
                onClose={() => setIsNoteModalOpen(false)}
                onSubmit={handleSaveNote}
            />

            {/* Modal: Detalhes Completos do Pedido */}
            <CustomerOrderDetailModal
                order={selectedOrderDetails}
                customerName={customer.name}
                products={products}
                cancelingOrderId={cancelingOrderId}
                onClose={() => setSelectedOrderDetails(null)}
                onCancel={handleCancelCustomerOrder}
                onPay={handleOpenPayCustomerOrder}
            />

            {/* Modal: Quitar Pedido Pendente do Cliente */}
            <PayPendingOrderModal
                order={payingOrderTarget}
                isOpen={!!payingOrderTarget}
                paymentDiscounts={paymentDiscounts}
                onClose={() => setPayingOrderTarget(null)}
                onPaid={(updated) => {
                    setCustomerOrders((prev) =>
                        prev.map((o) => (o.id === updated.id ? updated : o))
                    )
                    if (selectedOrderDetails?.id === updated.id) {
                        setSelectedOrderDetails(updated)
                    }
                    getProducts().then(setProducts).catch(() => {})
                }}
            />

            {/* Modal: Calculadora de Balling Automatizada */}
            {ballingModalTest && selectedAquarium && customer && (
                <BallingCalculatorModal
                    isOpen={!!ballingModalTest}
                    onClose={() => setBallingModalTest(null)}
                    customerName={customer.name}
                    aquariumName={selectedAquarium.name}
                    aquariumVolumeLiters={selectedAquarium.volumeLiters || 100}
                    test={ballingModalTest}
                    onSaveDiagnosis={handleSaveBallingDiagnosis}
                />
            )}
        </div>
    )
}

export default CustomerDetail
