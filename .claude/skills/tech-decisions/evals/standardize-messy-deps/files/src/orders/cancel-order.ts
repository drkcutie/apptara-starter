import Joi from 'joi';
import moment from 'moment';
import { http } from '../lib/http';
import { db } from '../lib/db';

export async function cancelOrder(id: string) {
  Joi.assert(id, Joi.string().uuid());
  const order = await db('orders').where({ id }).first();
  if (moment().diff(moment(order.created_at), 'hours') > 24) throw new Error('too late to cancel');
  await http.post('/inventory/release', { orderId: id });
  await db('orders').where({ id }).update({ status: 'cancelled' });
}
