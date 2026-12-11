import mongoose from 'mongoose'
import { Fieldupdate } from '../models/FieldupdateModel.js'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

// ---- Admin: one salesman's field updates for a day, shaped for map markers ----
// GET /fieldupdates/apigetfieldupdatemarkers?employeeId=<id>&selectedDate=YYYY-MM-DD
// Pinned where the salesman was when he submitted (GPS_Latitude / GPS_Longitude).
// Updates saved before the app started sending GPS have no pin; they are counted in `withoutLocation`.
export const getFieldUpdateMarkers = async (req, res) => {
  try {
    const { employeeId } = req.query
    const date = req.query.selectedDate || todayIST()
    if (!mongoose.isValidObjectId(employeeId)) {
      return res.status(400).send({ success: false, message: 'Invalid employee' })
    }
    if (!DATE_RE.test(date)) {
      return res.status(400).send({ success: false, message: 'Invalid date' })
    }

    // the IST calendar day, matched on when the update was actually saved
    const start = new Date(`${date}T00:00:00.000+05:30`)
    const end = new Date(`${date}T23:59:59.999+05:30`)

    const rows = await Fieldupdate.find({ Employee_ID: employeeId, createdAt: { $gte: start, $lte: end } })
      .sort({ createdAt: 1 })
      .lean()

    const ok = (n) => Number.isFinite(n) && Math.abs(n) > 0
    const located = rows.filter((r) => ok(r.GPS_Latitude) && ok(r.GPS_Longitude))

    const markers = located.map((r, i) => ({
      seq: i + 1,
      updateId: String(r._id),
      latitude: r.GPS_Latitude,
      longitude: r.GPS_Longitude,
      accuracy: r.GPS_Accuracy ?? null,
      submittedAt: r.createdAt,
      bunkName: r.Bunk_Name || '',
      oilCompany: r.Oil_Company || '',
      dealerName: r.Dealer_Name || '',
      dealerContact: r.Dealer_Contact || '',
      purpose: r.Purpose_of_Visit || '',
      notes: r.Visit_Notes || '',
      status: r.Status || '',
      address: r.Complete_Address || '',
      area: [r.City_Name, r.State_Name].filter(Boolean).join(', '),
      image: r.Visit_Image || '',
    }))

    res.send({ success: true, date, markers, totallength: markers.length, withoutLocation: rows.length - located.length })
  } catch (err) {
    console.error('Error fetching field update markers:', err)
    res.status(500).send({ success: false, message: 'Failed to fetch field update markers', error: err.message })
  }
}