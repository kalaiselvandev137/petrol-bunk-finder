// Soft limit: more than 3 requests in a calendar month (IST) only shows a warning, never blocks.
export const REQUEST_LIMIT = 3

const IST = 5.5 * 3600 * 1000
const monthOf = (d) => new Date(new Date(d).getTime() + IST).toISOString().slice(0, 7)
const monthStart = (d) => new Date(new Date(`${monthOf(d)}-01T00:00:00Z`).getTime() - IST)
const idOf = (doc) => String(doc.Employee?._id || doc.Employee)

// Adds RequestNo (1, 2, 3 …) and OverLimit to lean request documents. Cancelled ones don't count.
export const withRequestNo = async (Model, docs) => {
  if (!docs.length) return docs
  const all = await Model.find({
    Employee: { $in: [...new Set(docs.map(idOf))] },
    Status: { $ne: 'Cancelled' },
    createdAt: { $gte: monthStart(Math.min(...docs.map((d) => new Date(d.createdAt).getTime()))) },
  }).select('Employee createdAt').sort({ createdAt: 1 }).lean()
  const seen = {}
  const numbers = {}
  for (const r of all) {
    const key = `${r.Employee}|${monthOf(r.createdAt)}`
    seen[key] = (seen[key] || 0) + 1
    numbers[String(r._id)] = seen[key]
  }
  return docs.map((d) => {
    const no = numbers[String(d._id)]
    return { ...d, RequestNo: no, OverLimit: no > REQUEST_LIMIT }
  })
}

// How many requests this employee has already sent this month
export const usedThisMonth = (Model, employeeId) =>
  Model.countDocuments({ Employee: employeeId, Status: { $ne: 'Cancelled' }, createdAt: { $gte: monthStart(Date.now()) } })
