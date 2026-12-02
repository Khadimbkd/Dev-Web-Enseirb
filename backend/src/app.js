const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const cors = require('cors');
const morgan = require('morgan');

const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const meRoutes = require('./routes/me');
const moviesRoutes = require('./routes/movies');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(morgan('dev'));

app.use('/health', healthRoutes);
app.use('/auth', authRoutes);
app.use('/me', meRoutes);
app.use('/movies', moviesRoutes);
app.get('/openapi.yaml', (req, res) => res.sendFile(path.join(__dirname, '..', 'openapi.yaml')));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(null, { swaggerOptions: { url: '/openapi.yaml' } }));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
