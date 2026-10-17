import { api } from './api'
import type { InvoiceFilters, InvoiceItem, ParsedInvoiceResponse, SupplierInvoice } from '../types/invoice'

export async function parseInvoiceFile(file: File): Promise<ParsedInvoiceResponse> {
    const formData = new FormData()
    formData.append('file', file)

    const response = await api.post<ParsedInvoiceResponse>('/supplier-invoices/parse', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    })
    return response.data
}

export interface SaveInvoicePayload {
    file: File
    supplierName: string
    supplierCnpj?: string
    invoiceNumber?: string
    invoiceSeries?: string
    accessKey?: string
    issueDate?: string
    totalAmount?: number
    notes?: string
    items?: InvoiceItem[]
}

export async function saveSupplierInvoice(payload: SaveInvoicePayload): Promise<SupplierInvoice> {
    const formData = new FormData()
    formData.append('file', payload.file)
    formData.append('supplierName', payload.supplierName)

    if (payload.supplierCnpj) formData.append('supplierCnpj', payload.supplierCnpj)
    if (payload.invoiceNumber) formData.append('invoiceNumber', payload.invoiceNumber)
    if (payload.invoiceSeries) formData.append('invoiceSeries', payload.invoiceSeries)
    if (payload.accessKey) formData.append('accessKey', payload.accessKey)
    if (payload.issueDate) formData.append('issueDate', payload.issueDate)
    if (payload.totalAmount !== undefined && payload.totalAmount !== null) {
        formData.append('totalAmount', payload.totalAmount.toString())
    }
    if (payload.notes) formData.append('notes', payload.notes)
    if (payload.items && payload.items.length > 0) {
        formData.append('itemsJson', JSON.stringify(payload.items))
    }

    const response = await api.post<SupplierInvoice>('/supplier-invoices', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    })
    return response.data
}

export async function listSupplierInvoices(filters?: InvoiceFilters): Promise<SupplierInvoice[]> {
    const params: Record<string, string> = {}
    if (filters?.query) params.query = filters.query
    if (filters?.startDate) params.startDate = filters.startDate
    if (filters?.endDate) params.endDate = filters.endDate

    const response = await api.get<SupplierInvoice[]>('/supplier-invoices', { params })
    return response.data
}

export async function getSupplierInvoice(id: number): Promise<SupplierInvoice> {
    const response = await api.get<SupplierInvoice>(`/supplier-invoices/${id}`)
    return response.data
}

export async function deleteSupplierInvoice(id: number): Promise<void> {
    await api.delete(`/supplier-invoices/${id}`)
}

export async function downloadInvoiceFile(id: number, fileName: string, forceDownload = false): Promise<void> {
    const response = await api.get(`/supplier-invoices/${id}/download`, {
        params: { download: forceDownload },
        responseType: 'blob',
    })

    const contentTypeHeader = response.headers['content-type']
    const mimeType = typeof contentTypeHeader === 'string' ? contentTypeHeader : 'application/octet-stream'

    const blob = new Blob([response.data], {
        type: mimeType,
    })

    const url = window.URL.createObjectURL(blob)

    if (!forceDownload && fileName.toLowerCase().endsWith('.pdf')) {
        // Abre prévia do PDF em nova aba
        window.open(url, '_blank')
    } else {
        // Dispara download do arquivo (XML ou PDF)
        const link = document.createElement('a')
        link.href = url
        link.setAttribute('download', fileName)
        document.body.appendChild(link)
        link.click()
        link.parentNode?.removeChild(link)
    }

    setTimeout(() => {
        window.URL.revokeObjectURL(url)
    }, 10000)
}
