/**
 * FleetLink Ride Duration Calculator
 * Provides both simplified and enhanced logic for calculating ride durations
 */

/**
 * Simplified ride duration calculation as per requirements
 * Formula: Math.abs(parseInt(toPincode) - parseInt(fromPincode)) % 24
 */
export const calculateSimpleRideDuration = (fromPincode, toPincode) => {
  if (!fromPincode || !toPincode) {
    throw new Error('Both fromPincode and toPincode are required');
  }
  
  const from = parseInt(fromPincode);
  const to = parseInt(toPincode);
  
  if (isNaN(from) || isNaN(to)) {
    throw new Error('Pincodes must be valid numbers');
  }
  
  const duration = Math.abs(to - from) % 24;
  return Math.max(duration, 0.5); // Minimum 30 minutes
};

/**
 * Enhanced ride duration calculation for more realistic estimates
 * Considers traffic patterns, route complexity, and vehicle type
 */
export const calculateEnhancedRideDuration = (fromPincode, toPincode, vehicleType = 'truck', options = {}) => {
  const baseDuration = calculateSimpleRideDuration(fromPincode, toPincode);
  
  // Traffic multipliers based on time of day
  const hour = new Date(options.startTime || Date.now()).getHours();
  const trafficMultiplier = getTrafficMultiplier(hour);
  
  // Vehicle type multipliers
  const vehicleMultipliers = {
    pickup: 0.8,    // Faster, more agile
    van: 0.9,       // Slightly slower than pickup
    truck: 1.0,     // Baseline
    trailer: 1.3    // Slower due to size and weight
  };
  
  const vehicleMultiplier = vehicleMultipliers[vehicleType] || 1.0;
  
  // Route complexity based on pincode difference
  const pincodeDiff = Math.abs(parseInt(toPincode) - parseInt(fromPincode));
  const complexityMultiplier = getRouteComplexity(pincodeDiff);
  
  let enhancedDuration = baseDuration * trafficMultiplier * vehicleMultiplier * complexityMultiplier;
  
  // Apply minimum and maximum bounds
  enhancedDuration = Math.max(enhancedDuration, 0.5); // Min 30 minutes
  enhancedDuration = Math.min(enhancedDuration, 48);   // Max 48 hours
  
  return Math.round(enhancedDuration * 100) / 100; // Round to 2 decimal places
};

/**
 * Get traffic multiplier based on hour of day
 */
const getTrafficMultiplier = (hour) => {
  // Peak hours: 7-10 AM and 5-8 PM
  if ((hour >= 7 && hour <= 10) || (hour >= 17 && hour <= 20)) {
    return 1.5; // 50% longer during peak hours
  }
  // Night hours: 10 PM - 5 AM
  if (hour >= 22 || hour <= 5) {
    return 0.8; // 20% faster during night
  }
  // Regular hours
  return 1.0;
};

/**
 * Get route complexity multiplier based on pincode difference
 */
const getRouteComplexity = (pincodeDiff) => {
  if (pincodeDiff < 1000) return 0.9;      // Local routes
  if (pincodeDiff < 10000) return 1.0;     // Regional routes
  if (pincodeDiff < 100000) return 1.2;    // Inter-state routes
  return 1.4; // Cross-country routes
};

/**
 * Calculate estimated cost based on duration and distance
 */
export const calculateEstimatedCost = (duration, fromPincode, toPincode, vehicleType = 'truck') => {
  const distance = Math.abs(parseInt(toPincode) - parseInt(fromPincode));
  
  const baseRates = {
    pickup: 40,   // ₹40 per hour
    van: 60,      // ₹60 per hour
    truck: 80,    // ₹80 per hour
    trailer: 120  // ₹120 per hour
  };
  
  const hourlyRate = baseRates[vehicleType] || baseRates.truck;
  const distanceRate = 2; // ₹2 per pincode unit difference
  
  const timeCost = duration * hourlyRate;
  const distanceCost = distance * distanceRate;
  const fuelSurcharge = timeCost * 0.15; // 15% fuel surcharge
  
  const totalCost = timeCost + distanceCost + fuelSurcharge;
  return Math.round(totalCost * 100) / 100;
};

/**
 * Validate pincode format
 */
export const isValidPincode = (pincode) => {
  return /^\d{6}$/.test(pincode);
};

/**
 * Get estimated arrival time
 */
export const getEstimatedArrival = (startTime, duration) => {
  const start = new Date(startTime);
  const arrivalTime = new Date(start.getTime() + (duration * 60 * 60 * 1000));
  return arrivalTime;
};

/**
 * Format duration for display
 */
export const formatDuration = (hours) => {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  
  if (h === 0) return `${m} minutes`;
  if (m === 0) return `${h} hours`;
  return `${h} hours ${m} minutes`;
};

export default {
  calculateSimpleRideDuration,
  calculateEnhancedRideDuration,
  calculateEstimatedCost,
  isValidPincode,
  getEstimatedArrival,
  formatDuration
};