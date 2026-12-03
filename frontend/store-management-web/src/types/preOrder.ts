import type {ProductType, SubCategory} from './product'

export type PreOrderStatus = 'OPEN' | 'CONVERTED' | 'CANCELED'

export interface PreOrderItem {
    id: number
    productId?: number | null
    productName?: string | null
    productCurrentStock?: number | null
    productCurrentCostPrice?: number | null
    productCurrentSalePrice?: number | null
    name: string
    type: ProductType
    subCategory?: SubCategory
    imageSlug?: string | null
    hasImage?: boolean
    barcode?: string | null
    quantity: number
    baseUnitCost: number
    effectiveUnitCost: number
    profitMargin?: number | null
    salePrice: number
    notes?: string | null
}

export interface PreOrder {
    id: number
    title?: string | null
    supplierId: number
    supplierName: string
    supplierDocument?: string | null
    expectedArrivalDate?: string | null
    productsTotal: number
    freightCost: number
    otherCosts: number
    totalAmount: number
    status: PreOrderStatus
    convertedShipmentId?: number | null
    notes?: string | null
    createdAt: string
    convertedAt?: string | null
    items: PreOrderItem[]
}

export interface CreatePreOrderItemRequest {
    id?: number | null
    productId?: number | null
    name: string
    type: ProductType
    subCategory?: SubCategory
    imageSlug?: string | null
    barcode?: string | null
    quantity: number
    baseUnitCost: number
    profitMargin?: number | null
    salePrice: number
    notes?: string | null
}

export interface CreatePreOrderRequest {
    title?: string | null
    supplierId: number
    expectedArrivalDate?: string | null
    freightCost?: number
    otherCosts?: number
    notes?: string | null
    items: CreatePreOrderItemRequest[]
}

export interface ConvertPreOrderRequest {
    shipmentDate?: string | null
    freightCost?: number
    otherCosts?: number
    notes?: string | null
    items?: CreatePreOrderItemRequest[]
}

export interface ClientPreOrderItem {
    id: number
    preOrderId: number
    preOrderTitle: string
    expectedArrivalDate?: string | null
    productId?: number | null
    name: string
    category: string
    subcategory?: string | null
    type: ProductType
    subCategory?: SubCategory
    imageSlug?: string | null
    hasImage?: boolean
    salePrice: number
    quantity: number
    notes?: string | null
}
