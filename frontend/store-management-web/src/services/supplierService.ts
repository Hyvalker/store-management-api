import {api} from './api'
import type {Supplier, CreateSupplierRequest, UpdateSupplierRequest} from '../types/supplier'

export async function getSuppliers(includeInactive = false): Promise<Supplier[]> {
    const response = await api.get<Supplier[]>('/suppliers', {
        params: {includeInactive}
    })
    return response.data
}

export async function getSupplierById(id: number): Promise<Supplier> {
    const response = await api.get<Supplier>(`/suppliers/${id}`)
    return response.data
}

export async function createSupplier(data: CreateSupplierRequest): Promise<Supplier> {
    const response = await api.post<Supplier>('/suppliers', data)
    return response.data
}

export async function updateSupplier(id: number, data: UpdateSupplierRequest): Promise<Supplier> {
    const response = await api.put<Supplier>(`/suppliers/${id}`, data)
    return response.data
}

export async function deactivateSupplier(id: number): Promise<void> {
    await api.delete(`/suppliers/${id}`)
}

export async function reactivateSupplier(id: number): Promise<Supplier> {
    const response = await api.patch<Supplier>(`/suppliers/${id}/reactivate`)
    return response.data
}
