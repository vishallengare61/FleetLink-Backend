import Joi from 'joi';

// Validation schemas
const vehicleSchema = Joi.object({
  name: Joi.string().min(2).max(100).required().messages({
    'string.empty': 'Vehicle name is required',
    'string.min': 'Vehicle name must be at least 2 characters long',
    'string.max': 'Vehicle name cannot exceed 100 characters'
  }),
  capacityKg: Joi.number().min(1).max(50000).required().messages({
    'number.base': 'Capacity must be a number',
    'number.min': 'Capacity must be at least 1 kg',
    'number.max': 'Capacity cannot exceed 50,000 kg',
    'any.required': 'Vehicle capacity is required'
  }),
  tyres: Joi.number().integer().min(2).max(18).required().messages({
    'number.base': 'Number of tyres must be a number',
    'number.integer': 'Number of tyres must be a whole number',
    'number.min': 'Vehicle must have at least 2 tyres',
    'number.max': 'Vehicle cannot have more than 18 tyres',
    'any.required': 'Number of tyres is required'
  }),
  licensePlate: Joi.string().optional().allow('').pattern(/^[A-Z0-9-]+$/).messages({
    'string.pattern.base': 'License plate must contain only uppercase letters, numbers, and hyphens'
  }),
  registrationNumber: Joi.string().optional().allow('')
});

const availabilityQuerySchema = Joi.object({
  capacityRequired: Joi.number().min(1).required().messages({
    'number.base': 'Capacity required must be a number',
    'number.min': 'Capacity required must be at least 1 kg',
    'any.required': 'Capacity required is mandatory'
  }),
  fromPincode: Joi.string().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'From pincode must be exactly 6 digits',
    'any.required': 'From pincode is required'
  }),
  toPincode: Joi.string().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'To pincode must be exactly 6 digits',
    'any.required': 'To pincode is required'
  }),
  startTime: Joi.string().isoDate().required().messages({
    'string.isoDate': 'Start time must be a valid ISO date string',
    'any.required': 'Start time is required'
  })
});

const bookingSchema = Joi.object({
  vehicleId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.pattern.base': 'Vehicle ID must be a valid MongoDB ObjectId',
    'any.required': 'Vehicle ID is required'
  }),
  customerId: Joi.string().min(2).max(50).required().messages({
    'string.min': 'Customer ID must be at least 2 characters',
    'string.max': 'Customer ID cannot exceed 50 characters',
    'any.required': 'Customer ID is required'
  }),
  fromPincode: Joi.string().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'From pincode must be exactly 6 digits',
    'any.required': 'From pincode is required'
  }),
  toPincode: Joi.string().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'To pincode must be exactly 6 digits',
    'any.required': 'To pincode is required'
  }),
  startTime: Joi.string().isoDate().required().messages({
    'string.isoDate': 'Start time must be a valid ISO date string',
    'any.required': 'Start time is required'
  }),
  contactNumber: Joi.string().pattern(/^\d{10}$/).optional().messages({
    'string.pattern.base': 'Contact number must be exactly 10 digits'
  }),
  notes: Joi.string().max(500).optional().allow('').messages({
    'string.max': 'Notes cannot exceed 500 characters'
  }),
  cargo: Joi.object({
    type: Joi.string().valid('general', 'fragile', 'hazardous', 'perishable', 'electronics').optional(),
    weight: Joi.number().min(0).optional(),
    description: Joi.string().max(200).optional().allow('')
  }).optional()
});

// Middleware factory function
const createValidationMiddleware = (schema, source = 'body') => {
  return (req, res, next) => {
    const dataToValidate = source === 'query' ? req.query : req.body;
    
    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errorMessages,
        timestamp: new Date().toISOString()
      });
    }

    // Replace the original data with validated and sanitized data
    if (source === 'query') {
      req.query = value;
    } else {
      req.body = value;
    }
    
    next();
  };
};

// Custom validation for date ranges
const validateFutureDate = (req, res, next) => {
  const { startTime } = req.body.startTime ? req.body : req.query;
  
  if (startTime) {
    const start = new Date(startTime);
    const now = new Date();
    
    if (start <= now) {
      return res.status(400).json({
        success: false,
        message: 'Start time must be in the future',
        timestamp: new Date().toISOString()
      });
    }
    
    // Check if start time is too far in the future (e.g., more than 1 year)
    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
    
    if (start > oneYearFromNow) {
      return res.status(400).json({
        success: false,
        message: 'Start time cannot be more than 1 year in the future',
        timestamp: new Date().toISOString()
      });
    }
  }
  
  next();
};

// Custom validation for pincode logic
const validatePincodeRoute = (req, res, next) => {
  const { fromPincode, toPincode } = req.body.fromPincode ? req.body : req.query;
  
  if (fromPincode && toPincode) {
    if (fromPincode === toPincode) {
      return res.status(400).json({
        success: false,
        message: 'From and to pincodes cannot be the same',
        timestamp: new Date().toISOString()
      });
    }
    
    // Additional validation for known invalid pincode ranges
    const from = parseInt(fromPincode);
    const to = parseInt(toPincode);
    
    // Basic Indian pincode validation (starts with 1-9)
    if (from < 100000 || to < 100000 || from > 999999 || to > 999999) {
      return res.status(400).json({
        success: false,
        message: 'Pincodes must be valid 6-digit Indian postal codes',
        timestamp: new Date().toISOString()
      });
    }
  }
  
  next();
};

// Export validation middlewares
export const validateVehicle = createValidationMiddleware(vehicleSchema);
export const validateAvailabilityQuery = createValidationMiddleware(availabilityQuerySchema, 'query');
export const validateBooking = createValidationMiddleware(bookingSchema);

export { validateFutureDate, validatePincodeRoute };

// Export schemas for testing
export { vehicleSchema as vehicleValidationSchema, availabilityQuerySchema, bookingSchema as bookingValidationSchema };