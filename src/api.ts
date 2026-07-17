import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import config from './libs/config-store';

class JerayaAPI {
  private client: AxiosInstance;

  constructor() {
    const baseURL = process.env.JERAYA_API_URL || 'http://localhost:8080/api/apps';

    this.client = axios.create({
      baseURL,
      timeout: 15000,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use((req) => {
      const apiKey = config.get('apiKey') as string | undefined;
      if (apiKey) {
        req.headers.Authorization = `Bearer ${apiKey}`;
      }
      return req;
    });
  }

  getBaseId(): string {
    const baseId = config.get('baseId') as string | undefined;
    if (!baseId) {
      throw new Error('No Base ID found. Please run `jeraya login` first.');
    }
    return baseId;
  }

  async get<T = unknown>(path: string, params: Record<string, unknown> = {}): Promise<T> {
    const { data } = await this.client.get<T>(path, { params: { ...params, baseId: this.getBaseId() } });
    return data;
  }

  async post<T = unknown>(path: string, body: Record<string, unknown> | { append: Function }, options: AxiosRequestConfig = {}): Promise<T> {
    if (body && typeof (body as { append: Function }).append === 'function') {
      (body as { append: Function }).append('baseId', this.getBaseId());

      const { data } = await this.client.post<T>(path, body, options);

      return data;
    }

    const { data } = await this.client.post<T>(path, { ...body, baseId: this.getBaseId() }, options);

    return data;
  }

  async put<T = unknown>(path: string, body: Record<string, unknown> = {}): Promise<T> {
    const { data } = await this.client.put<T>(path, { ...body, baseId: this.getBaseId() });
    return data;
  }

  async delete<T = unknown>(path: string): Promise<T> {
    const { data } = await this.client.delete<T>(path, { data: { baseId: this.getBaseId() } });
    return data;
  }
}

export = new JerayaAPI();
