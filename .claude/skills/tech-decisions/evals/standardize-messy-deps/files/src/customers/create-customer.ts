import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { format } from 'date-fns';
import pino from 'pino';
import { db } from '../lib/db';

const log = pino();
const customerSchema = z.object({ name: z.string().min(1), email: z.string().email(), birthday: z.coerce.date().optional() });

export async function createCustomer(input: unknown) {
  const parsed = customerSchema.parse(input);
  const id = randomUUID();
  await db('customers').insert({ id, name: parsed.name, email: parsed.email, birthday: parsed.birthday ? format(parsed.birthday, 'yyyy-MM-dd') : null });
  log.info({ id }, 'customer created');
  return { id };
}
