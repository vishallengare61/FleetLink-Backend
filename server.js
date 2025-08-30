import express from 'express'
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from "dotenv"
import BookingRoute from './routes/bookings.route.js';
import VehicalsRoute from './routes/vehicles.route.js';
dotenv.config();


const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/vehicles', VehicalsRoute);
app.use('/api/bookings', BookingRoute);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ message: 'Server is running' });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fleetlink', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('Connected to MongoDB');
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
})
.catch((error) => {
  console.error('MongoDB connection error:', error);
});

