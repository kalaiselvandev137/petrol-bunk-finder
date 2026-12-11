import React from 'react';
import { Search, Edit2, Trash2, User, Calendar, Clock, Target, TrendingUp, Flag } from 'lucide-react';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';

const formatDate = (date) => {
  if (!date) return 'N/A';
  const dateObj = date.$date ? new Date(date.$date) : new Date(date);
  return dateObj.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

export default function DailyupdatesTable({ dailyupdates, loading, onEdit, onDelete, title, sub_title }) {
  // Handle undefined or empty dailyupdates array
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
              <col style={{ width: '4%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '8%' }} />
              <col style={{ width: '8%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '7%' }} />
              <col style={{ width: '9%' }} />
              <col style={{ width: '8%' }} />
            </colgroup>
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Employee</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Date</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Type</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Work Title</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Description</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Category</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Hours</span>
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
              {dailyupdates.map((update, index) => {
                const isPlanned = update.Work_Type === 'Planned';
                const isActual = update.Work_Type === 'Actual';
                
                return (
                  <tr key={update._id} className="hover:bg-gray-50 transition-colors h-20">
                    <td className="px-4 py-4">
                      <div className="truncate">
                        <span className="text-sm font-semibold text-slate-900">
                          {index + 1}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="overflow-hidden">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {update.Employee_ID?.First_Name} {update.Employee_ID?.Last_Name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{update.Employee_ID?.Role?.replace('_', ' ')}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="overflow-hidden">
                        <p className="text-sm text-slate-900 truncate">{formatDate(update.Date)}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        {isPlanned ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                            <Target className="w-3 h-3" />
                            Planned
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-green-50 text-green-700 border border-green-200 whitespace-nowrap">
                            <TrendingUp className="w-3 h-3" />
                            Actual
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="overflow-hidden">
                        <p className="text-sm font-medium text-slate-900 truncate">{update.Work_Title}</p>
                        {update.Priority_Level && isPlanned && (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium mt-1 ${
                            update.Priority_Level === 'Critical' ? 'bg-red-100 text-red-700' :
                            update.Priority_Level === 'High' ? 'bg-orange-100 text-orange-700' :
                            update.Priority_Level === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            <Flag className="w-3 h-3" />
                            {update.Priority_Level}
                          </span>
                        )}
                        {update.Completion_Percentage !== null && isActual && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 mt-1">
                            {update.Completion_Percentage}%
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="overflow-hidden">
                        <p className="text-sm text-slate-600 truncate line-clamp-2" title={update.Work_Description}>
                          {update.Work_Description}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="overflow-hidden">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 truncate">
                          {update.Work_Category}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-900">{update.Hours_Worked}h</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                          update.Status === 'Submitted' || update.Status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : update.Status === 'Approved'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : update.Status === 'In Review'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {update.Status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onEdit(update)}
                          className="inline-flex items-center text-slate-600 hover:text-slate-900 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
                          title="Edit Update"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(update._id)}
                          className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors cursor-pointer p-1.5 hover:bg-red-50 rounded-lg"
                          title="Delete Update"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4 mb-6">
        {dailyupdates.map((update, index) => {
          const isPlanned = update.Work_Type === 'Planned';
          const isActual = update.Work_Type === 'Actual';
          
          return (
            <div key={update._id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 bg-gray-50 border-b border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">#{index + 1}</span>
                    {isPlanned ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        <Target className="w-3 h-3" />
                        Planned
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                        <TrendingUp className="w-3 h-3" />
                        Actual
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                      update.Status === 'Submitted' || update.Status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : update.Status === 'Approved'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : update.Status === 'In Review'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {update.Status}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-900">{update.Work_Title}</h4>
                  <div className="flex items-center gap-1 text-slate-600">
                    <Calendar className="w-4 h-4" />
                    <span className="text-xs">{formatDate(update.Date)}</span>
                  </div>
                </div>
              </div>
              
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Employee</p>
                  <p className="text-sm font-medium text-slate-900">
                    {update.Employee_ID?.First_Name} {update.Employee_ID?.Last_Name}
                  </p>
                  <p className="text-xs text-slate-500">{update.Employee_ID?.Role?.replace('_', ' ')}</p>
                </div>
                
                <div>
                  <p className="text-xs text-slate-500 mb-1">Description</p>
                  <p className="text-sm text-slate-900">{update.Work_Description}</p>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Category</p>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                      {update.Work_Category}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Hours</p>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-900">{update.Hours_Worked}h</span>
                    </div>
                  </div>
                </div>

                {isPlanned && (
                  <>
                    {update.Priority_Level && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Priority</p>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                          update.Priority_Level === 'Critical' ? 'bg-red-50 text-red-700 border border-red-200' :
                          update.Priority_Level === 'High' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                          update.Priority_Level === 'Medium' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                          'bg-gray-50 text-gray-700 border border-gray-200'
                        }`}>
                          <Flag className="w-3 h-3" />
                          {update.Priority_Level}
                        </span>
                      </div>
                    )}
                    {update.Planned_Goals && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Goals</p>
                        <p className="text-sm text-slate-900">{update.Planned_Goals}</p>
                      </div>
                    )}
                    {update.Expected_Challenges && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Expected Challenges</p>
                        <p className="text-sm text-slate-900">{update.Expected_Challenges}</p>
                      </div>
                    )}
                  </>
                )}

                {isActual && (
                  <>
                    {update.Completion_Percentage !== null && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Completion</p>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                          {update.Completion_Percentage}%
                        </span>
                      </div>
                    )}
                    {update.Achievements && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Achievements</p>
                        <p className="text-sm text-slate-900">{update.Achievements}</p>
                      </div>
                    )}
                    {update.Challenges_Faced && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Challenges Faced</p>
                        <p className="text-sm text-slate-900">{update.Challenges_Faced}</p>
                      </div>
                    )}
                  </>
                )}
                
                <div className="flex gap-2 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => onEdit(update)}
                    className="flex-1 py-2 text-sm font-medium text-slate-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => onDelete(update._id)}
                    className="flex-1 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}