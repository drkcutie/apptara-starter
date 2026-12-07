import Joi from 'joi';
import moment from 'moment';
import { v4 as uuidv4 } from 'uuid';
import _ from 'lodash';
import { http } from '../lib/http';
import { db } from '../lib/db';
import { logger } from '../lib/logger';

const orderSchema = Joi.object({
  customerId: Joi.string().required(),
  items: Joi.array().items(Joi.object({ sku: Joi.string().required(), qty: Joi.number().integer().min(1) })).min(1),
  deliverBy: Joi.date().optional(),
});

export async function createOrder(input: unknown) {
  const { value, error } = orderSchema.validate(input);
  if (error) throw error;
  const id = uuidv4();
  const deliverBy = value.deliverBy ? moment(value.deliverBy).endOf('day').toDate() : moment().add(3, 'days').toDate();
  try {
    await http.post('/inventory/reserve', { items: value.items });
  } catch (e) {
    logger.error('reserve failed', e);
    throw e;
  }
  await db('orders').insert({ id, customer_id: value.customerId, deliver_by: deliverBy, lines: JSON.stringify(_.uniqBy(value.items, 'sku')) });
  return { id };
}
