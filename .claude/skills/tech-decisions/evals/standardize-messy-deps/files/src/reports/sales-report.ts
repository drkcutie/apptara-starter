import * as yup from 'yup';
import got from 'got';
import _ from 'underscore';
import moment from 'moment';
import { db } from '../lib/db';

const reportQuery = yup.object({ month: yup.string().matches(/^\d{4}-\d{2}$/).required() });

export async function salesReport(query: unknown) {
  const { month } = await reportQuery.validate(query);
  const start = moment(month, 'YYYY-MM').startOf('month');
  const rows = await db('orders').where('created_at', '>=', start.toDate()).andWhere('created_at', '<', start.clone().add(1, 'month').toDate());
  const fx = await got('https://fx.example.com/latest').json<{ rate: number }>();
  return _.groupBy(rows.map((r: any) => ({ ...r, totalUsd: r.total * fx.rate })), 'customer_id');
}
