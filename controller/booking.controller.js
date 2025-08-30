import BookingModel from "../models/Booking.model.js";
import VehicleModel from "../models/Vehicle.model.js";



// Helper function to calculate ride duration
const calculateRideDuration = (fromPincode, toPincode) =>{
  const fromNum = parseInt(fromPincode) || 0;
  const toNum = parseInt(toPincode) || 0;
  return Math.abs(toNum - fromNum) % 24;
}


export const createBooking = async (req, res) =>{
      try {
        const { vehicleId, fromPincode, toPincode, startTime, customerId } = req.body;
        
        // Validation
        if (!vehicleId || !fromPincode || !toPincode || !startTime || !customerId) {
          return res.status(400).json({ error: 'All fields are required' });
        }
        
        const startDateTime = new Date(startTime);
        if (isNaN(startDateTime.getTime())) {
          return res.status(400).json({ error: 'Invalid start time format' });
        }
        
        // Check if vehicle exists
        const vehicle = await VehicleModel.findById(vehicleId);
        if (!vehicle) {
          return res.status(404).json({ error: 'Vehicle not found' });
        }
        
        // Calculate ride duration and end time
        const estimatedRideDurationHours = calculateRideDuration(fromPincode, toPincode);
        const endTime = new Date(startDateTime.getTime() + estimatedRideDurationHours * 60 * 60 * 1000);
        
        // Check for overlapping bookings (race condition prevention)
        const overlappingBooking = await BookingModel.findOne({
          vehicleId,
          $or: [
            {
              startTime: { $lt: endTime },
              endTime: { $gt: startDateTime }
            }
          ]
        });
        
        if (overlappingBooking) {
          return res.status(409).json({ error: 'Vehicle is already booked for the requested time slot' });
        }
        
        // Create booking
        const booking = new BookingModel({
          vehicleId,
          fromPincode,
          toPincode,
          startTime: startDateTime,
          endTime,
          customerId,
          estimatedRideDurationHours
        });
        
        await booking.save();
        
        // Populate vehicle details in response
        await BookingModel.populate('vehicleId');
        
        res.status(201).json(booking);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
}

export const deleteBooking = async (req, res)=>{
      try {
        const booking = await BookingModel.findByIdAndDelete(req.params.id);
        
        if (!booking) {
          return res.status(404).json({ error: 'Booking not found' });
        }
        
        res.json({ message: 'Booking deleted successfully' });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
}


export const getBooking = async (req, res)=>{
    try {
    const bookings = await BookingModel.find().populate('vehicleId');
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}