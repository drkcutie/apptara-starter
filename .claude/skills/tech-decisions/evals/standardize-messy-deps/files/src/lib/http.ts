import axios from 'axios';
export const http = axios.create({ baseURL: process.env.UPSTREAM_URL, timeout: 5000 });
