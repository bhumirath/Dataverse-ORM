export class DataverseApiClient {
  constructor(
    private readonly orgUrl: string,
    private readonly token: string
  ) {}

  private get baseUrl(): string {
    return `${this.orgUrl.replace(/\/$/, '')}/api/data/v9.2`
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'OData-MaxVersion': '4.0',
      'OData-Version': '4.0',
    }
  }

  async get<T>(path: string): Promise<T | null> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: this.headers(),
    })
    if (res.status === 404) return null
    if (!res.ok) {
      const body = await res.text()
      throw new Error(`GET ${path} failed (${res.status}): ${body}`)
    }
    return res.json() as Promise<T>
  }

  async post<T>(path: string, body: object): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const errBody = await res.text()
      throw new Error(`POST ${path} failed (${res.status}): ${errBody}`)
    }
    const text = await res.text()
    return (text ? JSON.parse(text) : {}) as T
  }

  async tableExists(logicalName: string): Promise<boolean> {
    const result = await this.get(`/EntityDefinitions(LogicalName='${logicalName}')`)
    return result !== null
  }

  async getTableMetadataId(logicalName: string): Promise<string | null> {
    const result = await this.get<{ MetadataId: string }>(
      `/EntityDefinitions(LogicalName='${logicalName}')?$select=MetadataId`
    )
    return result?.MetadataId ?? null
  }
}
