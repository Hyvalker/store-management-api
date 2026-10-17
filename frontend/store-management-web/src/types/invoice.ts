export interface InvoiceItem {
    name: string
    code?: string
    ncm?: string
    quantity?: number
    unitPrice?: number
    totalPrice?: number
}

export interface ParsedInvoiceResponse {
    fileName?: string
    fileType?: string
    supplierName?: string
    supplierCnpj?: string
    invoiceNumber?: string
    invoiceSeries?: string
    accessKey?: string
    issueDate?: string
    totalAmount?: number
    items?: InvoiceItem[]
}

export interface SupplierInvoice {
    id: number
    supplierName: string
    supplierCnpj?: string | null
    invoiceNumber?: string | null
    invoiceSeries?: string | null
    accessKey?: string | null
    issueDate?: string | null
    totalAmount?: number | null
    fileName: string
    fileType: string
    contentType: string
    fileSize?: number
    notes?: string | null
    createdAt: string
    items: InvoiceItem[]
}

export interface InvoiceFilters {
    query?: string
    startDate?: string
    endDate?: string
}
