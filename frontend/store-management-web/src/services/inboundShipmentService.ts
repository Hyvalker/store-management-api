import {api} from './api'
import type {
    InboundShipment,
    InboundShipmentStatus,
    CreateInboundShipmentRequest
} from '../types/inboundShipment'

export async function getInboundShipments(params?: {
    status?: InboundShipmentStatus
    supplierId?: number
}): Promise<InboundShipment[]> {
    const response = await api.get<InboundShipment[]>('/inbound-shipments', {params})
    return response.data
}

export async function getInboundShipmentById(id: number): Promise<InboundShipment> {
    const response = await api.get<InboundShipment>(`/inbound-shipments/${id}`)
    return response.data
}

export async function createInboundShipment(
    data: CreateInboundShipmentRequest
): Promise<InboundShipment> {
    const response = await api.post<InboundShipment>('/inbound-shipments', data)
    return response.data
}

export async function updateInboundShipment(
    id: number,
    data: CreateInboundShipmentRequest
): Promise<InboundShipment> {
    const response = await api.put<InboundShipment>(`/inbound-shipments/${id}`, data)
    return response.data
}

export async function completeInboundShipment(id: number): Promise<InboundShipment> {
    const response = await api.post<InboundShipment>(`/inbound-shipments/${id}/complete`)
    return response.data
}

export async function deleteInboundShipment(id: number): Promise<void> {
    await api.delete(`/inbound-shipments/${id}`)
}
