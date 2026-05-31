require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const connectDB = require('./src/config/db');
const routes = require('./src/routes/user.routes');
const { notFound, errorHandler } = require('./src/middleware/isAuthentication');

connectDB();
const app = express();
app.use(express.json());
app.use(morgan('dev'));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
