import React, { useState } from 'react';
import { Calendar, Clock, X, Save } from 'lucide-react';


const TIME_SLOTS = [
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
  '05:00 PM - 06:00 PM'
];

const BOOKING_STATUSES = ['draft', 'confirmed', 'cancelled', 'completed'];

const formatBookingId = (id) => {
  if (!id) return 'N/A';
  if (typeof id === 'object' && id.$oid) return id.$oid.slice(-8);
  return id.toString().slice(-8);
};

export default function BookingEditModal({ booking, onClose, onSave }) {
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState({
    bookingDate: booking?.bookingDate?.$date 
      ? new Date(booking.bookingDate.$date).toISOString().split('T')[0]
      : new Date(booking?.bookingDate).toISOString().split('T')[0],
    slotTime: booking?.slotTime || '',
    bookingStatus: booking?.bookingStatus || 'pending'
  });

  if (!booking) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const date = new Date(editData.bookingDate);
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const bookingDay = days[date.getDay()];

      const updatedData = {
        ...editData,
        bookingDay,
        _id: booking._id
      };

      await onSave(updatedData);
      onClose();
    } catch (error) {
      console.error('Error updating booking:', error);
      alert('Failed to update booking. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const getBookingDay = () => {
    const date = new Date(editData.bookingDate);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[date.getDay()];
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-300';
      case 'cancelled':
        return 'bg-red-50 text-red-700 border-red-300';
      case 'completed':
        return 'bg-blue-50 text-blue-700 border-blue-300';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-300';
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-2xl max-h-[90vh] w-full overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-slate-50 to-gray-50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Edit Booking</h2>
              <p className="text-sm text-slate-500 mt-1">
                Booking ID: {booking.bookingId}
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={isSaving}
              className="text-slate-400 hover:text-slate-600 p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
        <div className="p-6 space-y-6">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Customer Information</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500 mb-1">Name</p>
                <p className="text-sm font-medium text-slate-900">{booking.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Phone</p>
                <p className="text-sm font-medium text-slate-900">{booking.phone}</p>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-4 h-4 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Booking Schedule</h3>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Booking Date *
              </label>
              <input
                type="date"
                value={editData.bookingDate}
                onChange={(e) => setEditData({ ...editData, bookingDate: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-medium"
              />
              <p className="text-xs text-slate-500 mt-1.5">
                Selected day: <span className="font-semibold text-slate-700">{getBookingDay()}</span>
              </p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Time Slot *
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <select
                  value={editData.slotTime}
                  onChange={(e) => setEditData({ ...editData, slotTime: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-medium appearance-none bg-white"
                >
                  {TIME_SLOTS.map(slot => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Booking Day
              </label>
              <div className="w-full px-4 py-3 bg-gray-100 border-2 border-gray-200 rounded-lg text-sm font-medium text-slate-600">
                {getBookingDay()}
              </div>
              <p className="text-xs text-slate-500 mt-1.5">Auto-calculated from selected date</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Booking Status *
              </label>
              <div className="grid grid-cols-2 gap-3">
                {BOOKING_STATUSES.map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setEditData({ ...editData, bookingStatus: status })}
                    className={`px-4 py-3 rounded-lg text-sm font-semibold border-2 transition-all ${
                      editData.bookingStatus === status
                        ? getStatusColor(status) + ' shadow-sm'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-blue-900 mb-2">Update Summary</h4>
            <div className="space-y-1 text-sm text-blue-800">
              <p>• Reschedule to <span className="font-semibold">{new Date(editData.bookingDate).toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span></p>
              <p>• Time: <span className="font-semibold">{editData.slotTime}</span></p>
              <p>• Status: <span className="font-semibold">{editData.bookingStatus}</span></p>
            </div>
          </div>
        </div>
        <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="px-6 py-2.5 bg-white border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 hover:border-gray-400 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}