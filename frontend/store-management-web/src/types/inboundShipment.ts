import type {ProductType, SubCategory} from './product'

export type InboundShipmentStatus = 'PENDING' | 'COMPLETED'

export interface InboundShipmentItemRequest {
    productId: number
    quantity: number
    baseUnitCost: number
    suggestedSalePrice?: number | null
}

export interface CreateInboundShipmentRequest {
    supplierId: number
    shipmentDate: string
    freightCost: number
    otherCosts: number
    notes?: string | null
    items: InboundShipmentItemRequest[]
}

export interface InboundShipmentItem {
    id: number
    productId: number
    productName: string
    productType: ProductType
    productSubCategory?: SubCategory
    productCurrentStock: number
    productCurrentCostPrice: number
    productCurrentSalePrice: number
    quantity: number
    baseUnitCost: number
    effectiveUnitCost: number
    suggestedSalePrice: number | null
}

export interface InboundShipment {
    id: number
    supplierId: number
    supplierName: string
    supplierDocument: string | null
    shipmentDate: string
    productsTotal: number
    freightCost: number
    otherCosts: number
    totalAmount: number
    status: InboundShipmentStatus
    notes: string | null
    items: InboundShipmentItem[]
    createdAt: string
    completedAt: string | null
}
