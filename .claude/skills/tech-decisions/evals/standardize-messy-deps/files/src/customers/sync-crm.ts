import fetch from 'node-fetch';
import dayjs from 'dayjs';
import { z } from 'zod';

const crmResponse = z.object({ ok: z.boolean() });

export async function syncCustomerToCrm(customer: { id: string; email: string }) {
  const res = await fetch(`${process.env.CRM_URL}/contacts`, { method: 'POST', body: JSON.stringify({ ...customer, syncedAt: dayjs().toISOString() }), headers: { 'content-type': 'application/json' } });
  return crmResponse.parse(await res.json());
}
