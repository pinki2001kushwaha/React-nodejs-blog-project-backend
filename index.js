// server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/blogs');

const app = express();


connectDB();


app.use(cors());
app.use(express.json()); 


app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


app.use('/api/auth', authRoutes);
app.use('/api/blogs', postRoutes);


app.get('/', (req, res) => res.send('Backend (MongoDB) running'));

// start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
