import React, { useState } from 'react';
import { Search, Edit2, Calendar, MapPin, Phone, Building2, User, Navigation, Camera, Trash2 } from 'lucide-react';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';

const formatDate = (date) => {
  if (!date) return 'N/A';
  const dateObj = new Date(date);
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

// Mobile Card Component
const MobileCard = ({ visit, serialNumber, onEdit ,onDelete }) => {
  const [showImage, setShowImage] = useState(false);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-slate-500">#{serialNumber}</span>
            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
              visit.Status === 'Approved' ? 'bg-green-50 text-green-700' :
              visit.Status === 'Submitted' ? 'bg-blue-50 text-blue-700' :
              visit.Status === 'In Review' ? 'bg-amber-50 text-amber-700' :
              'bg-red-50 text-red-700'
            }`}>
              {visit.Status}
            </span>
          </div>
          <h3 className="text-base font-semibold text-slate-900">{visit.Bunk_Name}</h3>
        </div>
         <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-slate-900">{visit.City_Name}</p>
            <p className="text-xs text-slate-500">{visit.State_Name} - {visit.Pincode}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Building2 className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-900">{visit.Oil_Company}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <User className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-slate-900">{visit.Dealer_Name}</p>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <Phone className="w-3 h-3" />
              {visit.Dealer_Contact}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
          <span className="text-sm text-slate-900">{formatDate(visit.Visit_Date)}</span>
        </div>

        {visit.Location_Verified && (
          <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg p-2">
            <Navigation className="w-4 h-4 text-green-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs font-semibold text-green-700">Location Verified</p>
              <p className="text-xs text-green-600">
                {visit.GPS_Latitude?.toFixed(4)}, {visit.GPS_Longitude?.toFixed(4)}
              </p>
            </div>
          </div>
        )}
      </div>

      {visit.Visit_Notes && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs text-slate-500 mb-1">Visit Notes</p>
          <p className="text-sm text-slate-600 line-clamp-2">{visit.Visit_Notes}</p>
        </div>
      )}

      {visit.Visit_Image && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <button
            onClick={() => setShowImage(true)}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            <Camera className="w-4 h-4" />
            View Visit Photo
          </button>
        </div>
      )}

      {/* Image Modal */}
      {showImage && visit.Visit_Image && (
        <div 
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowImage(false)}
        >
          <div className="max-w-3xl max-h-[90vh] relative">
            <img 
              src={`${apiendpoint()}/${visit.Visit_Image}`} 
              alt="Visit" 
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
              onError={(e) => {
                e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect fill="%23f3f4f6"/><text x="50%" y="50%" font-size="20" fill="%239ca3af" text-anchor="middle">Image not available</text></svg>';
              }}
            />
            <button
              onClick={() => setShowImage(false)}
              className="absolute top-4 right-4 bg-white text-slate-900 px-4 py-2 rounded-lg font-medium shadow-lg hover:bg-gray-100 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default function SalespersonFieldUpdatesTable({ 
  dailyupdates, 
  loading, 
  onEdit,
  onDelete,
  title, 
  sub_title,
  currentPage = 1,
  itemsPerPage = 10,
  first = 0 
}) {
  const [showImage, setShowImage] = useState(null);

  const getSerialNumber = (index) => {
    const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
    return startIndex + index + 1;
  };

  if (!dailyupdates || dailyupdates.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="max-w-sm mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your search or add new {sub_title}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Mobile View - Cards */}
      <div className="block lg:hidden space-y-4 mb-6">
        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        )}
        {dailyupdates.map((visit, index) => (
          <MobileCard
            key={visit._id}
            visit={visit}
            serialNumber={getSerialNumber(index)}
            onEdit={() => onEdit(visit)}
            onDelete={() => onDelete(visit._id)}
          />
        ))}
      </div>

      {/* Desktop View - Table */}
      <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
        {loading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        )}
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                <th className="px-4 py-4 text-left w-12">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Photo</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Visit Date</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Location</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Petrol Bunk</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Oil Company</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Dealer Info</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">GPS Status</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Visit Notes</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Purpose of Visit</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dailyupdates.map((visit, index) => (
                <tr key={visit._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-4">
                    <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
                  </td>
                  
                  <td className="px-4 py-4">
                    {visit.Visit_Image ? (
                      <div 
                        className="w-16 h-16 rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-purple-500 transition-all shadow-sm"
                        onClick={() => setShowImage(`${apiendpoint()}/${visit.Visit_Image}`)}
                      >
                        <img 
                          src={`${apiendpoint()}/${visit.Visit_Image}`} 
                          alt={visit.Bunk_Name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.parentElement.innerHTML = `<div class="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center"><svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></div>`;
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                        <Camera className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                  </td>
                  
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-500" />
                      <span className="text-sm text-slate-900">{formatDate(visit.Visit_Date)}</span>
                    </div>
                  </td>
                  
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{visit.City_Name}</p>
                        <p className="text-xs text-slate-500">{visit.State_Name}</p>
                        <p className="text-xs text-slate-400">PIN: {visit.Pincode}</p>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-4 py-4">
                    <p className="text-sm font-semibold text-slate-900">{visit.Bunk_Name}</p>
                  </td>
                  
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-orange-100 text-orange-700 border border-orange-200">
                      <Building2 className="w-4 h-4" />
                      {visit.Oil_Company}
                    </span>
                  </td>
                  
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-1.5">
                      <User className="w-4 h-4 text-slate-500 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{visit.Dealer_Name}</p>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <Phone className="w-3 h-3" />
                          {visit.Dealer_Contact}
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-4 py-4">
                    {visit.Location_Verified ? (
                      <div className="flex items-start gap-1.5">
                        <Navigation className="w-4 h-4 text-green-600 mt-0.5" />
                        <div>
                          <p className="text-xs font-semibold text-green-700">Verified</p>
                          <p className="text-xs text-slate-500 font-mono">
                            {visit.GPS_Latitude?.toFixed(4)}, {visit.GPS_Longitude?.toFixed(4)}
                          </p>
                          <p className="text-xs text-slate-400">±{visit.GPS_Accuracy?.toFixed(0)}m</p>
                        </div>
                      </div>
                    ) : (
                      <span className="inline-flex px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-700">
                        Not Verified
                      </span>
                    )}
                  </td>
                  
                  <td className="px-4 py-4">
                    <span className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      visit.Status === 'Approved' ? 'bg-green-50 text-green-700 border border-green-200' :
                      visit.Status === 'Submitted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                      visit.Status === 'In Review' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {visit.Status}
                    </span>
                  </td>
                  
                  <td className="px-4 py-4">
                    <p className="text-sm text-slate-600 max-w-xs truncate" title={visit.Visit_Notes}>
                      {visit.Visit_Notes || '-'}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-sm text-slate-600 max-w-xs truncate" title={visit.Purpose_of_Visit}>
                      {visit.Purpose_of_Visit || '-'}
                    </p>
                  </td>
                  
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onEdit(visit)}
                        className="inline-flex items-center justify-center p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Visit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(visit._id)}
                        className="inline-flex items-center justify-center p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Visit"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Image Modal */}
      {showImage && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm  flex items-center justify-center z-50 p-4"
          onClick={() => setShowImage(null)}
        >
          <div className="relative max-w-6xl max-h-full">
            <button
              onClick={() => setShowImage(null)}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <img 
              src={showImage} 
              alt="Visit" 
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              onError={(e) => {
                e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect fill="%23f3f4f6"/><text x="50%" y="50%" font-size="24" fill="%239ca3af" text-anchor="middle">Image not available</text></svg>';
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}