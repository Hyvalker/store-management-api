import {api} from './api'
import type {
    PreOrder,
    PreOrderItem,
    PreOrderStatus,
    CreatePreOrderRequest,
    ConvertPreOrderRequest,
    ClientPreOrderItem
} from '../types/preOrder'

export async function getPreOrders(params?: {
    status?: PreOrderStatus
    supplierId?: number
}): Promise<PreOrder[]> {
    const response = await api.get<PreOrder[]>('/pre-orders', {params})
    return response.data
}

export async function getPreOrder(id: number): Promise<PreOrder> {
    const response = await api.get<PreOrder>(`/pre-orders/${id}`)
    return response.data
}

export async function getOpenPreOrderCatalogItems(preOrderId?: number): Promise<ClientPreOrderItem[]> {
    const response = await api.get<ClientPreOrderItem[]>('/pre-orders/catalog-items', {
        params: preOrderId ? {preOrderId} : undefined
    })
    return response.data
}

export async function createPreOrder(data: CreatePreOrderRequest): Promise<PreOrder> {
    const response = await api.post<PreOrder>('/pre-orders', data)
    return response.data
}

export async function updatePreOrder(id: number, data: CreatePreOrderRequest): Promise<PreOrder> {
    const response = await api.put<PreOrder>(`/pre-orders/${id}`, data)
    return response.data
}

export async function convertPreOrderToShipment(
    id: number,
    data?: ConvertPreOrderRequest
): Promise<PreOrder> {
    const response = await api.post<PreOrder>(`/pre-orders/${id}/convert`, data ?? {})
    return response.data
}

export async function cancelPreOrder(id: number): Promise<PreOrder> {
    const response = await api.patch<PreOrder>(`/pre-orders/${id}/cancel`)
    return response.data
}

export async function deletePreOrder(id: number): Promise<void> {
    await api.delete(`/pre-orders/${id}`)
}

export async function uploadPreOrderItemImage(itemId: number, file: File): Promise<PreOrderItem> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post<PreOrderItem>(`/pre-orders/items/${itemId}/image`, formData, {
        headers: {'Content-Type': 'multipart/form-data'}
    })
    return response.data
}

export async function deletePreOrderItemImage(itemId: number): Promise<PreOrderItem> {
    const response = await api.delete<PreOrderItem>(`/pre-orders/items/${itemId}/image`)
    return response.data
}
