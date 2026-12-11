import React from 'react';
import { Search, Eye, Edit2, Trash2, User } from 'lucide-react';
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

// Super Admin: API sends Password_View (string, or null when not available).
// Everyone else: the field is absent, so only "Password set" is shown.
const passwordCell = (employee) => {
  if (!('Password_View' in employee)) return <span>Password set</span>;
  return employee.Password_View
    ? <span className="font-mono">{employee.Password_View}</span>
    : <span className="text-slate-400" title="Changed by the employee, or created before password viewing. Edit the employee to set a new one.">Not available</span>;
};

export default function EmployeeTable({ employees, loading, onEdit, onDelete,title,sub_title }) {
  if (employees?.length === 0) {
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
              <col style={{ width: '5%' }} />
              <col style={{ width: '8%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '6%' }} />
            </colgroup>
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Image</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Name</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Email</span>
                </th>
                  <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Password</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Mobile</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Role</span>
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
              {employees.map((employee, index) => (
                <tr key={employee._id} className="hover:bg-gray-50 transition-colors h-20">
                  <td className="px-4 py-4">
                    <div className="truncate">
                      <span className="text-sm font-semibold text-slate-900">
                        {index + 1}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center">
                      {employee.Image ? (
                        <img 
                         src={`${apiendpoint()}/${employee.Image}`}
                          alt={employee.First_Name}
                          className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {employee.First_Name} {employee.Last_Name}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm text-slate-900 truncate">{employee.Email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm text-slate-900 truncate select-all">{passwordCell(employee)}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <p className="text-sm text-slate-900 truncate">{employee.Mobilenumber}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="overflow-hidden">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 truncate">
                        {/* {employee.Role ===Sales_Man :" Sales Man"} */}
                        {employee.Role === "Sales_Man" ? "Sales Man" : employee.Role}

                        
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                        employee.Status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {employee.Status}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onEdit(employee)}
                        className="inline-flex items-center text-slate-600 hover:text-slate-900 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
                        title="Edit Employee"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(employee._id)}
                        className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors cursor-pointer p-1.5 hover:bg-red-50 rounded-lg"
                        title="Delete Employee"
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

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4 mb-6">
        {employees.map((employee, index) => (
          <div key={employee._id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-900">
                  #{index + 1}
                </span>
                {employee.Image ? (
                  <img 
                    src={`${apiendpoint()}/${employee.Image}`}
                    alt={employee.First_Name}
                    className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                )}
                <span className="text-sm font-semibold text-slate-900">
                  {employee.First_Name} {employee.Last_Name}
                </span>
              </div>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                employee.Status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                {employee.Status}
              </span>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <p className="text-xs text-slate-500 mb-1">Email</p>
                <p className="text-sm text-slate-900">{employee.Email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Password</p>
                <p className="text-sm text-slate-900 break-all">{passwordCell(employee)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Mobile</p>
                <p className="text-sm text-slate-900">{employee.Mobilenumber}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Role</p>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    {employee.Role}
                  </span>
                </div>
              </div>
              <div className="flex gap-2 pt-3">
                <button
                  onClick={() => onEdit(employee)}
                  className="flex-1 py-2 text-sm font-medium text-slate-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => onDelete(employee._id)}
                  className="flex-1 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
