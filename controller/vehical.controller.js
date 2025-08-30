import BookingModel from "../models/Booking.model.js";
import VehicleModel from "../models/Vehicle.model.js";


// Helper function to calculate ride duration
const calculateRideDuration = (fromPincode, toPincode) => {
  const fromNum = parseInt(fromPincode) || 0;
  const toNum = parseInt(toPincode) || 0;
  return Math.abs(toNum - fromNum) % 24;
}

export const createVehical = async (req, res)=>{
      try {
    const { name, capacityKg, tyres } = req.body;
    
    // Validation
    if (!name || !capacityKg || !tyres) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (typeof capacityKg !== 'number' || capacityKg <= 0) {
      return res.status(400).json({ error: 'Capacity must be a positive number' });
    }
    
    if (typeof tyres !== 'number' || tyres <= 0) {
      return res.status(400).json({ error: 'Tyres must be a positive number' });
    }
    
    const vehicle = new VehicleModel({ name, capacityKg, tyres });
    await vehicle.save();
    
    res.status(201).json(vehicle);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}


export const getAvailableVehicals = async(req, res)=>{
      try {
    const { capacityRequired, fromPincode, toPincode, startTime } = req.query;
    
    // Validation
    if (!capacityRequired || !fromPincode || !toPincode || !startTime) {
      return res.status(400).json({ error: 'All query parameters are required' });
    }
    
    const capacity = parseFloat(capacityRequired);
    const startDateTime = new Date(startTime);
    
    if (isNaN(capacity) || capacity <= 0) {
      return res.status(400).json({ error: 'Capacity must be a positive number' });
    }
    
    if (isNaN(startDateTime.getTime())) {
      return res.status(400).json({ error: 'Invalid start time format' });
    }
    
    // Calculate ride duration
    const estimatedRideDurationHours = calculateRideDuration(fromPincode, toPincode);
    const endTime = new Date(startDateTime.getTime() + estimatedRideDurationHours * 60 * 60 * 1000);
    
    // Find vehicles with sufficient capacity
    const vehicles = await VehicleModel.find({ capacityKg: { $gte: capacity } });
    
    // Check for overlapping bookings
    const availableVehicles = [];
    
    for (const vehicle of vehicles) {
      const overlappingBooking = await BookingModel.findOne({
        vehicleId: vehicle._id,
        $or: [
          {
            startTime: { $lt: endTime },
            endTime: { $gt: startDateTime }
          }
        ]
      });
      
      if (!overlappingBooking) {
        availableVehicles.push({
          ...vehicle.toObject(),
          estimatedRideDurationHours
        });
      }
    }
    
    res.json(availableVehicles);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}