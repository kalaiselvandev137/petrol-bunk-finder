
import React, { useState, useEffect, useCallback } from 'react';
import { Clock, DollarSign, Save, Plus, Trash2, Calendar, AlertCircle, CheckCircle } from 'lucide-react';
import { apiGetSettings, apiSaveSettings } from '../shared/services/apisettings/apisettings';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const DEFAULT_SLOTS = [
  '09:00 AM - 10:00 AM', '10:00 AM - 11:00 AM', '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM', '02:00 PM - 03:00 PM', '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM', '05:00 PM - 06:00 PM'
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('pricing');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);
let isMounted = true;
  const [slotSettings, setSlotSettings] = useState({
    globalSlots: DEFAULT_SLOTS.map(slot => ({
      timeSlot: slot,
      capacity: 5,
      isActive: true
    })),
    dayWiseSettings: DAYS_OF_WEEK.reduce((acc, day) => {
      acc[day] = {
        isActive: true,
        useGlobalSettings: true,
        customSlots: DEFAULT_SLOTS.map(slot => ({
          timeSlot: slot,
          capacity: 5,
          isActive: true
        }))
      };
      return acc;
    }, {}),
    dateSpecificSettings: []
  });

  const [pricingSettings, setPricingSettings] = useState({
    baseCharge: 3000,
    gstRate: 18,
    gstAmount: 540,
    totalAmount: 3540
  });

  const [newSlot, setNewSlot] = useState({ start: '', end: '', capacity: 5 });
  const [specificDate, setSpecificDate] = useState({
    date: '',
    useGlobalSettings: false,
    slots: DEFAULT_SLOTS.map(slot => ({
      timeSlot: slot,
      capacity: 5,
      isActive: true
    }))
  });

  const [editingDay, setEditingDay] = useState(null);
  const [editingDate, setEditingDate] = useState(null);

  useEffect(() => {
    const gstAmount = (pricingSettings.baseCharge * pricingSettings.gstRate) / 100;
    const totalAmount = pricingSettings.baseCharge + gstAmount;
    setPricingSettings(prev => ({
      ...prev,
      gstAmount: parseFloat(gstAmount.toFixed(2)),
      totalAmount: parseFloat(totalAmount.toFixed(2))
    }));
  }, [pricingSettings.baseCharge, pricingSettings.gstRate]);

const loadSettings = useCallback(async () => {
  setInitialLoading(true);
  try {
    const response = await apiGetSettings();
    if (response.settings) {
      setSlotSettings(response.settings.slotSettings);
      setPricingSettings(response.settings.pricingSettings);
    }
    setSaveError(null);
  } catch (error) {
    console.error('Error loading settings:', error);
    setSaveError('Failed to load settings');
  } finally {
    setInitialLoading(false);
  }
}, []); 

useEffect(() => {
  if (isMounted) {loadSettings();}
  return () => { 
    isMounted = false; 
  };
}, [loadSettings]);

  const saveSettings = async () => {
    setLoading(true);
    setSaveError(null);
    try {
      const settingsData = { slotSettings, pricingSettings };
      await apiSaveSettings(settingsData);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaveError(error.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour.toString().padStart(2, '0')}:${minutes} ${ampm}`;
  };

  const addGlobalSlot = () => {
    if (newSlot.start && newSlot.end) {
      const slotString = `${formatTime(newSlot.start)} - ${formatTime(newSlot.end)}`;
      setSlotSettings(prev => ({
        ...prev,
        globalSlots: [...prev.globalSlots, {
          timeSlot: slotString,
          capacity: parseInt(newSlot.capacity) || 5,
          isActive: true
        }]
      }));
      setNewSlot({ start: '', end: '', capacity: 5 });
    }
  };

  const removeGlobalSlot = (index) => {
    setSlotSettings(prev => ({
      ...prev,
      globalSlots: prev.globalSlots.filter((_, i) => i !== index)
    }));
  };

  const updateGlobalSlotCapacity = (index, capacity) => {
    setSlotSettings(prev => ({
      ...prev,
      globalSlots: prev.globalSlots.map((slot, i) => 
        i === index ? { ...slot, capacity: parseInt(capacity) || 0 } : slot
      )
    }));
  };

  const toggleGlobalSlotActive = (index) => {
    setSlotSettings(prev => ({
      ...prev,
      globalSlots: prev.globalSlots.map((slot, i) => 
        i === index ? { ...slot, isActive: !slot.isActive } : slot
      )
    }));
  };

  const toggleDayActive = (day) => {
    setSlotSettings(prev => ({
      ...prev,
      dayWiseSettings: {
        ...prev.dayWiseSettings,
        [day]: {
          ...prev.dayWiseSettings[day],
          isActive: !prev.dayWiseSettings[day].isActive
        }
      }
    }));
  };

  const toggleDayUseGlobal = (day) => {
    setSlotSettings(prev => ({
      ...prev,
      dayWiseSettings: {
        ...prev.dayWiseSettings,
        [day]: {
          ...prev.dayWiseSettings[day],
          useGlobalSettings: !prev.dayWiseSettings[day].useGlobalSettings
        }
      }
    }));
  };

  const updateDaySlotCapacity = (day, slotIndex, capacity) => {
    setSlotSettings(prev => ({
      ...prev,
      dayWiseSettings: {
        ...prev.dayWiseSettings,
        [day]: {
          ...prev.dayWiseSettings[day],
          customSlots: prev.dayWiseSettings[day].customSlots.map((slot, i) =>
            i === slotIndex ? { ...slot, capacity: parseInt(capacity) || 0 } : slot
          )
        }
      }
    }));
  };

  const toggleDaySlotActive = (day, slotIndex) => {
    setSlotSettings(prev => ({
      ...prev,
      dayWiseSettings: {
        ...prev.dayWiseSettings,
        [day]: {
          ...prev.dayWiseSettings[day],
          customSlots: prev.dayWiseSettings[day].customSlots.map((slot, i) =>
            i === slotIndex ? { ...slot, isActive: !slot.isActive } : slot
          )
        }
      }
    }));
  };

  const addDayCustomSlot = (day) => {
    if (newSlot.start && newSlot.end) {
      const slotString = `${formatTime(newSlot.start)} - ${formatTime(newSlot.end)}`;
      setSlotSettings(prev => ({
        ...prev,
        dayWiseSettings: {
          ...prev.dayWiseSettings,
          [day]: {
            ...prev.dayWiseSettings[day],
            customSlots: [...prev.dayWiseSettings[day].customSlots, {
              timeSlot: slotString,
              capacity: parseInt(newSlot.capacity) || 5,
              isActive: true
            }]
          }
        }
      }));
      setNewSlot({ start: '', end: '', capacity: 5 });
    }
  };

  const removeDaySlot = (day, slotIndex) => {
    setSlotSettings(prev => ({
      ...prev,
      dayWiseSettings: {
        ...prev.dayWiseSettings,
        [day]: {
          ...prev.dayWiseSettings[day],
          customSlots: prev.dayWiseSettings[day].customSlots.filter((_, i) => i !== slotIndex)
        }
      }
    }));
  };

  const addDateSpecificSetting = () => {
    if (specificDate.date) {
      setSlotSettings(prev => ({
        ...prev,
        dateSpecificSettings: [...prev.dateSpecificSettings, { ...specificDate }]
      }));
      setSpecificDate({
        date: '',
        useGlobalSettings: false,
        slots: DEFAULT_SLOTS.map(slot => ({
          timeSlot: slot,
          capacity: 5,
          isActive: true
        }))
      });
    }
  };

  const removeDateSpecificSetting = (index) => {
    setSlotSettings(prev => ({
      ...prev,
      dateSpecificSettings: prev.dateSpecificSettings.filter((_, i) => i !== index)
    }));
  };

  const updateDateSlotCapacity = (dateIndex, slotIndex, capacity) => {
    setSlotSettings(prev => ({
      ...prev,
      dateSpecificSettings: prev.dateSpecificSettings.map((dateSetting, dIdx) =>
        dIdx === dateIndex ? {
          ...dateSetting,
          slots: dateSetting.slots.map((slot, sIdx) =>
            sIdx === slotIndex ? { ...slot, capacity: parseInt(capacity) || 0 } : slot
          )
        } : dateSetting
      )
    }));
  };

  const toggleDateSlotActive = (dateIndex, slotIndex) => {
    setSlotSettings(prev => ({
      ...prev,
      dateSpecificSettings: prev.dateSpecificSettings.map((dateSetting, dIdx) =>
        dIdx === dateIndex ? {
          ...dateSetting,
          slots: dateSetting.slots.map((slot, sIdx) =>
            sIdx === slotIndex ? { ...slot, isActive: !slot.isActive } : slot
          )
        } : dateSetting
      )
    }));
  };

  // Loading State
  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mb-4"></div>
          <p className="text-slate-600 font-medium">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-9xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl flex items-center justify-center shadow-lg">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
                <p className="text-slate-600 text-sm mt-1">Manage booking slots and pricing</p>
              </div>
            </div>
            <button
              onClick={saveSettings}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-slate-800 to-slate-900 text-white rounded-xl font-semibold hover:from-slate-900 hover:to-black transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Success/Error Messages */}
      {saveSuccess && (
        <div className="max-w-9xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="flex items-center gap-3 bg-green-50 border-2 border-green-200 rounded-xl p-4">
            <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
            <div>
              <p className="font-semibold text-green-900">Settings saved successfully!</p>
              <p className="text-green-700 text-sm">Your changes have been applied.</p>
            </div>
          </div>
        </div>
      )}

      {saveError && (
        <div className="max-w-9xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="flex items-center gap-3 bg-red-50 border-2 border-red-200 rounded-xl p-4">
            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
            <div>
              <p className="font-semibold text-red-900">Error saving settings</p>
              <p className="text-red-700 text-sm">{saveError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="max-w-9xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="flex border-b border-gray-200">
            {/* <button
              onClick={() => setActiveTab('slots')}
              className={`flex-1 px-6 py-4 font-semibold text-base transition-all flex items-center justify-center gap-2 ${
                activeTab === 'slots'
                  ? 'bg-gradient-to-r from-slate-800 to-slate-900 text-white'
                  : 'text-slate-600 hover:bg-gray-50'
              }`}
            >
              <Clock className="w-5 h-5" />
              Slot Allocation
            </button> */}
            <button
              onClick={() => setActiveTab('pricing')}
              className={`flex-1 px-6 py-4 font-semibold text-base transition-all flex items-center justify-center gap-2 ${
                activeTab === 'pricing'
                  ? 'bg-gradient-to-r from-slate-800 to-slate-900 text-white'
                  : 'text-slate-600 hover:bg-gray-50'
              }`}
            >
              <DollarSign className="w-5 h-5" />
              Pricing & GST
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-9xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'slots' ? (
          <div className="space-y-6">
            {/* Global Slots Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-slate-50 to-gray-50 px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-bold text-slate-900">Global Time Slot Configuration</h2>
                <p className="text-slate-600 text-sm mt-1">These settings apply to all days unless overridden.</p>
              </div>

              <div className="p-6 space-y-3">
                {slotSettings.globalSlots.map((slot, index) => (
                  <div key={index} className={`p-4 rounded-lg border-2 transition ${
                    slot.isActive ? 'bg-white border-slate-200 hover:border-slate-300' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex items-center gap-3 flex-1">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slot.isActive}
                            onChange={() => toggleGlobalSlotActive(index)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-800"></div>
                        </label>
                        <span className={`font-semibold flex-1 ${slot.isActive ? 'text-slate-900' : 'text-slate-500'}`}>{slot.timeSlot}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-slate-600 font-medium">Capacity:</label>
                          <input
                            type="number"
                            min="0"
                            value={slot.capacity}
                            onChange={(e) => updateGlobalSlotCapacity(index, e.target.value)}
                            className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent"
                          />
                        </div>
                        <button
                          onClick={() => removeGlobalSlot(index)}
                          className="text-slate-400 hover:text-red-600 transition p-2 rounded hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add New Slot */}
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                <h4 className="font-semibold text-slate-900 mb-4">Add New Time Slot</h4>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <input
                    type="time"
                    value={newSlot.start}
                    onChange={(e) => setNewSlot(prev => ({ ...prev, start: e.target.value }))}
                    className="sm:col-span-4 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent"
                  />
                  <div className="sm:col-span-1 flex items-center justify-center text-slate-600 font-medium">to</div>
                  <input
                    type="time"
                    value={newSlot.end}
                    onChange={(e) => setNewSlot(prev => ({ ...prev, end: e.target.value }))}
                    className="sm:col-span-4 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent"
                  />
                  <div className="sm:col-span-1 flex items-center gap-2">
                    <label className="text-sm text-slate-600 font-medium">Cap:</label>
                    <input
                      type="number"
                      min="0"
                      value={newSlot.capacity}
                      onChange={(e) => setNewSlot(prev => ({ ...prev, capacity: e.target.value }))}
                      className="w-16 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent"
                    />
                  </div>
                  <button
                    onClick={addGlobalSlot}
                    className="sm:col-span-2 px-4 py-2 bg-gradient-to-r from-slate-800 to-slate-900 text-white rounded-lg font-semibold hover:from-slate-900 hover:to-black transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Day-wise Settings Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-slate-50 to-gray-50 px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-bold text-slate-900">Day-wise Settings</h2>
                <p className="text-slate-600 text-sm mt-1">Configure specific slots for each day of the week.</p>
              </div>

              <div className="p-6 space-y-4">
                {DAYS_OF_WEEK.map((day) => (
                  <div key={day} className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition">
                      <div className="flex items-center gap-3 flex-1">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slotSettings.dayWiseSettings[day].isActive}
                            onChange={() => toggleDayActive(day)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-800"></div>
                        </label>
                        <h3 className="font-bold text-slate-900">{day}</h3>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <span className="text-sm text-slate-600 font-medium">Use Global</span>
                        <input
                          type="checkbox"
                          checked={slotSettings.dayWiseSettings[day].useGlobalSettings}
                          onChange={() => toggleDayUseGlobal(day)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-800"></div>
                      </label>
                    </div>

                    {slotSettings.dayWiseSettings[day].isActive && !slotSettings.dayWiseSettings[day].useGlobalSettings && (
                      <div className="p-4 space-y-2 border-t border-gray-200">
                        {slotSettings.dayWiseSettings[day].customSlots.map((slot, slotIndex) => (
                          <div key={slotIndex} className={`p-3 rounded-lg border transition ${
                            slot.isActive ? 'bg-white border-slate-200' : 'bg-gray-50 border-gray-200'
                          }`}>
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 flex-1">
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={slot.isActive}
                                    onChange={() => toggleDaySlotActive(day, slotIndex)}
                                    className="sr-only peer"
                                  />
                                  <div className="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-800"></div>
                                </label>
                                <span className="text-sm font-semibold text-slate-700">{slot.timeSlot}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  value={slot.capacity}
                                  onChange={(e) => updateDaySlotCapacity(day, slotIndex, e.target.value)}
                                  className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent"
                                />
                                <button
                                  onClick={() => removeDaySlot(day, slotIndex)}
                                  className="text-slate-400 hover:text-red-600 transition p-1"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Date-Specific Settings Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-slate-50 to-gray-50 px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-bold text-slate-900">Date-Specific Settings</h2>
                <p className="text-slate-600 text-sm mt-1">Override slots for specific dates (e.g., holidays, special events).</p>
              </div>

              <div className="p-6 space-y-4">
                {slotSettings.dateSpecificSettings.length > 0 ? (
                  slotSettings.dateSpecificSettings.map((dateSetting, dateIndex) => (
                    <div key={dateIndex} className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{dateSetting.date}</span>
                        <button
                          onClick={() => removeDateSpecificSetting(dateIndex)}
                          className="text-slate-400 hover:text-red-600 transition p-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="p-4 space-y-2 border-t border-gray-200">
                        {dateSetting.slots.map((slot, slotIndex) => (
                          <div key={slotIndex} className={`p-3 rounded-lg border transition ${
                            slot.isActive ? 'bg-white border-slate-200' : 'bg-gray-50 border-gray-200'
                          }`}>
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 flex-1">
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={slot.isActive}
                                    onChange={() => toggleDateSlotActive(dateIndex, slotIndex)}
                                    className="sr-only peer"
                                  />
                                  <div className="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-800"></div>
                                </label>
                                <span className="text-sm font-semibold text-slate-700">{slot.timeSlot}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  value={slot.capacity}
                                  onChange={(e) => updateDateSlotCapacity(dateIndex, slotIndex, e.target.value)}
                                  className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-600 font-medium">No date-specific settings added yet</p>
                  </div>
                )}

                <div className="bg-gray-50 px-4 py-4 border-t border-gray-200 rounded-lg">
                  <h4 className="font-semibold text-slate-900 mb-4">Add New Date</h4>
                  <div className="flex gap-3">
                    <input
                      type="date"
                      value={specificDate.date}
                      onChange={(e) => setSpecificDate(prev => ({ ...prev, date: e.target.value }))}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent"
                    />
                    <button
                      onClick={addDateSpecificSetting}
                      className="px-4 py-2 bg-gradient-to-r from-slate-800 to-slate-900 text-white rounded-lg font-semibold hover:from-slate-900 hover:to-black transition-all flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Pricing & GST Section */
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-50 to-gray-50 px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-slate-900">Pricing & GST Configuration</h2>
              <p className="text-slate-600 text-sm mt-1">Set base charges and GST rates for bookings.</p>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-900">Base Charge (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={pricingSettings.baseCharge}
                    onChange={(e) => setPricingSettings(prev => ({ ...prev, baseCharge: parseFloat(e.target.value) || 0 }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent font-semibold text-lg"
                  />
                  <p className="text-xs text-slate-500">The base cost for each booking</p>
                </div>

                {/* <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-900">GST Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={pricingSettings.gstRate}
                    onChange={(e) => setPricingSettings(prev => ({ ...prev, gstRate: parseFloat(e.target.value) || 0 }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent font-semibold text-lg"
                  />
                  <p className="text-xs text-slate-500">GST percentage to be applied</p>
                </div> */}
              </div>

              <div className="mt-8 p-6 bg-gradient-to-br from-slate-50 to-gray-50 rounded-xl border-2 border-slate-200">
                <h3 className="font-bold text-slate-900 mb-4">Calculated Summary</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <span className="text-slate-700">Base Amount:</span>
                    <span className="font-bold text-lg text-slate-900">₹ {pricingSettings.baseCharge.toFixed(2)}</span>
                  </div>
                  {/* <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <span className="text-slate-700">GST Amount ({pricingSettings.gstRate}%):</span>
                    <span className="font-bold text-lg text-slate-900">₹ {pricingSettings.gstAmount.toFixed(2)}</span>
                  </div> */}
                  <div className="flex items-center justify-between pt-2 bg-gradient-to-r from-slate-800 to-slate-900 rounded-lg px-4 py-3">
                    <span className="text-white font-bold">Total Amount:</span>
                    <span className="font-bold text-2xl text-white">₹ {pricingSettings.totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}