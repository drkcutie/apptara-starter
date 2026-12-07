import Joi from 'joi';
import moment from 'moment';
import { db } from '../lib/db';

const querySchema = Joi.object({ from: Joi.date(), to: Joi.date() });

export async function listOrders(query: unknown) {
  const { value } = querySchema.validate(query);
  const from = moment(value.from).startOf('day');
  const to = moment(value.to).endOf('day');
  return db('orders').whereBetween('created_at', [from.toDate(), to.toDate()]);
}
