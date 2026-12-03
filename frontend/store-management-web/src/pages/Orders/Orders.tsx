import {useEffect, useState, useCallback} from 'react'
import {RefreshCw} from 'lucide-react'
import {getPaymentDiscounts, fetchPaymentDiscounts, applyPriceRounding, type PaymentDiscountSettings} from '../../services/settingsService'
import {getProducts} from '../../services/productService'
import {getUsers} from '../../services/userService'
import {createOrder, cancelOrder, getOrders} from '../../services/orderService'
import type {Product} from '../../types/product'
import type {User} from '../../types/user'
import type {OrderResponse, CreateOrderRequest} from '../../types/order'
import {useToast} from '../../contexts/ToastContext'
import {useAuth} from '../../contexts/AuthContext'
import PayPendingOrderModal from '../../components/orders/PayPendingOrderModal'
import {PosCustomerSelector} from './components/PosCustomerSelector'
import {PosProductSearch} from './components/PosProductSearch'
import {PosCartTable, type CartItem} from './components/PosCartTable'
import {PosPaymentSelector, type PaymentMethod} from './components/PosPaymentSelector'
import {OrderHistoryList} from './components/OrderHistoryList'
import {OrderDetailModal} from './components/OrderDetailModal'

export function Orders() {
    const {toast} = useToast()
    const {isAdmin} = useAuth()

    // Products & Customers data
    const [products, setProducts] = useState<Product[]>([])
    const [customers, setCustomers] = useState<User[]>([])
    const [recentOrders, setRecentOrders] = useState<OrderResponse[]>([])
    const [loadingData, setLoadingData] = useState(true)

    // POS / Cart State
    const [cart, setCart] = useState<CartItem[]>([])
    const [customerType, setCustomerType] = useState<'walkin' | 'registered'>('walkin')
    const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null)
    const [walkinName, setWalkinName] = useState('')
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null)
    const [paymentDiscounts, setPaymentDiscounts] = useState<PaymentDiscountSettings>(getPaymentDiscounts())
    const [useManualTotal, setUseManualTotal] = useState(false)
    const [manualTotalInput, setManualTotalInput] = useState('')

    // Feedback & Modals
    const [submitting, setSubmitting] = useState(false)
    const [orderSuccess, setOrderSuccess] = useState<string | null>(null)
    const [orderError, setOrderError] = useState<string | null>(null)
    const [viewingOrder, setViewingOrder] = useState<OrderResponse | null>(null)
    const [payingOrderTarget, setPayingOrderTarget] = useState<OrderResponse | null>(null)
    const [cancelingOrderId, setCancelingOrderId] = useState<number | null>(null)

    const loadInitialData = useCallback(async () => {
        setLoadingData(true)
        setPaymentDiscounts(getPaymentDiscounts())
        fetchPaymentDiscounts().then(setPaymentDiscounts).catch(() => {})
        try {
            const [prods, custs, ords] = await Promise.all([
                getProducts().catch(() => []),
                getUsers().catch(() => []),
                getOrders().catch(() => [])
            ])
            setProducts(prods)
            setCustomers(custs)
            setRecentOrders(ords.sort((a, b) => b.id - a.id))
        } catch (err) {
            console.error('Erro ao carregar dados do PDV', err)
        } finally {
            setLoadingData(false)
        }
    }, [])

    useEffect(() => {
        loadInitialData()
    }, [loadInitialData])

    // Add product to cart
    function addToCart(product: Product) {
        const available = product.quantity ?? 0
        if (available <= 0) {
            toast.warning(`Produto "${product.name}" sem estoque disponível no momento.`, 'Estoque Zerado')
            return
        }
        setCart((prev) => {
            const existing = prev.find((item) => item.product.id === product.id)
            if (existing) {
                if (existing.quantity >= available) {
                    toast.warning(`Limite de estoque atingido (${available} un.) para "${product.name}".`, 'Limite de Estoque')
                    return prev
                }
                return prev.map((item) =>
                    item.product.id === product.id
                        ? {...item, quantity: item.quantity + 1}
                        : item
                )
            }
            return [...prev, {product, quantity: 1}]
        })
    }

    // Update quantity
    function updateQuantity(productId: number, newQty: number) {
        if (newQty <= 0) {
            removeFromCart(productId)
            return
        }
        setCart((prev) =>
            prev.map((item) => {
                if (item.product.id === productId) {
                    const maxStock = item.product.quantity ?? 0
                    if (newQty > maxStock) {
                        toast.warning(`Quantidade máxima em estoque é ${maxStock} un.`, 'Limite de Estoque')
                        return {...item, quantity: maxStock}
                    }
                    return {...item, quantity: newQty}
                }
                return item
            })
        )
    }

    function removeFromCart(productId: number) {
        setCart((prev) => prev.filter((item) => item.product.id !== productId))
    }

    // Cart totals & Discounts
    const cartTotal = Number(
        cart
            .reduce((acc, item) => acc + Number(item.product.salePrice || 0) * item.quantity, 0)
            .toFixed(2)
    )
    const cartTotalCost = Number(
        cart
            .reduce((acc, item) => acc + Number(item.product.costPrice || 0) * item.quantity, 0)
            .toFixed(2)
    )

    const autoDiscountPercent = selectedPaymentMethod
        ? paymentDiscounts[selectedPaymentMethod] || 0
        : 0
    const rawAutoDiscount = (cartTotal * autoDiscountPercent) / 100
    const autoFinalToPay = Math.max(
        0,
        applyPriceRounding(cartTotal - rawAutoDiscount, paymentDiscounts.rounding)
    )

    const isManualActive = isAdmin && useManualTotal
    const normalizedManualStr = manualTotalInput.trim().replace(',', '.')
    const parsedManualTotal =
        normalizedManualStr !== '' && Number.isFinite(Number(normalizedManualStr))
            ? Number(Number(normalizedManualStr).toFixed(2))
            : null

    let manualTotalError: string | null = null
    if (isManualActive) {
        if (normalizedManualStr === '') {
            manualTotalError = 'Informe o valor final desejado para a venda.'
        } else if (parsedManualTotal === null) {
            manualTotalError = 'Valor inválido. Use apenas números (ex: 120,00).'
        } else if (parsedManualTotal < 0) {
            manualTotalError = 'O valor manual não pode ser negativo.'
        } else if (parsedManualTotal > cartTotal) {
            manualTotalError = `O valor manual não pode ser superior ao subtotal (R$ ${cartTotal.toFixed(2)}).`
        }
    }

    const finalToPay =
        isManualActive && parsedManualTotal !== null && !manualTotalError
            ? parsedManualTotal
            : autoFinalToPay
    const discountAmount = Math.max(0, Number((cartTotal - finalToPay).toFixed(2)))
    const activeDiscountPercent = isManualActive
        ? cartTotal > 0
            ? Number(((discountAmount / cartTotal) * 100).toFixed(2))
            : 0
        : autoDiscountPercent

    function handleToggleManualTotal(enabled: boolean) {
        if (!isAdmin) return
        setUseManualTotal(enabled)
        if (enabled) {
            setManualTotalInput(autoFinalToPay.toFixed(2))
        } else {
            setManualTotalInput('')
        }
        setOrderError(null)
    }

    const paymentLabels: Record<PaymentMethod, string> = {
        pix: 'PIX',
        money: 'Dinheiro',
        debit: 'Débito',
        credit: 'Crédito',
    }

    // Checkout: Create Order
    async function handleCheckout(asPaid: boolean = true) {
        if (cart.length === 0) {
            setOrderError('Adicione pelo menos um produto ao carrinho.')
            return
        }

        if (asPaid && !selectedPaymentMethod) {
            setOrderError('Selecione a forma de pagamento (PIX, Dinheiro, Débito ou Crédito) para concluir a venda.')
            return
        }

        if (asPaid && isManualActive && (manualTotalError || parsedManualTotal === null)) {
            setOrderError(manualTotalError || 'Informe um valor manual válido para concluir a venda.')
            return
        }

        setSubmitting(true)
        setOrderError(null)
        setOrderSuccess(null)

        try {
            const methodUpper =
                asPaid && selectedPaymentMethod
                    ? (selectedPaymentMethod.toUpperCase() as 'PIX' | 'MONEY' | 'DEBIT' | 'CREDIT')
                    : null

            const payload: CreateOrderRequest = {
                customerId: customerType === 'registered' ? selectedCustomerId : null,
                customerName:
                    customerType === 'walkin' && walkinName.trim()
                        ? walkinName.trim()
                        : null,
                items: cart.map((i) => ({
                    productId: i.product.id,
                    quantity: i.quantity,
                })),
                discountPercentage:
                    asPaid && !isManualActive && autoDiscountPercent > 0
                        ? autoDiscountPercent
                        : 0,
                manualTotalPrice:
                    asPaid && isManualActive && parsedManualTotal !== null
                        ? parsedManualTotal
                        : null,
                paymentMethod: methodUpper,
                paid: asPaid,
            }

            const created = await createOrder(payload)

            const paymentDetail =
                asPaid && selectedPaymentMethod && isManualActive
                    ? ` (${paymentLabels[selectedPaymentMethod]} • Valor Manual)`
                    : asPaid && selectedPaymentMethod && activeDiscountPercent > 0
                    ? ` (${paymentLabels[selectedPaymentMethod]} c/ ${activeDiscountPercent}% OFF)`
                    : asPaid && selectedPaymentMethod
                    ? ` (${paymentLabels[selectedPaymentMethod]})`
                    : ''

            if (asPaid) {
                const msg = `Venda #${created.id} finalizada e PAGA com sucesso! Total: R$ ${Number(created.totalPrice).toFixed(2)}${paymentDetail}`
                setOrderSuccess(msg)
                toast.success(msg, 'Venda Concluída')
            } else {
                const msg = `Pedido #${created.id} registrado como PENDENTE pelo valor integral (R$ ${cartTotal.toFixed(2)}). A forma de pagamento e eventuais descontos serão aplicados na quitação.`
                setOrderSuccess(msg)
                toast.info(msg, 'Pedido Registrado')
            }

            // Clear cart & checkout form
            setCart([])
            setWalkinName('')
            setSelectedCustomerId(null)
            setSelectedPaymentMethod(null)
            setUseManualTotal(false)
            setManualTotalInput('')

            // Refresh data (orders & products stock)
            loadInitialData()
        } catch (err: unknown) {
            console.error(err)
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const backendMsg = data?.message || data?.error || null
            const errorMsg = backendMsg || 'Erro ao finalizar venda. Verifique se há estoque suficiente.'
            setOrderError(errorMsg)
            toast.error(errorMsg, 'Erro no Caixa')
        } finally {
            setSubmitting(false)
        }
    }

    // Cancel / Refund Order
    async function handleCancelRecent(orderId: number) {
        const confirmed = window.confirm(`Deseja cancelar o pedido #${orderId}? Os itens serão estornados ao estoque.`)
        if (!confirmed) return
        setCancelingOrderId(orderId)
        try {
            const updated = await cancelOrder(orderId)
            toast.info(`Pedido #${orderId} cancelado. Estoque estornado com sucesso.`, 'Pedido Cancelado')
            if (viewingOrder && viewingOrder.id === orderId) {
                setViewingOrder(updated)
            }
            loadInitialData()
        } catch (err: unknown) {
            console.error(err)
            const apiError = (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
            const errorMsg = apiError?.message || apiError?.error || 'Não foi possível cancelar o pedido.'
            toast.error(errorMsg, 'Erro ao Cancelar')
        } finally {
            setCancelingOrderId(null)
        }
    }

    const customerDisplayName =
        customerType === 'registered' && selectedCustomerId
            ? `Cliente: ${customers.find((c) => c.id === selectedCustomerId)?.name}`
            : walkinName
            ? `Consumidor: ${walkinName}`
            : 'Consumidor Balcão'

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Frente de Caixa & Vendas (PDV)
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Registre vendas rápidas no balcão da Bamba Aqua, controle pagamentos e gerencie pedidos.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadInitialData}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition-all shadow-xs cursor-pointer"
                >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Atualizar Dados</span>
                </button>
            </div>

            {/* Main Split Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Caixa / Montagem da Venda (7 cols) */}
                <div className="lg:col-span-7 space-y-5">
                    {/* Customer Selection Card */}
                    <PosCustomerSelector
                        customerType={customerType}
                        setCustomerType={setCustomerType}
                        walkinName={walkinName}
                        setWalkinName={setWalkinName}
                        selectedCustomerId={selectedCustomerId}
                        onSelectCustomer={setSelectedCustomerId}
                        customers={customers}
                    />

                    {/* Product Search & Barcode */}
                    <PosProductSearch
                        products={products}
                        onAddToCart={addToCart}
                        onError={setOrderError}
                    />

                    {/* Cart Items Table */}
                    <PosCartTable
                        cart={cart}
                        updateQuantity={updateQuantity}
                        removeFromCart={removeFromCart}
                        clearCart={() => {
                            setCart([])
                            setUseManualTotal(false)
                            setManualTotalInput('')
                        }}
                        orderError={orderError}
                        orderSuccess={orderSuccess}
                    />

                    {/* Payment & Totals */}
                    {cart.length > 0 && (
                        <PosPaymentSelector
                            paymentDiscounts={paymentDiscounts}
                            selectedPaymentMethod={selectedPaymentMethod}
                            onSelectPaymentMethod={setSelectedPaymentMethod}
                            cartTotal={cartTotal}
                            cartTotalCost={cartTotalCost}
                            activeDiscountPercent={activeDiscountPercent}
                            discountAmount={discountAmount}
                            finalToPay={finalToPay}
                            customerDisplayName={customerDisplayName}
                            submitting={submitting}
                            isAdmin={isAdmin}
                            useManualTotal={useManualTotal}
                            manualTotalInput={manualTotalInput}
                            manualTotalError={manualTotalError}
                            onToggleManualTotal={handleToggleManualTotal}
                            onChangeManualTotalInput={setManualTotalInput}
                            onCheckout={handleCheckout}
                        />
                    )}
                </div>

                {/* Right Column: Vendas Recentes & Status (5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                    <OrderHistoryList
                        orders={recentOrders}
                        products={products}
                        loading={loadingData}
                        onViewOrder={setViewingOrder}
                        onPayOrder={setPayingOrderTarget}
                    />
                </div>
            </div>

            {/* Modal: View Full Order Details */}
            <OrderDetailModal
                order={viewingOrder}
                isOpen={!!viewingOrder}
                isAdmin={isAdmin}
                cancelingOrderId={cancelingOrderId}
                onClose={() => setViewingOrder(null)}
                onCancel={handleCancelRecent}
                onPay={setPayingOrderTarget}
            />

            {/* Modal: Quitar Pedido Pendente */}
            <PayPendingOrderModal
                order={payingOrderTarget}
                isOpen={!!payingOrderTarget}
                paymentDiscounts={paymentDiscounts}
                onClose={() => setPayingOrderTarget(null)}
                onPaid={(updated) => {
                    if (viewingOrder && viewingOrder.id === updated.id) {
                        setViewingOrder(updated)
                    }
                    loadInitialData()
                }}
            />
        </div>
    )
}

export default Orders
