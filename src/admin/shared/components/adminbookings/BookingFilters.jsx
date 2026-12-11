import React, { useState } from 'react';
import { Search, Filter, ArrowUpDown, Grid3x3, X, Calendar, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import CustomDropdown from '../../utils/CustomDropdown';

export default function BookingFilters({searchTerm,filterStatus,sortBy,rowsPerPage,filterDate,filterDay,filterSlotTime,onSearchChange,onFilterChange,onSortChange,onRowsPerPageChange,onDateChange,onDayChange,onSlotTimeChange}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'pending', label: 'Pending' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'draft', label: 'Draft' }
  ];

  const sortOptions = [
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' },
    { value: 'amount-high', label: 'Amount: High-Low' },
    { value: 'amount-low', label: 'Amount: Low-High' }
  ];

  const rowsOptions = [
    { value: 10, label: '10 per page' },
    { value: 25, label: '25 per page' },
    { value: 50, label: '50 per page' },
    { value: 100, label: '100 per page' }
  ];

  const dayOptions = [
    { value: 'all', label: 'All Days' },
    { value: 'Monday', label: 'Monday' },
    { value: 'Tuesday', label: 'Tuesday' },
    { value: 'Wednesday', label: 'Wednesday' },
    { value: 'Thursday', label: 'Thursday' },
    { value: 'Friday', label: 'Friday' },
    { value: 'Saturday', label: 'Saturday' },
    { value: 'Sunday', label: 'Sunday' }
  ];

  const slotTimeOptions = [
    { value: 'all', label: 'All Slots' },
    { value: '09:00 AM - 10:00 AM', label: '09:00 AM - 10:00 AM' },
    { value: '10:00 AM - 11:00 AM', label: '10:00 AM - 11:00 AM' },
    { value: '11:00 AM - 12:00 PM', label: '11:00 AM - 12:00 PM' },
    { value: '12:00 PM - 01:00 PM', label: '12:00 PM - 01:00 PM' },
    { value: '02:00 PM - 03:00 PM', label: '02:00 PM - 03:00 PM' },
    { value: '03:00 PM - 04:00 PM', label: '03:00 PM - 04:00 PM' },
    { value: '04:00 PM - 05:00 PM', label: '04:00 PM - 05:00 PM' },
    { value: '05:00 PM - 06:00 PM', label: '05:00 PM - 06:00 PM' }
  ];

  const handleClearSearch = () => {
    onSearchChange('');
  };

  const handleClearDate = () => {
    onDateChange('');
  };

  const handleClearAllFilters = () => {
    onSearchChange('');
    onDateChange('');
    onDayChange('all');
    onSlotTimeChange('all');
    onFilterChange('all');
  };

  // Count active filters (excluding sort and rows per page)
  const getActiveFiltersCount = () => {
    let count = 0;
    if (searchTerm) count++;
    if (filterDate) count++;
    if (filterDay !== 'all') count++;
    if (filterSlotTime !== 'all') count++;
    if (filterStatus !== 'all') count++;
    return count;
  };

  const activeFiltersCount = getActiveFiltersCount();

  // Get active filters for display (excluding sort and rows per page)
  const getActiveFilters = () => {
    const filters = [];
    if (searchTerm) filters.push({ type: 'search', label: `Search: "${searchTerm}"`, clear: handleClearSearch });
    if (filterDate) filters.push({ type: 'date', label: `Date: ${filterDate}`, clear: handleClearDate });
    if (filterDay !== 'all') filters.push({ type: 'day', label: `Day: ${filterDay}`, clear: () => onDayChange('all') });
    if (filterSlotTime !== 'all') filters.push({ type: 'slot', label: `Time: ${filterSlotTime}`, clear: () => onSlotTimeChange('all') });
    if (filterStatus !== 'all') filters.push({ type: 'status', label: `Status: ${filterStatus}`, clear: () => onFilterChange('all') });
    return filters;
  };

  const activeFilters = getActiveFilters();

  return (
    <>
      {/* Toggle Button - Fixed on Right Side */}
       <div className="fixed top-20 md:top-24 right-0 z-40">
        {!isSidebarOpen && activeFiltersCount > 0 && (
          <div className="absolute -top-2 -left-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow-lg">
            {activeFiltersCount}
          </div>
        )}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="bg-slate-900 text-white p-2.5 md:p-3 rounded-l-xl shadow-lg hover:bg-slate-800 transition-all duration-300 hover:pr-3 md:hover:pr-4"
          aria-label={isSidebarOpen ? "Close filters" : "Open filters"}
        >
          {isSidebarOpen ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <ChevronLeft className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-30 transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-96 md:w-[400px] bg-white shadow-2xl z-40 transform transition-transform duration-300 ease-in-out overflow-y-auto ${
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 sm:p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-slate-900 rounded-lg">
                <Filter className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Filters</h2>
                {activeFiltersCount > 0 && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {activeFiltersCount} {activeFiltersCount === 1 ? 'filter' : 'filters'} active
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Active Filters Display */}
          {activeFilters.length > 0 && (
            <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-blue-900">Active Filters</span>
                <button
                  onClick={handleClearAllFilters}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium hover:underline"
                >
                  Clear All
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeFilters.map((filter, index) => (
                  <div
                    key={index}
                    className="inline-flex items-center gap-1.5 bg-white border border-blue-300 text-blue-900 px-2.5 py-1 rounded-full text-xs font-medium shadow-sm"
                  >
                    <span className="max-w-[200px] truncate">{filter.label}</span>
                    <button
                      onClick={filter.clear}
                      className="hover:bg-blue-100 rounded-full p-0.5 transition-colors"
                      aria-label={`Clear ${filter.type} filter`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search Bar */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Search
            </label>
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-slate-700 transition-colors" />
              <input
                type="text"
                placeholder="Name, email, phone..."
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className={`w-full pl-10 pr-10 py-2.5 border-2 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none text-sm bg-white transition-all ${
                  searchTerm ? 'border-blue-500 focus:border-blue-600' : 'border-gray-200 focus:border-slate-900'
                }`}
              />
              {searchTerm && (
                <button
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Date Filter */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Date
            </label>
            <div className="relative group">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-slate-700 transition-colors z-10 pointer-events-none" />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => onDateChange(e.target.value)}
                className={`w-full pl-10 pr-10 py-2.5 border-2 rounded-lg focus:ring-2 focus:ring-slate-900/10 outline-none text-sm bg-white transition-all cursor-pointer ${
                  filterDate ? 'border-blue-500 focus:border-blue-600' : 'border-gray-200 focus:border-slate-900'
                }`}
              />
              {filterDate && (
                <button
                  onClick={handleClearDate}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors z-10"
                  aria-label="Clear date"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Day Filter */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
              Day of Week
              {filterDay !== 'all' && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  Active
                </span>
              )}
            </label>
            <CustomDropdown
              value={filterDay}
              onChange={onDayChange}
              options={dayOptions}
              icon={Calendar}
              label="Select Day"
            />
          </div>

          {/* Time Slot Filter */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
              Time Slot
              {filterSlotTime !== 'all' && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  Active
                </span>
              )}
            </label>
            <CustomDropdown
              value={filterSlotTime}
              onChange={onSlotTimeChange}
              options={slotTimeOptions}
              icon={Clock}
              label="Select Time"
            />
          </div>

          {/* Status Filter */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
              Status
              {filterStatus !== 'all' && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  Active
                </span>
              )}
            </label>
            <CustomDropdown
              value={filterStatus}
              onChange={onFilterChange}
              options={statusOptions}
              icon={Filter}
              label="Select Status"
            />
          </div>

          {/* Sort By */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Sort By
            </label>
            <CustomDropdown
              value={sortBy}
              onChange={onSortChange}
              options={sortOptions}
              icon={ArrowUpDown}
              label="Select Sort"
            />
          </div>

          {/* Rows Per Page */}
          {/* <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Rows Per Page
            </label>
            <CustomDropdown
              value={rowsPerPage}
              onChange={onRowsPerPageChange}
              options={rowsOptions}
              icon={Grid3x3}
              label="Select Rows"
            />
          </div> */}

          {/* Clear All Button */}
          {activeFiltersCount > 0 && (
            <button
              onClick={handleClearAllFilters}
              className="w-full py-3 px-4 bg-red-50 hover:bg-red-100 text-red-700 font-semibold rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 border border-red-200 hover:border-red-300"
            >
              <X className="w-4 h-4" />
              Clear All {activeFiltersCount} {activeFiltersCount === 1 ? 'Filter' : 'Filters'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}





