import mongoose from 'mongoose'
import db from "../config/db.js";

// A fuel station / dealer being considered for a food court
export const SITE_STATUSES = ['to_visit', 'visited', 'interested', 'negotiating', 'finalised', 'rejected'];

const SiteProspectSchema = mongoose.Schema({
  key: { type: String, required: true, unique: true }, // same key as the map item: s:<id> | d:<id> | g:<placeId>
  name: String,
  vicinity: String,
  company: String,
  state: String,
  district: String,
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  isHighway: Boolean,
  is24h: Boolean,

  status: { type: String, enum: SITE_STATUSES, default: 'to_visit' },
  areaSqft: Number,
  polygon: [{ _id: false, lat: Number, lng: Number }], // outline measured on the satellite map
  parkingCars: Number,
  ownerName: String,
  ownerPhone: String,
  expectedRent: Number, // per month
  foodNearby: Number,   // restaurants / cafes within 1 km
  notes: String,
  updatedBy: String,
}, { timestamps: true })

const SiteProspect = db.model('siteprospects', SiteProspectSchema)
export { SiteProspect }
