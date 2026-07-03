const API_URL = '/api/v0'

import { DEFAULT_LOCALE, LOCALE_COOKIE, normalizeLocale } from '@/i18n/config'
import { type User, type UserPermissions } from '@/lib/store'
import { type Vehicle } from '@/lib/types/fleet'
import { type FleetVehiclesResponse } from '@/lib/types/gps'
import { type RouteStations, type VehicleDetails, type VehicleTimelineMonitoringResponse } from '@/lib/types/map'
import { type TelemetryRecord } from '@/lib/types/telemetry'
import { type FlespiHistoryResponse, type TimelineResponse, type VehicleChartResponse } from '@/lib/types/history'
import {
  type GenerateReportResponse,
  type ReportDetailResponse,
  type ReportListResponse,
} from '@/lib/types/reports'
import {
  type ImportDetailResponse,
  type ImportExecutionEntry,
  type ImportListResponse,
} from '@/lib/types/imports'
import { type AnalyticsCatalogResponse } from '@/lib/types/analytics'
import { removeAuthToken } from '@/lib/auth'

interface ApiError {
  message: string
  errors?: Record<string, string[]>
  detail?: unknown
  status?: number
  statusText?: string
  url?: string
  response?: {
    data: ApiErrorResponseData
  }
}

type ApiErrorResponseData = {
  message?: string
  errors?: Record<string, string[]>
  detail?: unknown
  msg?: string
  input?: string
} & Record<string, unknown>

function logApiDebug(message: string, payload?: unknown) {
  if (process.env.NODE_ENV !== 'development') {
    return
  }

  if (payload === undefined) {
    console.debug(message)
    return
  }

  console.debug(message, payload)
}

const API_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS || 20000)

type ApiRequestOptions = RequestInit & {
  timeoutMs?: number
}

function parseJsonWithRecovery<T>(responseText: string): T {
  const normalizedText = responseText.trim()

  try {
    return JSON.parse(normalizedText) as T
  } catch (parseError) {
    const parseErrorMessage = parseError instanceof Error ? parseError.message : ''
    const positionMatch = /position\s+(\d+)/i.exec(parseErrorMessage)

    if (positionMatch) {
      const position = Number(positionMatch[1])
      if (Number.isFinite(position) && position > 0) {
        const truncatedText = normalizedText.slice(0, position).trimEnd()
        if (truncatedText) {
          try {
            return JSON.parse(truncatedText) as T
          } catch {}
        }
      }
    }

    const firstObjectIndex = normalizedText.indexOf('{')
    const firstArrayIndex = normalizedText.indexOf('[')
    const firstJsonStart = [firstObjectIndex, firstArrayIndex]
      .filter((index) => index >= 0)
      .sort((left, right) => left - right)[0]

    if (firstJsonStart !== undefined) {
      const slicedText = normalizedText.slice(firstJsonStart)

      try {
        return JSON.parse(slicedText) as T
      } catch {}

      const lastJsonEnd = slicedText.startsWith('[')
        ? slicedText.lastIndexOf(']')
        : slicedText.lastIndexOf('}')

      if (lastJsonEnd >= 0) {
        const boundedText = slicedText.slice(0, lastJsonEnd + 1)
        try {
          return JSON.parse(boundedText) as T
        } catch {}
      }
    }

    throw parseError
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeErrorPayload(payload: unknown): ApiErrorResponseData {
  if (!isRecord(payload)) {
    return {}
  }

  const normalized: ApiErrorResponseData = { ...payload }

  if (typeof payload.message === 'string' && payload.message.trim()) {
    normalized.message = payload.message
  } else if (typeof payload.msg === 'string' && payload.msg.trim()) {
    normalized.message = payload.msg
  } else if (isRecord(payload.detail) && typeof payload.detail.message === 'string' && payload.detail.message.trim()) {
    normalized.message = payload.detail.message
  } else if (typeof payload.detail === 'string' && payload.detail.trim()) {
    normalized.message = payload.detail
  }

  if (!normalized.errors && isRecord(payload.detail) && isRecord(payload.detail.errors)) {
    normalized.errors = payload.detail.errors as Record<string, string[]>
  }

  return normalized
}

function getCookieLocale(): string | null {
  if (typeof document === 'undefined') {
    return null
  }

  const match = document.cookie.match(new RegExp(`${LOCALE_COOKIE}=([^;]+)`))
  if (!match) {
    return null
  }

  return decodeURIComponent(match[1])
}

function getPersistedLocale(): string | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const persistedState = localStorage.getItem('app-store')
    if (!persistedState) {
      return null
    }

    const parsed = JSON.parse(persistedState)
    return parsed?.state?.locale ?? null
  } catch {
    return null
  }
}

function resolveClientLocale(): string {
  const cookieLocale = getCookieLocale()
  if (cookieLocale) {
    return normalizeLocale(cookieLocale)
  }

  const storedLocale = getPersistedLocale()
  if (storedLocale) {
    return normalizeLocale(storedLocale)
  }

  if (typeof window !== 'undefined') {
    return normalizeLocale(window.navigator.language)
  }

  return DEFAULT_LOCALE
}

let hasRedirectedToLogin = false

function handleUnauthorizedAccess() {
  if (typeof window === 'undefined' || hasRedirectedToLogin) {
    return
  }

  hasRedirectedToLogin = true

  try {
    removeAuthToken()
  } catch (error) {
    console.error('Failed to remove auth token during unauthorized handling:', error)
  }

  try {
    localStorage.removeItem('app-store')
  } catch (error) {
    console.error('Failed to clear persisted store during unauthorized handling:', error)
  }

  window.location.replace(`/${resolveClientLocale()}/login`)
}

class ApiClient {
  private baseUrl: string
  private inFlightRequests = new Map<string, Promise<unknown>>()

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private buildRequestKey(method: string, url: string) {
    return `${method.toUpperCase()}:${url}`
  }

  private shouldDeduplicate(method: string) {
    const normalizedMethod = method.toUpperCase()
    return normalizedMethod === 'GET'
  }

  private async performFetch<T>(url: string, options: RequestInit, timeoutMs: number): Promise<T> {
    let response: Response

    try {
      response = await fetch(url, options)
    } catch (fetchError) {
      const error: ApiError = {
        message:
          fetchError instanceof Error && fetchError.name === 'AbortError'
            ? `API request timed out after ${Math.round(timeoutMs / 1000)}s.`
            : `Unable to reach API server at ${url}.`,
        status: 0,
        statusText: 'Network Error',
        url,
      }

      logApiDebug('API network error:', fetchError)
      throw error
    }

    const responseText = await response.text()

    if (!response.ok) {
      let parsedErrorPayload: unknown
      try {
        logApiDebug('API Error Response:', responseText)
        logApiDebug('Response status:', response.status)

        const responseHeaders = Object.fromEntries(response.headers.entries())
        if (Object.keys(responseHeaders).length > 0) {
          logApiDebug('Response headers:', responseHeaders)
        }

        if (responseText) {
          parsedErrorPayload = parseJsonWithRecovery<unknown>(responseText)
        }
      } catch (parseError) {
        logApiDebug('Failed to parse API error response:', parseError)
      }

      const normalizedErrorData = normalizeErrorPayload(parsedErrorPayload)

      const error: ApiError = {
        message: '',
        status: response.status,
        statusText: response.statusText,
        url,
        ...normalizedErrorData,
        response: {
          data: normalizedErrorData,
        },
      }

      error.message =
        error.message ||
        responseText ||
        `HTTP ${response.status}: ${response.statusText}`

      const hasAuthorizationHeader =
        options.headers instanceof Headers
          ? options.headers.has('Authorization')
          : options.headers instanceof Array
            ? options.headers.some(([key]) => key.toLowerCase() === 'authorization')
            : Boolean((options.headers as Record<string, string> | undefined)?.Authorization)

      if (response.status === 401 || response.status === 419 || (response.status === 403 && hasAuthorizationHeader)) {
        handleUnauthorizedAccess()
      }

      throw error
    }

    if (response.status === 204 || response.status === 205 || !responseText.trim()) {
      return {} as T
    }

    const contentType = response.headers.get('content-type') ?? ''

    if (!contentType || contentType.includes('application/json')) {
      try {
        return parseJsonWithRecovery<T>(responseText)
      } catch (err) {
        logApiDebug('Failed to parse JSON response:', err)
        logApiDebug('Response body:', responseText)
        throw err
      }
    }

    // Fallback: return raw text when server sends a non-JSON payload.
    return responseText as T
  }

  private async request<T>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<T> {
    const token = localStorage.getItem('auth_token')

    const headers = new Headers(options.headers)
    headers.set('Accept', 'application/json')

    if (options.body !== undefined && options.body !== null && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json')
    }

    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    const language = resolveClientLocale()
    headers.set('X-Language', language)
    headers.set('X-Locale', language)
    headers.set('Accept-Language', language)

    const requestTimeoutMs =
      typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
        ? options.timeoutMs
        : API_TIMEOUT_MS

    const requestOptions = { ...options }
    delete requestOptions.timeoutMs

    const requestInit: RequestInit = {
      ...requestOptions,
      headers,
      credentials: 'omit',
    }

    const abortController = new AbortController()
    const timeoutId = window.setTimeout(() => abortController.abort(), requestTimeoutMs)
    requestInit.signal = abortController.signal

    const url = `${this.baseUrl}${endpoint}`
    const method = (requestInit.method ?? 'GET').toUpperCase()
    requestInit.method = method

    try {
      if (!this.shouldDeduplicate(method)) {
        return await this.performFetch<T>(url, requestInit, requestTimeoutMs)
      }

      const requestKey = this.buildRequestKey(method, url)
      const inFlightRequest = this.inFlightRequests.get(requestKey)
      if (inFlightRequest) {
        return await (inFlightRequest as Promise<T>)
      }

      const dedupedRequest = this.performFetch<T>(url, requestInit, requestTimeoutMs).finally(() => {
        this.inFlightRequests.delete(requestKey)
      })

      this.inFlightRequests.set(requestKey, dedupedRequest)
      return await dedupedRequest
    } finally {
      window.clearTimeout(timeoutId)
    }
  }

  private buildQueryString(params: Record<string, unknown>): string {
    const searchParams = new URLSearchParams()

    const appendParam = (key: string, value: unknown) => {
      if (value === undefined || value === null) {
        return
      }

      if (Array.isArray(value)) {
        value.forEach((item) => {
          appendParam(`${key}[]`, item)
        })
        return
      }

      if (typeof value === 'object') {
        Object.entries(value as Record<string, unknown>).forEach(
          ([innerKey, innerValue]) => {
            appendParam(`${key}[${innerKey}]`, innerValue)
          }
        )
        return
      }

      const stringValue = String(value)
      if (stringValue.trim() === '') {
        return
      }

      searchParams.append(key, stringValue)
    }

    Object.entries(params).forEach(([key, value]) =>
      appendParam(key, value)
    )

    return searchParams.toString()
  }

  private buildEndpointWithQuery(
    endpoint: string,
    params?: Record<string, unknown>
  ) {
    if (!params) {
      return endpoint
    }

    const query = this.buildQueryString(params)
    if (!query) {
      return endpoint
    }

    const [path, hash = ''] = endpoint.split('#', 2)
    const separator =
      path.includes('?') && !path.endsWith('?') && !path.endsWith('&')
        ? '&'
        : path.includes('?')
          ? ''
          : '?'

    return `${path}${separator}${query}${hash ? `#${hash}` : ''}`
  }

  async getDataTable<TResponse>(
    endpoint: string,
    params?: Record<string, unknown>
  ) {
    const url = this.buildEndpointWithQuery(endpoint, params)
    return this.request<TResponse>(url)
  }

  async getDataTableMeta<TResponse>(endpoint: string) {
    return this.request<TResponse>(endpoint)
  }

  async get<TResponse>(endpoint: string, params?: Record<string, unknown>): Promise<TResponse> {
    const url = this.buildEndpointWithQuery(endpoint, params)
    return this.request<TResponse>(url)
  }

  async post<TResponse>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>
  ): Promise<TResponse> {
    return this.request<TResponse>(endpoint, {
      ...options,
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    })
  }

  async patch<TResponse>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>
  ): Promise<TResponse> {
    return this.request<TResponse>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    })
  }

  async put<TResponse>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>
  ): Promise<TResponse> {
    return this.request<TResponse>(endpoint, {
      ...options,
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
    })
  }

  async delete<TResponse>(endpoint: string): Promise<TResponse> {
    return this.request<TResponse>(endpoint, {
      method: 'DELETE',
    })
  }

  async getOptions<TResponse>(endpoint: string, params?: Record<string, unknown>) {
    const url = this.buildEndpointWithQuery(endpoint, params)
    return this.request<TResponse>(url)
  }

  async login(username: string, password: string) {
    return this.request<{
      token: string
      user: User
      permissions?: UserPermissions | null
      dashboard_route?: string
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
  }

  async logout() {
    return this.request('/auth/logout', {
      method: 'POST',
    })
  }

  async getCurrentUser() {
    return this.get<{
      user: User
      permissions?: UserPermissions | null
    }>('/auth/me')
  }

  async getAnalyticsCatalog() {
    return this.get<AnalyticsCatalogResponse>('/analytics/catalog')
  }

  async updateUserProfile(payload: { name?: string; email?: string }) {
    return this.patch<{ data: User }>('/auth/user', payload)
  }

  async updateUserPassword(payload: {
    current_password: string
    password: string
    password_confirmation: string
  }) {
    return this.post<{ data?: { success: boolean } }>('/auth/user/password', payload)
  }

  async updateUserAvatar(formData: FormData) {
    return this.post<{ data: { user: User } }>('/preferences/image', formData)
  }

  async getReports(params?: Record<string, unknown>) {
    return this.get<ReportListResponse>('/reports', params)
  }

  async getReportDetail(reportKey: string) {
    return this.get<ReportDetailResponse>(`/reports/${reportKey}`)
  }

  async saveReport(reportKey: string) {
    return this.post<{ data: { saved_keys: string[] } }>(
      `/reports/${reportKey}/save`
    )
  }

  async unsaveReport(reportKey: string) {
    return this.delete<{ data: { saved_keys: string[] } }>(
      `/reports/${reportKey}/save`
    )
  }

  async generateReport(reportKey: string, filters: Record<string, unknown>) {
    return this.post<GenerateReportResponse>(
      `/reports/${reportKey}/generate`,
      { filters }
    )
  }

  async getImports(params?: Record<string, unknown>) {
    return this.get<ImportListResponse>('/imports', params)
  }

  async getImportDetail(importKey: string) {
    return this.get<ImportDetailResponse>(`/imports/${importKey}`)
  }

  async saveImport(importKey: string) {
    return this.post<{ data: { saved_keys: string[] } }>(
      `/imports/${importKey}/save`
    )
  }

  async unsaveImport(importKey: string) {
    return this.delete<{ data: { saved_keys: string[] } }>(
      `/imports/${importKey}/save`
    )
  }

  async submitImport(importKey: string, formData: FormData) {
    return this.post<{ data: ImportExecutionEntry }>(
      `/imports/${importKey}/execute`,
      formData
    )
  }

  async getFleetVehicles(filters?: {
    region_id?: number | string
    status?: string
    search?: string
    type?: string
    page?: number
    per_page?: number
  }) {
    const params = new URLSearchParams()
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, String(value))
        }
      })
    }

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.request<FleetVehiclesResponse>(`/fleet/vehicles${query}`)
  }

  async getVehicleDetails(vehicleId: number) {
    return this.request<{ data: VehicleDetails }>(`/geo/vehicles/${vehicleId}`)
  }

  async getFleetVehicle(vehicleId: number) {
    return this.request<{ data: Vehicle }>(`/fleet/vehicles/${vehicleId}`)
  }

  async getVehicleHistory(vehicleId: number, startDate: string, endDate: string) {
    return this.request<{ data: unknown[] }>(`/geo/vehicles/${vehicleId}/history?start_date=${startDate}&end_date=${endDate}`)
  }

  async getFlespiHistory(vehicleId: number, range?: { preset?: 'hour' | 'day' | 'week' | 'month' | 'custom'; startDate?: string; endDate?: string }) {
    const params = new URLSearchParams()
    if (range?.preset) {
      params.set('range', range.preset)
    }
    if (range?.startDate) {
      params.set('start_date', range.startDate)
    }
    if (range?.endDate) {
      params.set('end_date', range.endDate)
    }
    const query = params.toString() ? `?${params.toString()}` : ''
    return this.request<FlespiHistoryResponse>(`/geo/vehicles/${vehicleId}/history/flespi${query}`)
  }

  async getVehicleTimeline(vehicleId: number, startDate: string, endDate: string) {
    const params = new URLSearchParams()
    params.set('start_date', startDate)
    params.set('end_date', endDate)
    return this.request<TimelineResponse>(`/geo/vehicles/${vehicleId}/timeline?${params.toString()}`)
  }

  async getVehicleChart(vehicleId: number, startDate: string, endDate: string) {
    const params = new URLSearchParams()
    params.set('start_date', startDate)
    params.set('end_date', endDate)
    return this.request<VehicleChartResponse>(`/geo/vehicles/${vehicleId}/chart?${params.toString()}`)
  }

  async getVehicleRouteStations(vehicleId: number) {
    return this.request<{ data: RouteStations | null }>(`/geo/vehicles/${vehicleId}/route-stations`)
  }

  async getVehicleTimelineMonitoring(filters?: {
    plate?: string
    type?: string
    status?: 'active' | 'idle' | 'stopped' | 'offline' | ''
    vehicle_status?: string
    route_status?: string
    route_start_date_to?: string
    page?: number
    per_page?: number
  }) {
    const params = new URLSearchParams()
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, String(value))
        }
      })
    }

    const query = params.toString() ? `?${params.toString()}` : ''
    return this.request<VehicleTimelineMonitoringResponse>(`/geo/vehicles/timeline-monitoring${query}`)
  }

  async getTelemetryByIdent(ident: number | string) {
    return this.request<{ data: TelemetryRecord }>(`/gps/telemetry/${ident}`)
  }

  async getTelemetryByIdents(idents: Array<number | string>, options?: { since?: number }) {
    const normalizedIdents = Array.from(
      new Set(idents.map((ident) => String(ident).trim()).filter((ident) => ident.length > 0))
    )

    const params = new URLSearchParams()
    if (normalizedIdents.length > 0) {
      params.set('idents', normalizedIdents.join(','))
    }
    if (options?.since) {
      params.set('since', String(options.since))
    }

    const query = params.toString()
    const suffix = query ? `?${query}` : ''

    return this.request<{
      data: TelemetryRecord[]
      meta?: {
        total_vehicles?: number
        returned_vehicles?: number
        server_timestamp?: number
        is_delta?: boolean
      }
    }>(`/gps/telemetry${suffix}`)
  }

  async getTelemetryForAllVehicles(options?: { since?: number }) {
    const params = new URLSearchParams()
    if (options?.since) {
      params.set('since', String(options.since))
    }
    const suffix = params.toString() ? `?${params.toString()}` : ''

    return this.request<{
      data: TelemetryRecord[]
      meta?: {
        total_vehicles?: number
        returned_vehicles?: number
        server_timestamp?: number
        is_delta?: boolean
      }
    }>(`/gps/telemetry${suffix}`)
  }

  async getGpsHistoryReplay(payload: {
    start_date: string
    end_date: string
    geofence_wkt: string
    geofence_name?: string
    device_ids?: Array<number | string>
    search?: string
    page?: number
    per_page?: number
    movement_filter?: "moving" | "static"
  }) {
    return this.post<{
      data: unknown[]
      meta?: {
        start_date?: string
        end_date?: string
        requested_end_date?: string
        limited_to_one_day?: boolean
        page?: number
        per_page?: number
        total?: number
        last_page?: number
        movement_filter?: "moving" | "static" | null
        found_vehicles?: Array<{
          vehicle_id: number
          vehicle_name: string
          vehicle_plate: string
          vehicle_type?: string | null
          movement_status?: "moving" | "static"
          uniqueid: string
          last_position?: {
            lat?: number | null
            lng?: number | null
            updated_at?: string | null
          }
        }>
      }
    }>(`/gps/history-replay`, payload)
  }

  async optimizeRoute(routeId: string | number) {
    return this.post(`/logistics/routes/${routeId}/optimize`)
  }

  async reverseRoute(routeId: string | number) {
    return this.post(`/logistics/routes/${routeId}/reverse`)
  }

  async duplicateRoute(routeId: string | number) {
    return this.post(`/logistics/routes/${routeId}/duplicate`)
  }

}

export const apiClient = new ApiClient(API_URL)
