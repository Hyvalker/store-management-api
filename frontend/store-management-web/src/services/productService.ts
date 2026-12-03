import {api} from './api'
import type {
    CreateProductRequest,
    CreateStockEntryRequest,
    CreateStockLossRequest,
    Product,
    StockLossResponse,
    UpdateProductRequest
} from '../types/product'

export async function getProducts(): Promise<Product[]> {
    const response = await api.get<Product[]>('/products')
    return response.data
}

export async function getProduct(id: number): Promise<Product> {
    const response = await api.get<Product>(`/products/${id}`)
    return response.data
}

export async function createProduct(data: CreateProductRequest): Promise<Product> {
    const response = await api.post<Product>('/products', data)
    return response.data
}

export async function createStockEntry(data: CreateStockEntryRequest): Promise<Product> {
    const response = await api.post<Product>('/products/stock-entry', data)
    return response.data
}

export async function createStockLoss(data: CreateStockLossRequest): Promise<Product> {
    const response = await api.post<Product>('/products/stock-loss', data)
    return response.data
}

export async function getStockLosses(): Promise<StockLossResponse[]> {
    const response = await api.get<StockLossResponse[]>('/products/stock-loss')
    return response.data
}

export async function searchProducts(name: string): Promise<Product[]> {
    const response = await api.get<Product[]>('/products/search', {
        params: {name}
    })
    return response.data
}

export async function getProductByBarcode(barcode: string): Promise<Product> {
    const response = await api.get<Product>(`/products/barcode/${encodeURIComponent(barcode)}`)
    return response.data
}

export async function generateInternalBarcode(): Promise<string> {
    const response = await api.get<{barcode: string}>('/products/generate-barcode')
    return response.data.barcode
}

export async function updateProduct(id: number, data: UpdateProductRequest): Promise<Product> {
    const response = await api.put<Product>(`/products/${id}`, data)
    return response.data
}

export async function uploadProductImage(id: number, file: File): Promise<Product> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post<Product>(`/products/${id}/image`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    })
    return response.data
}

export async function deleteProductImage(id: number): Promise<Product> {
    const response = await api.delete<Product>(`/products/${id}/image`)
    return response.data
}