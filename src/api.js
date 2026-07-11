const axios = require('axios');
const Configstore = require('configstore');

const config = new Configstore('jeraya');

class JerayaAPI {
  constructor() {
    this.client = axios.create({
      // baseURL: 'https://api.jeraya.com/v1',
      baseURL: 'http://localhost:8080/api/apps',
      timeout: 15000,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use((req) => {
      const token = config.get('apiToken');
      if (token) {
        req.headers.Authorization = `Bearer ${token}`;
      }
      return req;
    });
  }

  getBaseId() {
    const baseId = config.get('baseId');
    if (!baseId) {
      throw new Error('No Base ID found. Please run `jeraya login` first.');
    }
    return baseId;
  }

  async get(path, params = {}) {
    const { data } = await this.client.get(path, { params, baseId: this.getBaseId() });
    return data;
  }

  async post(path, body = {}, options = {}) {
    if (body && typeof body.append === 'function') {
      body.append('baseId', this.getBaseId());

      const { data } = await this.client.post(
        path,
        body,
        options,
      );

      return data;
    }

    const { data } = await this.client.post(
      path,
      {
        ...body,
        baseId: this.getBaseId(),
      },
      options,
    );

    return data;
  }

  async put(path, body = {}) {
    const { data } = await this.client.put(path, { ...body, baseId: this.getBaseId() });
    return data;
  }

  async delete(path) {
    const { data } = await this.client.delete(path, { data: { baseId: this.getBaseId() } });
    return data;
  }
}

module.exports = new JerayaAPI();
