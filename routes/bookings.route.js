import express from 'express'
const BookingRoute = express.Router();

import { createBooking, deleteBooking, getBooking } from '../controller/booking.controller.js';

// Create a booking
BookingRoute.post('/', createBooking);

// Delete a booking
BookingRoute.delete('/:id', deleteBooking);

// Get all bookings
BookingRoute.get('/', getBooking);

export default BookingRoute;