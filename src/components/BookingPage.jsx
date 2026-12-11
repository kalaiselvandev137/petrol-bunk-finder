import toast from 'react-hot-toast';
import { apiGetSettings } from '../admin/shared/services/apisettings/apisettings';
import { apiSaveBooking, apiConfirmBooking, apiGetBookedSlots } from '../shared/services/apibooking/apibooking';
import React, { useState, useEffect } from 'react';

const DEFAULT_SLOTS = [
  '09:00 AM - 10:00 AM', '10:00 AM - 11:00 AM', '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM', '02:00 PM - 03:00 PM', '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM', '05:00 PM - 06:00 PM'
];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Puducherry'
];

export default function BookingPage() {
  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', address1: '', address2: '',
    state: '', pincode: '', bookingDate: '', bookingDay: '', slotTime: []
  });

  const [pricing, setPricing] = useState({
    baseCharge: 3000,
    gstAmount: 540,
    totalAmount: 3540
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [currentBookingId, setCurrentBookingId] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [bookedSlots, setBookedSlots] = useState([]);


  // Load settings on component mount
  let isMount = true
  useEffect(() => {
    if (isMount) { loadSettings(); }
    return () => { isMount = false }
  }, []);

  const loadSettings = async () => {
    setInitialLoading(true);
    try {
      const response = await apiGetSettings();
      if (response.settings && response.settings.pricingSettings) {
        setPricing(response.settings.pricingSettings);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load settings. Using default values.');
    } finally {
      setInitialLoading(false);
    }
  };

  const generateCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const calendar = [];
    let week = [];

    // Get today's date in local timezone
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

    for (let i = 0; i < startingDayOfWeek; i++) {
      week.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dateTime = date.getTime();

      week.push({
        day,
        date: dateStr,
        dateObj: date,
        isToday: dateStr === todayStr,
        isPast: dateTime < todayTime
      });

      if (week.length === 7) {
        calendar.push(week);
        week = [];
      }
    }

    if (week.length > 0) {
      while (week.length < 7) {
        week.push(null);
      }
      calendar.push(week);
    }

    return calendar;
  };

  const handleDateSelect = async (dateInfo) => {
    if (dateInfo.isPast) return;

    const dateStr = dateInfo.date;
    const date = new Date(dateStr);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    setFormData(prev => ({
      ...prev,
      bookingDate: dateStr,
      bookingDay: days[date.getDay()],
      slotTime: '' // Reset slot selection
    }));

    // Fetch booked slots for this date
    try {
      const response = await apiGetBookedSlots(dateStr);
      if (response.success) {
        setBookedSlots(response.bookedSlots.flat() || []);
      } else {
        setBookedSlots([]);
      }
    } catch (error) {
      console.error('Error fetching booked slots:', error);
      setBookedSlots([]);
    }
  };

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.name || formData.phone || formData.email) {
        saveDraft();
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [formData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const saveDraft = async () => {
    try {
      const draftData = {
        ...formData,
        ...pricing,
        bookingStatus: 'draft',
        bookingId: currentBookingId
      };
      const response = await apiSaveBooking(draftData);

      if (!currentBookingId && response?.booking?._id) {
        setCurrentBookingId(response.booking._id);
      }
    } catch (error) {
      console.error('Error saving draft:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    else if (!/^\d{10}$/.test(formData.phone)) newErrors.phone = 'Phone must be 10 digits';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.address1.trim()) newErrors.address1 = 'Address is required';
    if (!formData.state) newErrors.state = 'State is required';
    if (!formData.pincode.trim()) newErrors.pincode = 'Pincode is required';
    else if (!/^\d{6}$/.test(formData.pincode)) newErrors.pincode = 'Pincode must be 6 digits';
    if (!formData.bookingDate) newErrors.bookingDate = 'Date is required';
    if (formData.slotTime.length == 0) newErrors.slotTime = 'Time slot is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleProceedToPayment = async (e) => {
    e.preventDefault();
    if (validateForm()) {
      setLoading(true);
      try {
        const bookingData = {
          ...formData,
          ...pricing,
          bookingStatus: 'draft',
          bookingId: currentBookingId
        };
        const response = await apiSaveBooking(bookingData);

        if (!currentBookingId && response.booking._id) {
          setCurrentBookingId(response.booking._id);
        }

        setShowPayment(true);
      } catch (error) {
        toast.error('Error saving booking: ' + (error.message || 'Please try again'));
      } finally {
        setLoading(false);
      }
    } else {
      toast.error('Please fill out All fields')
    }
  };

  const handlePayment = async () => {
    if (!currentBookingId) {
      toast.error('Error: Booking ID not found. Please try again.');
      return;
    }

    setPaymentProcessing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 3000));
      const mockPaymentId = `PAY_${Date.now()}`;

      await apiConfirmBooking(currentBookingId, mockPaymentId);

      setShowPayment(false);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        resetForm();
      }, 5000);
    } catch (error) {
      toast.error('Payment failed: ' + (error.message || 'Please try again'));
    } finally {
      setPaymentProcessing(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '', phone: '', email: '', address1: '', address2: '',
      state: '', pincode: '', bookingDate: '', bookingDay: '', slotTime: []
    });
    setCurrentBookingId(null);
    setErrors({});
    setBookedSlots([]);
  };

  const isSlotBooked = (slot) => {
    return bookedSlots.includes(slot);

  };

  const toggleSlot = (slot) => {
    setFormData(prev => {
      const selected = prev.slotTime.includes(slot);

      const newSlotTime = selected
        ? prev.slotTime.filter(s => s !== slot)
        : [...prev.slotTime, slot];

      setPricing(prv => ({
        ...prv,
        totalAmount: newSlotTime.length * prv.baseCharge
      }));

      return { ...prev, slotTime: newSlotTime };
    });
  };



  if (initialLoading) {
    return (
      <div className="min-h-screen bg-linear-to-br flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white font-semibold text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
          <div className="mb-8">
            <div className="w-32 h-32 mx-auto relative">
              <div className="w-32 h-32 border-4 border-green-500 rounded-full flex items-center justify-center">
                <svg className="w-16 h-16 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-4">Booking Confirmed!</h1>
          <p className="text-gray-600 text-lg mb-8">Your slot has been successfully booked.</p>
          <div className="bg-gray-50 rounded-xl p-6 text-left space-y-3">
            <p className="text-gray-700"><strong className="font-semibold">Booking ID:</strong> {currentBookingId}</p>
            <p className="text-gray-700"><strong className="font-semibold">Date:</strong> {formData.bookingDay}, {new Date(formData.bookingDate).toLocaleDateString()}</p>
            <p className="text-gray-700"><strong className="font-semibold">Time:</strong> {formData.slotTime}</p>
          </div>
        </div>
      </div>
    );
  }

  const calendar = generateCalendar();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  return (
    <div className="min-h-screen p-8 bg-linear-to-br from-blue-200 via-blue-50 to-blue-900/40">
      <div className="max-w-5xl mx-auto pt-20">
        <h1 className="text-5xl font-bold bg-linear-to-l from-[#299AD2] to-[#263579] py-8 bg-clip-text text-transparent w-fit mx-auto mb-8 drop-shadow-lg">
          Book Your Slot
        </h1>

        {!showPayment ? (
          <form onSubmit={handleProceedToPayment} className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-3 space-y-6">
              <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-300">
                <h2 className="text-2xl font-semibold text-gray-800 pb-3">
                  Personal Information
                </h2>
                <div className="h-1 w-full bg-linear-to-l from-[#299AD2] to-[#263579] mb-6 rounded-full"></div>
                <div className="mb-5">
                  <label className="block text-gray-700 font-semibold mb-2">Full Name *</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-200 transition ${errors.name ? 'border-red-400' : 'border-gray-200 focus:border-blue-600'}`}
                    placeholder="Enter your full name" />
                  {errors.name && <span className="text-red-500 text-sm mt-1 block">{errors.name}</span>}
                </div>
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">Phone Number *</label>
                    <input type="tel" name="phone" maxLength={10} value={formData.phone} onChange={handleChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-200 transition ${errors.phone ? 'border-red-400' : 'border-gray-200 focus:border-blue-600'}`}
                      placeholder="10 digit number" />
                    {errors.phone && <span className="text-red-500 text-sm mt-1 block">{errors.phone}</span>}
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">Email Address *</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-200 transition ${errors.email ? 'border-red-400' : 'border-gray-200 focus:border-blue-600'}`}
                      placeholder="your@email.com" />
                    {errors.email && <span className="text-red-500 text-sm mt-1 block">{errors.email}</span>}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-300">
                <h2 className="text-2xl font-semibold text-gray-800 pb-3">
                  Address Details
                </h2>
                <div className="h-1 w-full bg-linear-to-l from-[#299AD2] to-[#263579] mb-6 rounded-full"></div>
                <div className="mb-5">
                  <label className="block text-gray-700 font-semibold mb-2">Address Line 1 *</label>
                  <input type="text" name="address1" value={formData.address1} onChange={handleChange}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-200 transition ${errors.address1 ? 'border-red-400' : 'border-gray-200 focus:border-blue-600'}`}
                    placeholder="Street address" />
                  {errors.address1 && <span className="text-red-500 text-sm mt-1 block">{errors.address1}</span>}
                </div>
                <div className="mb-5">
                  <label className="block text-gray-700 font-semibold mb-2">Address Line 2</label>
                  <input type="text" name="address2" value={formData.address2} onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-200 focus:border-blue-600 transition"
                    placeholder="Apartment, suite, etc. (optional)" />
                </div>
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">State *</label>
                    <select name="state" value={formData.state} onChange={handleChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-200 transition ${errors.state ? 'border-red-400' : 'border-gray-200 focus:border-blue-600'}`}>
                      <option value="">Select State</option>
                      {INDIAN_STATES.map(state => <option key={state} value={state}>{state}</option>)}
                    </select>
                    {errors.state && <span className="text-red-500 text-sm mt-1 block">{errors.state}</span>}
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">Pincode *</label>
                    <input type="text" name="pincode" value={formData.pincode} onChange={handleChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-200 transition ${errors.pincode ? 'border-red-400' : 'border-gray-200 focus:border-blue-600'}`}
                      placeholder="6 digits" />
                    {errors.pincode && <span className="text-red-500 text-sm mt-1 block">{errors.pincode}</span>}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-300">
                <h2 className="text-2xl font-semibold text-gray-800 pb-3">
                  Select Date
                </h2>
                <div className="h-1 w-full bg-linear-to-l from-[#299AD2] to-[#263579] mb-6 rounded-full"></div>
                <div className="flex items-center justify-between mb-6">
                  <button type="button" onClick={prevMonth}
                    className="p-2 hover:bg-gray-300 bg-gray-100 rounded-lg transition">
                    <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <h3 className="text-xl font-bold text-gray-800">
                    {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                  </h3>
                  <button type="button" onClick={nextMonth}
                    className="p-2 hover:bg-gray-300 bg-gray-100 rounded-lg transition">
                    <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                <div className="mb-4">
                  <div className="grid grid-cols-7 gap-2 mb-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="text-center font-semibold text-gray-600 text-sm py-2">
                        {day}
                      </div>
                    ))}
                  </div>
                  {calendar.map((week, weekIdx) => (
                    <div key={weekIdx} className="grid grid-cols-7 gap-2 mb-2">
                      {week.map((dateInfo, dayIdx) => (
                        <div key={dayIdx}>
                          {dateInfo ? (
                            <button
                              type="button"
                              onClick={() => handleDateSelect(dateInfo)}
                              disabled={dateInfo.isPast}
                              className={`w-full p-3 rounded-lg text-sm transition-all ${dateInfo.isPast
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : formData.bookingDate === dateInfo.date
                                  ? 'bg-linear-to-r from-[#299AD2] to-[#263579] text-white ring-4 ring-blue-300 shadow-lg transform scale-105'
                                  : dateInfo.isToday
                                    ? 'bg-blue-50 border-2 border-blue-300 text-blue-900 hover:bg-blue-200'
                                    : 'bg-gray-50 hover:bg-blue-50 hover:border-blue-300 border-2 border-transparent'
                                }`}
                            >
                              <div className="font-bold">{dateInfo.day}</div>
                            </button>
                          ) : (
                            <div className="w-full p-3"></div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                {errors.bookingDate && <span className="text-red-500 text-sm block mt-2">{errors.bookingDate}</span>}
              </div>

              {formData.bookingDate && (
                <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-300">
                  <h2 className="text-2xl font-semibold text-gray-800 pb-3 ">
                    Available Time Slots for {formData.bookingDay}
                  </h2>
                  <div className="h-1 w-full bg-linear-to-l from-[#299AD2] to-[#263579] mb-6 rounded-full"></div>
                  <div className="grid md:grid-cols-2 gap-4">
                    {DEFAULT_SLOTS.map((slot) => {
                      const isBooked = isSlotBooked(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleSlot(slot)}
                          disabled={isBooked}
                          className={`p-4 rounded-xl border-2 transition-all text-left ${isBooked
                            ? 'bg-gray-100 border-gray-300 cursor-not-allowed opacity-60'
                            : (formData.slotTime).includes(slot)
                              ? 'bg-linear-to-r from-[#299AD2] to-[#263579] border-blue-600 text-white shadow-lg transform scale-101'
                              : 'bg-white border-gray-300 hover:border-blue-400 hover:shadow-md'
                            }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-semibold text-lg">{slot}</span>
                            {isBooked && (
                              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">BOOKED</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {errors.slotTime && <span className="text-red-500 text-sm block mt-4">{errors.slotTime}</span>}
                </div>
              )}

              <button type="submit" disabled={loading}
                className="w-full bg-linear-to-r from-[#299AD2] to-[#263579] text-white font-bold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed">
                {loading ? 'Processing...' : 'Proceed to Payment →'}
              </button>

            </div>

            {/* <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl shadow-xl p-8 sticky top-28 border border-gray-300">
                <h2 className="text-2xl font-semibold text-gray-800 pb-3">
                  Booking Summary
                </h2>
                <div className="h-1 w-full bg-linear-to-l from-[#299AD2] to-[#263579] mb-6 rounded-full"></div>
                <div className="space-y-4 mb-6">
                  {formData.name && (
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-600 font-medium">Name:</span>
                      <span className="text-gray-800 font-semibold text-right">{formData.name}</span>
                    </div>
                  )}
                  {formData.bookingDate && (
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-600 font-medium">Date:</span>
                      <span className="text-gray-800 font-semibold text-right">{formData.bookingDay}, {new Date(formData.bookingDate).toLocaleDateString()}</span>
                    </div>
                  )}
                  {formData.slotTime && (
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-600 font-medium">Time:</span>
                      <div className="">
                        {formData.slotTime.map(sl => <p className="text-gray-800 font-semibold text-right">{sl}</p>)}
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-px bg-linear-to-r from-transparent via-gray-300 to-transparent my-6"></div>

                <div className="bg-gray-50 rounded-xl p-6 space-y-3 mb-6">
                  <div className="flex justify-between text-gray-700">
                    <span>Base Charge</span>
                    <span className="font-semibold">₹{pricing.baseCharge.toFixed(2)}</span>
                  </div>
                  {pricing.gstRate != 0 && <div className="flex justify-between text-gray-700">
                    <span>GST ({pricing.gstRate}%)</span>
                    <span className="font-semibold">₹{pricing.gstAmount.toFixed(2)}</span>
                  </div>}  
                  {formData.slotTime.length > 0 && <div className="flex justify-between text-gray-700">
                    <span>Selected Slot{formData.slotTime.length > 1 ? 's' : ''}</span>
                    <span className="font-semibold">x {formData.slotTime.length}</span>
                  </div>}
                  <div className="flex justify-between text-xl font-bold text-gray-900 pt-3 border-t-2 border-gray-300">
                    <span>Total Amount</span>
                    <span>₹{(pricing.baseCharge.toFixed(2) * formData?.slotTime?.length) || pricing.baseCharge.toFixed(2)}</span>
                  </div>
                </div>  

                <button type="submit" disabled={loading}
                  className="w-full bg-linear-to-r from-[#299AD2] to-[#263579] text-white font-bold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed">
                  {loading ? 'Processing...' : 'Proceed to Payment →'}
                </button>
               </div>
            </div> */}
          </form>
        ) : (
          <div className="fixed inset-0 bg-black/40 bg-opacity-70 bg-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl p-10 max-w-lg w-full">
              <h2 className="text-3xl font-bold text-gray-800 pb-3">
                Complete Payment
              </h2>
              <div className="h-1 w-full bg-linear-to-r from-[#299AD2] to-[#263579] mb-6 rounded-full"></div>
              <div className="bg-gray-50 rounded-xl p-6 space-y-4 mb-6">
                <div className="flex justify-between py-2 border-b border-gray-200">
                  <span className="text-gray-600">Name:</span>
                  <strong className="text-gray-800">{formData.name}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-200">
                  <span className="text-gray-600">Date:</span>
                  <strong className="text-gray-800">{formData.bookingDay}, {new Date(formData.bookingDate).toLocaleDateString()}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-200">
                  <span className="text-gray-600">Time:</span>
                  <div className="">
                    {formData.slotTime.map(sl => <p className="text-gray-800 font-bold text-right">{sl}</p>)}
                  </div>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-200">
                  <span>Base Charge</span>
                  <strong className="">₹{pricing.baseCharge.toFixed(2)}</strong>
                </div>
                {formData.slotTime.length > 0 && <div className="flex justify-between text-gray-700">
                  <span>Selected Slot{formData.slotTime.length > 1 ? 's' : ''}</span>
                  <strong className="">x {formData.slotTime.length}</strong>
                </div>}
                <div className="flex justify-between py-3 text-2xl font-bold text-gray-900 border-t-2 border-gray-300 mt-2">
                  <span>Total Amount:</span>
                  <strong>₹{pricing.totalAmount.toFixed(2)}</strong>
                </div>
              </div>

              {paymentProcessing && (
                <div className="text-center py-8">
                  <div className="w-16 h-16 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-700 font-semibold text-lg">Processing your payment...</p>
                  <p className="text-gray-500 text-sm mt-2">Please do not close this window</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <button onClick={() => setShowPayment(false)} disabled={paymentProcessing}
                  className="bg-gray-200 text-gray-700 font-bold py-3 px-6 rounded-xl hover:bg-gray-300 transition disabled:opacity-60 disabled:cursor-not-allowed">
                  ← Back
                </button>
                <button onClick={handlePayment} disabled={paymentProcessing}
                  className="md:col-span-2 bg-linear-to-r from-[#299AD2] to-[#263579] text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed">
                  {paymentProcessing ? 'Processing...' : `Pay ₹${pricing.totalAmount.toFixed(2)}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}