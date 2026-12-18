const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Serve uploaded proof-of-payment images
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
// Serve product images if requested from API host
app.use('/images', express.static(path.join(__dirname, '..', 'images')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'anykoyari-sql-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.listen(PORT, () => {
  console.log(`Anykoyari SQL backend running at http://localhost:${PORT}`);
});
