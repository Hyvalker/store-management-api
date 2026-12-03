export interface Supplier {
    id: number
    name: string
    document: string | null
    phone: string | null
    email: string | null
    notes: string | null
    active: boolean
    createdAt: string
    updatedAt: string | null
}

export interface CreateSupplierRequest {
    name: string
    document?: string | null
    phone?: string | null
    email?: string | null
    notes?: string | null
}

export type UpdateSupplierRequest = CreateSupplierRequest
