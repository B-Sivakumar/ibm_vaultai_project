import express from 'express';
import mongoose from 'mongoose'; // <-- Add this import
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import credentialRoutes from './routes/credentials.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));
app.use(express.json());
// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/credentials', credentialRoutes);

// --- ADD MONGODB CONNECTION HERE ---
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Cloud Database Connected Successfully!'))
  .catch((err) => console.error('❌ Database Connection Error:', err.message));
// ------------------------------------

app.get('/api/test', (req, res) => {
  res.json({ message: "VaultAI backend is online and running completely from scratch!" });
});

app.listen(PORT, () => {
  console.log(`🚀 Server successfully started on http://localhost:${PORT}`);
});