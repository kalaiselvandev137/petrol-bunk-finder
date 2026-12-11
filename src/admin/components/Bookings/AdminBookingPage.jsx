

import React, { useState, useEffect, useCallback } from 'react';
import { getAllBookings, updateBooking } from '../../shared/services/apiadminbookings/apiadminbookings';
import PageHeader from "../../shared/components/adminbookings/PageHeader";
import BookingTable from "../../shared/components/adminbookings/BookingTable";
import BookingFilters from "../../shared/components/adminbookings/BookingFilters";
import BookingStats from "../../shared/components/adminbookings/BookingStats";
import BookingDetailModal from "../../shared/components/adminbookings/BookingDetailModal";
import BookingEditModal from "../../shared/components/adminbookings/BookingEditModal";
import Pagination from "../../shared/utils/Pagination";
import toast from 'react-hot-toast';

export default function AdminBookingPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  const [filterDay, setFilterDay] = useState('all');
  const [filterSlotTime, setFilterSlotTime] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [editingBooking, setEditingBooking] = useState(null);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalLength, setTotalLength] = useState(0);
  const [stats, setStats] = useState({total: 0, confirmed: 0, pending: 0, cancelled: 0, draft: 0, revenue: 0});
  let isMounted = true;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const first = (currentPage - 1) * rowsPerPage;
  const rows = rowsPerPage;
  const globalfilter = debouncedSearchTerm.trim();
  

  const buildColFilter = () => {
    const filter = {};
    if (filterStatus !== 'all') {
      filter.bookingStatus = filterStatus;
    }
    if (filterDay !== 'all') {
      filter.bookingDay = filterDay;
    }
    if (filterSlotTime !== 'all') {
      filter.slotTime = filterSlotTime;
    }
    return filter;
  };

  const colfilter = buildColFilter();

  const getSort = () => {
    if (sortBy === 'newest') return { createdAt: -1 };
    if (sortBy === 'oldest') return { createdAt: 1 };
    if (sortBy === 'amount-high') return { totalAmount: -1 };
    if (sortBy === 'amount-low') return { totalAmount: 1 };
    return {};
  };

  const fetchAllBookings = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = {
        first: first.toString(),
        rows: rows.toString(),
      };
      
      if (globalfilter) {
        queryParams.globalfilter = globalfilter;
      }
      
      if (Object.keys(colfilter).length > 0) {
        queryParams.colfilter = JSON.stringify(colfilter);
      }
      
      if (filterDate) {
        queryParams.filterDate = filterDate;
      }
      
      const sortOrder = getSort();
      if (Object.keys(sortOrder).length > 0) {
        queryParams.sort = JSON.stringify(sortOrder);
      }

      const res = await getAllBookings(queryParams);
      setBookings(res?.bookings || []);
      setTotalLength(res?.totallength || 0);
      if (res?.stats) {
        setStats(res.stats);
      }
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to fetch bookings');
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  }, [first, rows, globalfilter, JSON.stringify(colfilter), filterDate, sortBy]);

  useEffect(() => {
    if (isMounted) {
      fetchAllBookings();
    }
    return () => { isMounted = false; };
  }, [first, rows, globalfilter, JSON.stringify(colfilter), filterDate, sortBy]);


  const handleSearchChange = useCallback((value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleFilterChange = useCallback((status) => {
    setFilterStatus(status);
    setCurrentPage(1);
  }, []);

  const handleDateChange = useCallback((date) => {
    setFilterDate(date);
    setCurrentPage(1);
  }, []);

  const handleDayChange = useCallback((day) => {
    setFilterDay(day);
    setCurrentPage(1);
  }, []);

  const handleSlotTimeChange = useCallback((slot) => {
    setFilterSlotTime(slot);
    setCurrentPage(1);
  }, []);

  const handleSortChange = useCallback((sort) => {
    setSortBy(sort);
    setCurrentPage(1);
  }, []);

  const handleRowsPerPageChange = useCallback((rows) => {
    setRowsPerPage(rows);
    setCurrentPage(1);
  }, []);

  const handleRefresh = () => {
    setCurrentPage(1);
    fetchAllBookings();
  };

 const handleBookingSave = async (updatedData) => {
    try {
      const bookingId = updatedData._id?.$oid || updatedData._id;
      const updatePayload = {
        bookingDate: updatedData.bookingDate,
        bookingDay: updatedData.bookingDay,
        slotTime: updatedData.slotTime,
        bookingStatus: updatedData.bookingStatus,
      };
      const response = await updateBooking(bookingId, updatePayload);
      
      if (response.success) {
        setBookings(prevBookings => 
          prevBookings.map(booking => {
            const currentId = booking._id?.$oid || booking._id;
            if (currentId === bookingId) {
              return { ...booking, ...updatePayload };
            }
            return booking;
          })
        );
        
        await fetchAllBookings();
        setEditingBooking(null);
        toast.success('Booking updated successfully!');
      } else {
        throw new Error(response.message || 'Failed to update booking');
      }
      
      return response;
    } catch (error) {
      console.error('Error updating booking:', error);
      alert(error.message || 'Failed to update booking. Please try again.');
      throw error;
    }
  };
  const handleExport = async () => {
    try {
      const allData = await getAllBookings({ first: '0', rows: '999999' });
      const allBookings = allData.bookings || [];
      const csvContent = [
        ['ID', 'Name', 'Email', 'Phone', 'Date', 'Day', 'Time', 'Base', 'GST', 'Total', 'Payment', 'Status'].join(','),
        ...allBookings.map(b => [
          b._id,
          `"${b.name}"`,
          b.email,
          b.phone,
          new Date(b.bookingDate.$date || b.bookingDate).toLocaleDateString(),
          b.bookingDay,
          b.slotTime,
          b.baseCharge,
          b.gstAmount,
          b.totalAmount,
          b.paymentStatus,
          b.bookingStatus
        ].join(','))
      ].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bookings_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting:', err);
    }
  };

  if (loading && bookings.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mb-4"></div>
          <p className="text-slate-600 font-medium">Loading bookings...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="bg-white rounded-2xl shadow-2xl p-10 max-w-md w-full mx-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-100 rounded-full blur-3xl opacity-40 -z-0" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-red-200 rounded-full blur-3xl opacity-30 -z-0" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-gray-900 font-bold text-2xl mb-3">
              Oops! Something went wrong
            </h3>
            <p className="text-gray-600 text-sm mb-6 leading-relaxed">
              {error}
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleRefresh}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-slate-800 to-slate-900 text-white rounded-xl font-semibold hover:from-slate-900 hover:to-black transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 cursor-pointer"
              >
                Try Again
              </button>
              <button
                onClick={() => window.location.href = '/'}
                className="px-6 py-3 border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:border-gray-300 hover:bg-gray-50 transition-all duration-200 cursor-pointer"
              >
                Go Home
              </button>
            </div>
            <p className="text-gray-400 text-xs text-center mt-6">
              If the problem persists, please contact support
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PageHeader
        title="Booking Management"
        description="Manage and monitor all customer bookings"
        onRefresh={handleRefresh}
        onExport={handleExport}
        loading={loading}
      />
      
      <BookingFilters
        searchTerm={searchTerm}
        filterStatus={filterStatus}
        filterDate={filterDate}
        filterDay={filterDay}
        filterSlotTime={filterSlotTime}
        sortBy={sortBy}
        rowsPerPage={rowsPerPage}
        onSearchChange={handleSearchChange}
        onFilterChange={handleFilterChange}
        onDateChange={handleDateChange}
        onDayChange={handleDayChange}
        onSlotTimeChange={handleSlotTimeChange}
        onSortChange={handleSortChange}
        onRowsPerPageChange={handleRowsPerPageChange}
      />

      <div className="max-w-9xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <BookingTable
          bookings={bookings}
          loading={loading}
          onViewDetails={setSelectedBooking}
          onEdit={setEditingBooking}
        />

        {totalLength > 0 && (
          <Pagination
            currentPage={currentPage}
            totalItems={totalLength}
            itemsPerPage={rowsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleRowsPerPageChange} 
            itemLabel="bookings"
          />
        )}
      </div>
      {selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
        />
      )}
      {editingBooking && (
        <BookingEditModal
          booking={editingBooking}
          onClose={() => setEditingBooking(null)}
          onSave={handleBookingSave}
        />
      )}
    </div>
  );
}