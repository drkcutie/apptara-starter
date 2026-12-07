import express from 'express';
import { createOrder } from './orders/create-order';
import { listOrders } from './orders/list-orders';
import { createCustomer } from './customers/create-customer';
import { salesReport } from './reports/sales-report';

const app = express();
app.use(express.json());
app.post('/orders', async (req, res) => res.json(await createOrder(req.body)));
app.get('/orders', async (req, res) => res.json(await listOrders(req.query)));
app.post('/customers', async (req, res) => res.json(await createCustomer(req.body)));
app.get('/reports/sales', async (req, res) => res.json(await salesReport(req.query)));
app.listen(3000);
