import React from 'react';

const formatBookingId = (id) => {
  if (!id) return 'N/A';
  if (typeof id === 'object' && id.$oid) return id.$oid.slice(-8);
  return id.toString().slice(-8);
};

export default function BookingDetailModal({ booking, onClose }) {
  if (!booking) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Booking Details</h2>
            <button
              onClick={onClose}
              className="text-slate-400  p-2 hover:bg-gray-100 rounded-lg transition-colors text-2xl leading-none cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Booking ID</p>
              <p className="text-sm font-mono font-semibold text-slate-900">
                {booking.bookingId}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Payment ID</p>
              <p className="text-sm font-mono text-slate-900">{booking.paymentId || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Booking Status</p>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                booking.bookingStatus === 'confirmed'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : booking.bookingStatus === 'cancelled'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}>
                {booking.bookingStatus}
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Booking Day</p>
              <p className="text-sm text-slate-900">{booking.bookingDay || 'N/A'}</p>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Customer Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Name</p>
                <p className="text-sm text-slate-900">{booking.name}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Email</p>
                <p className="text-sm text-slate-900">{booking.email}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Phone</p>
                <p className="text-sm text-slate-900">{booking.phone}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Location</p>
                <p className="text-sm text-slate-900">{booking.state}, {booking.pincode}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Address</p>
                <p className="text-sm text-slate-900">
                  {booking.address1}
                  {booking.address2 && `, ${booking.address2}`}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Booking Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Date</p>
                <p className="text-sm text-slate-900">
                  {new Date(booking.bookingDate.$date || booking.bookingDate).toLocaleDateString('en-IN', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Time Slot</p>
                <p className="text-sm text-slate-900">{booking.slotTime}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Base Charge</p>
                <p className="text-sm text-slate-900">₹{booking.baseCharge}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">GST Amount</p>
                <p className="text-sm text-slate-900">₹{booking.gstAmount}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Total Amount</p>
                <p className="text-lg font-bold text-slate-900">₹{booking.totalAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Payment Status</p>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                  booking.paymentStatus === 'completed'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {booking.paymentStatus}
                </span>
              </div>
              {booking.createdAt && (
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Created At</p>
                  <p className="text-sm text-slate-900">
                    {new Date(booking.createdAt.$date || booking.createdAt).toLocaleString('en-IN', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}