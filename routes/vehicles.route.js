import express from 'express'
const VehicalsRoute = express.Router();

import { createVehical, getAvailableVehicals } from '../controller/vehical.controller.js';

// Add new vehicle
VehicalsRoute.post('/', createVehical);

// Get available vehicles
VehicalsRoute.get('/available', getAvailableVehicals);



export default VehicalsRoute;