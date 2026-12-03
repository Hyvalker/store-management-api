import { api } from './api'
import type { Aquarium, WaterParameterTest, AquariumNote } from '../types/aquarium'
import type { ClientPreOrderItem } from '../types/preOrder'

export interface ClientPortalUser {
    id: number
    name: string
    email: string
    phoneNumber?: string | null
    portalToken: string
}

export interface ClientCatalogProduct {
    id: number
    name: string
    category: string
    subcategory?: string | null
    type?: string
    subCategory?: string | null
    imageSlug?: string | null
    unit?: string | null
    salePrice: number
    hasImage: boolean
    inStock: boolean
}

const PORTAL_TOKEN_STORAGE_KEY = 'bamba_portal_token'

export function getSavedPortalToken(): string | null {
    return localStorage.getItem(PORTAL_TOKEN_STORAGE_KEY)
}

export function savePortalToken(token: string): void {
    localStorage.setItem(PORTAL_TOKEN_STORAGE_KEY, token)
}

export function clearPortalToken(): void {
    localStorage.removeItem(PORTAL_TOKEN_STORAGE_KEY)
}

export async function validateClientToken(token: string): Promise<ClientPortalUser> {
    const res = await api.get<ClientPortalUser>(`/client-portal/auth?token=${encodeURIComponent(token)}`)
    return res.data
}

export async function loginClientByPhone(phoneNumber: string): Promise<ClientPortalUser> {
    const res = await api.post<ClientPortalUser>('/client-portal/login-phone', {
        phoneNumber,
    })
    return res.data
}

export async function getClientAquariums(token: string): Promise<Aquarium[]> {
    const res = await api.get<Aquarium[]>('/client-portal/aquariums', {
        headers: { 'X-Portal-Token': token },
    })
    return res.data
}

export async function getClientWaterTests(token: string, aquariumId: number): Promise<WaterParameterTest[]> {
    const res = await api.get<WaterParameterTest[]>(`/client-portal/aquariums/${aquariumId}/tests`, {
        headers: { 'X-Portal-Token': token },
    })
    return res.data
}

export async function getClientNotes(token: string, aquariumId: number): Promise<AquariumNote[]> {
    const res = await api.get<AquariumNote[]>(`/client-portal/aquariums/${aquariumId}/notes`, {
        headers: { 'X-Portal-Token': token },
    })
    return res.data
}

export async function getClientCatalog(): Promise<ClientCatalogProduct[]> {
    const res = await api.get<ClientCatalogProduct[]>('/client-portal/catalog')
    return res.data
}

export async function getClientPreOrders(): Promise<ClientPreOrderItem[]> {
    const res = await api.get<ClientPreOrderItem[]>('/client-portal/pre-orders')
    return res.data
}

export async function getClientStoreSettings(): Promise<Record<string, string>> {
    const res = await api.get<Record<string, string>>('/client-portal/settings')
    return res.data
}
