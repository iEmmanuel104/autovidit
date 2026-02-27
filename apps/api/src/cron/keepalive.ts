import { ping } from '../services/keepalive.service.js';

export async function keepalivePing() {
  await ping();
}
