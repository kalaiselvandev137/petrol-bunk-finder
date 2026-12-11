
// import React from 'react';
// import { Search, Eye, Edit2 } from 'lucide-react';

// const formatBookingId = (id) => {
//   if (!id) return 'N/A';
//   if (typeof id === 'object' && id.$oid) return id.$oid.slice(-8);
//   return id.toString().slice(-8);
// };

// const formatDate = (date) => {
//   if (!date) return 'N/A';
//   const dateObj = date.$date ? new Date(date.$date) : new Date(date);
//   return dateObj.toLocaleDateString('en-IN', {
//     month: 'short',
//     day: 'numeric',
//     year: 'numeric'
//   });
// };

// export default function BookingTable({ bookings, loading, onViewDetails, onEdit }) {
//   if (bookings.length === 0) {
//     return (
//       <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
//         <div className="max-w-sm mx-auto">
//           <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
//             <Search className="w-8 h-8 text-gray-400" />
//           </div>
//           <h3 className="text-lg font-semibold text-slate-900 mb-2">No bookings found</h3>
//           <p className="text-slate-500 text-sm">Try adjusting your search or filter criteria</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <>
//       {/* Desktop Table View */}
//       <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
//         {loading && (
//           <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
//             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
//           </div>
//         )}
//         <div className="overflow-x-auto">
//           <table className="w-full table-fixed">
//             <colgroup>
//               <col style={{ width: '10%' }} />
//               <col style={{ width: '15%' }} />
//               <col style={{ width: '13%' }} />
//               <col style={{ width: '15%' }} />
//               <col style={{ width: '13%' }} />
//               <col style={{ width: '10%' }} />
//               <col style={{ width: '12%' }} />
//             </colgroup>
//             <thead>
//               <tr className="bg-gray-50 border-b border-gray-200">
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Booking ID</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Customer</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Contact</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Schedule</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Amount</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
//                 </th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-gray-200">
//               {bookings.map((booking) => (
//                 <tr key={booking._id} className="hover:bg-gray-50 transition-colors h-20">
//                   <td className="px-4 py-4">
//                     <div className="truncate">
//                       <span className="text-sm font-mono font-semibold text-slate-900">
//                         {booking.bookingId}
//                       </span>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="overflow-hidden">
//                       <p className="text-sm font-semibold text-slate-900 truncate">{booking.name}</p>
//                       <p className="text-xs text-slate-500 truncate">{booking.email}</p>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="overflow-hidden">
//                       <p className="text-sm text-slate-900 truncate">{booking.phone}</p>
//                       <p className="text-xs text-slate-500 truncate">{booking.state}, {booking.pincode}</p>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="overflow-hidden">
//                       <p className="text-sm font-medium text-slate-900 truncate">
//                         {formatDate(booking.bookingDate)}
//                       </p>
//                       <p className="text-xs text-slate-500 truncate">{booking.slotTime}</p>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="overflow-hidden">
//                       <p className="text-sm font-bold text-slate-900 truncate">₹{booking.totalAmount.toFixed(2)}</p>
//                       <p className="text-xs text-slate-500 truncate">Base: ₹{booking.baseCharge}</p>
//                       <span className={`inline-block text-xs font-medium ${
//                         booking.paymentStatus === 'completed' ? 'text-emerald-600' : 'text-amber-600'
//                       }`}>
//                         {booking.paymentStatus === 'completed' ? 'Paid' : 'Pending'}
//                       </span>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="flex items-center">
//                       <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
//                         booking.bookingStatus === 'confirmed'
//                           ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
//                           : booking.bookingStatus === 'cancelled'
//                           ? 'bg-red-50 text-red-700 border border-red-200'
//                           : 'bg-amber-50 text-amber-700 border border-amber-200'
//                       }`}>
//                         {booking.bookingStatus}
//                       </span>
//                     </div>
//                   </td>
//                   <td className="px-4 py-4">
//                     <div className="flex items-center gap-2">
//                       <button
//                         onClick={() => onViewDetails(booking)}
//                         className="inline-flex items-center text-slate-600 hover:text-slate-900 transition-colors cursor-pointer p-1.5 hover:bg-slate-100 rounded-lg"
//                         title="View Details"
//                       >
//                         <Eye className="w-4 h-4" />
//                       </button>
//                       <button
//                         onClick={() => onEdit(booking)}
//                         className="inline-flex items-center text-slate-600 hover:text-slate-900 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
//                         title="Edit Booking"
//                       >
//                         <Edit2 className="w-4 h-4" />
//                       </button>
//                     </div>
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       {/* Mobile Card View */}
//       <div className="lg:hidden space-y-4 mb-6">
//         {bookings.map((booking) => (
//           <div key={booking._id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
//             <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
//               <span className="text-sm font-mono font-semibold text-slate-900">
//                 {booking.bookingId}
//               </span>
//               <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
//                 booking.bookingStatus === 'confirmed'
//                   ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
//                   : booking.bookingStatus === 'cancelled'
//                   ? 'bg-red-50 text-red-700 border border-red-200'
//                   : 'bg-amber-50 text-amber-700 border border-amber-200'
//               }`}>
//                 {booking.bookingStatus}
//               </span>
//             </div>
//             <div className="p-4 space-y-3">
//               <div>
//                 <p className="text-sm font-semibold text-slate-900 mb-1">{booking.name}</p>
//                 <p className="text-xs text-slate-500">{booking.email}</p>
//                 <p className="text-xs text-slate-500">{booking.phone}</p>
//               </div>
//               <div className="flex items-center justify-between pt-3 border-t border-gray-100">
//                 <div>
//                   <p className="text-xs text-slate-500 mb-1">Schedule</p>
//                   <p className="text-sm font-medium text-slate-900">
//                     {formatDate(booking.bookingDate)} • {booking.slotTime}
//                   </p>
//                 </div>
//                 <div className="text-right">
//                   <p className="text-xs text-slate-500 mb-1">Amount</p>
//                   <p className="text-lg font-bold text-slate-900">₹{booking.totalAmount.toFixed(2)}</p>
//                 </div>
//               </div>
//               <div className="flex gap-2">
//                 <button
//                   onClick={() => onViewDetails(booking)}
//                   className="flex-1 py-2 text-sm font-medium text-slate-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
//                 >
//                   <Eye className="w-4 h-4" />
//                   View
//                 </button>
//                 <button
//                   onClick={() => onEdit(booking)}
//                   className="flex-1 py-2 text-sm font-medium  text-slate-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
//                 >
//                   <Edit2 className="w-4 h-4" />
//                   Edit
//                 </button>
//               </div>
//             </div>
//           </div>
//         ))}
//       </div>
//     </>
//   );
// }


import React from 'react';
import { Search, Eye, Edit2 } from 'lucide-react';

const formatBookingId = (id) => {
  if (!id) return 'N/A';
  if (typeof id === 'object' && id.$oid) return id.$oid.slice(-8);
  return id.toString().slice(-8);
};

const formatDate = (date) => {
  if (!date) return 'N/A';
  const dateObj = date.$date ? new Date(date.$date) : new Date(date);
  return dateObj.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

export default function BookingTable({ bookings, loading, onViewDetails, onEdit }) {
  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="max-w-sm mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No bookings found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your search or filter criteria</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
        {loading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full table-fixed">
            <colgroup>
              <col style={{ width: '6%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '12%' }} />
            </colgroup>
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Booking ID</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Customer</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Contact</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Schedule</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Amount</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {bookings.map((booking, index) => (
                <tr key={booking._id} className="hover:bg-gray-50 transition-colors h-20">
                  <td className="px-4 py-4">
                    <div className="truncate">
                      <span className="text-sm font-semibold text-slate-900">
                        {index + 1}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="truncate">
                      <span className="text-sm font-mono font-semibold text-slate-900">
                        {booking.bookingId}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm font-semibold text-slate-900 truncate">{booking.name}</p>
                      <p className="text-xs text-slate-500 truncate">{booking.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm text-slate-900 truncate">{booking.phone}</p>
                      <p className="text-xs text-slate-500 truncate">{booking.state}, {booking.pincode}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {formatDate(booking.bookingDate)}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{booking.slotTime}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm font-bold text-slate-900 truncate">₹{booking.totalAmount.toFixed(2)}</p>
                      <p className="text-xs text-slate-500 truncate">Base: ₹{booking.baseCharge}</p>
                      <p className="text-xs text-slate-500 truncate">GST: ₹{booking.gstAmount}</p>
                    
                      <span className={`inline-block text-xs font-medium ${
                        booking.paymentStatus === 'completed' ? 'text-emerald-600' : 'text-amber-600'
                      }`}>
                        {booking.paymentStatus === 'completed' ? 'Paid' : 'Pending'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                        booking.bookingStatus === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : booking.bookingStatus === 'cancelled'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {booking.bookingStatus}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onViewDetails(booking)}
                        className="inline-flex items-center text-slate-600 hover:text-slate-900 transition-colors cursor-pointer p-1.5 hover:bg-slate-100 rounded-lg"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onEdit(booking)}
                        className="inline-flex items-center text-slate-600 hover:text-slate-900 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
                        title="Edit Booking"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4 mb-6">
        {bookings.map((booking, index) => (
          <div key={booking._id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-900">
                  #{index + 1}
                </span>
                <span className="text-sm font-mono font-semibold text-slate-900">
                  {booking.bookingId}
                </span>
              </div>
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
            <div className="p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold text-slate-900 mb-1">{booking.name}</p>
                <p className="text-xs text-slate-500">{booking.email}</p>
                <p className="text-xs text-slate-500">{booking.phone}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Schedule</p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDate(booking.bookingDate)} • {booking.slotTime}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 mb-1">Amount</p>
                  <p className="text-lg font-bold text-slate-900">₹{booking.totalAmount.toFixed(2)}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onViewDetails(booking)}
                  className="flex-1 py-2 text-sm font-medium text-slate-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  View
                </button>
                <button
                  onClick={() => onEdit(booking)}
                  className="flex-1 py-2 text-sm font-medium  text-slate-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}