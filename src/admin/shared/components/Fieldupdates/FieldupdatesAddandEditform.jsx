// // // // import React, { useState, useEffect } from 'react';
// // // // import { X, Check, Calendar, MapPin, Upload, Building2, Camera } from 'lucide-react';
// // // // import { CountrySelect, StateSelect, CitySelect } from "react-country-state-city";
// // // // import "react-country-state-city/dist/react-country-state-city.css";
// // // // import { getuserdetails } from '../../../../shared/services/Token/token';
// // // // import toast from 'react-hot-toast';

// // // // export default function PetrolBunkFieldVisitForm({ visible, setVisible, loading, formdata, setFormdata, handlechange, handlesave, handleupdate }) {
// // // //   const [errors, setErrors] = useState({});
// // // //   const [imagePreview, setImagePreview] = useState(null);
  
// // // //   // State for react-country-state-city
// // // //   const [countryid, setCountryid] = useState(101);
// // // //   const [stateid, setStateid] = useState(0);
// // // //   const [cityid, setCityid] = useState(0);
  
// // // //   // Pincode data
// // // //   const [pincodes, setPincodes] = useState([]);
  
// // // //   // GPS Location tracking
// // // //   const [currentLocation, setCurrentLocation] = useState(null);
// // // //   const [locationError, setLocationError] = useState(null);
// // // //   const [gettingLocation, setGettingLocation] = useState(false);
// // // //   const [locationVerified, setLocationVerified] = useState(false);

// // // //   // Get current user details from token
// // // //   const userDetails = getuserdetails();
// // // //   const currentUserName = userDetails?.Name || '';

// // // //   // Get current GPS location and verify against selected city
// // // //   const getCurrentGPSLocation = () => {
// // // //     // Check if city is selected first
// // // //     if (!formdata?.City_Name || !formdata?.City_ID) {
// // // //       toast.error('Please select a city first before verifying location!');
// // // //       return;
// // // //     }

// // // //     setGettingLocation(true);
// // // //     setLocationError(null);
// // // //     setLocationVerified(false);

// // // //     if (!navigator.geolocation) {
// // // //       setLocationError('Geolocation is not supported by your browser');
// // // //       setGettingLocation(false);
// // // //       toast.error('GPS not supported on this device');
// // // //       return;
// // // //     }

// // // //     navigator.geolocation.getCurrentPosition(
// // // //       async (position) => {
// // // //         const location = {
// // // //           latitude: position.coords.latitude,
// // // //           longitude: position.coords.longitude,
// // // //           accuracy: position.coords.accuracy,
// // // //           timestamp: new Date().toISOString()
// // // //         };
        
// // // //         console.log('GPS Location obtained:', location);
// // // //         setCurrentLocation(location);
        
// // // //         // Verify location matches selected city using reverse geocoding
// // // //         await verifyLocationMatchesCity(location, formdata.City_Name, formdata.State_Name);
        
// // // //         setGettingLocation(false);
// // // //       },
// // // //       (error) => {
// // // //         console.error('GPS Error:', error);
// // // //         let errorMessage = 'Unable to get location';
        
// // // //         switch(error.code) {
// // // //           case error.PERMISSION_DENIED:
// // // //             errorMessage = 'Location permission denied. Please enable location access.';
// // // //             break;
// // // //           case error.POSITION_UNAVAILABLE:
// // // //             errorMessage = 'Location information unavailable.';
// // // //             break;
// // // //           case error.TIMEOUT:
// // // //             errorMessage = 'Location request timed out. Trying again...';
// // // //             // Auto-retry once on timeout
// // // //             setTimeout(() => {
// // // //               if (gettingLocation) {
// // // //                 getCurrentGPSLocation();
// // // //               }
// // // //             }, 1000);
// // // //             return;
// // // //         }
        
// // // //         setLocationError(errorMessage);
// // // //         setGettingLocation(false);
// // // //         setLocationVerified(false);
// // // //         toast.error(errorMessage);
// // // //       },
// // // //       {
// // // //         enableHighAccuracy: true,
// // // //         timeout: 30000, // Increased from 10s to 30s
// // // //         maximumAge: 60000 // Allow cached position up to 1 minute old
// // // //       }
// // // //     );
// // // //   };

// // // //   // Verify if GPS location matches the selected city
// // // //   const verifyLocationMatchesCity = async (location, selectedCity, selectedState) => {
// // // //     try {
// // // //       console.log('Verifying location for city:', selectedCity);
      
// // // //       // Use reverse geocoding to get address from GPS coordinates
// // // //       const response = await fetch(
// // // //         `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.latitude}&lon=${location.longitude}&zoom=10&addressdetails=1`
// // // //       );
      
// // // //       const data = await response.json();
// // // //       console.log('Reverse geocoding result:', data);
      
// // // //       if (data && data.address) {
// // // //         const detectedCity = data.address.city || data.address.town || data.address.village || data.address.county || '';
// // // //         const detectedState = data.address.state || '';
        
// // // //         console.log('Detected City:', detectedCity);
// // // //         console.log('Selected City:', selectedCity);
// // // //         console.log('Detected State:', detectedState);
// // // //         console.log('Selected State:', selectedState);
        
// // // //         // Check if detected location matches selected city/state
// // // //         const cityMatches = detectedCity.toLowerCase().includes(selectedCity.toLowerCase()) || 
// // // //                            selectedCity.toLowerCase().includes(detectedCity.toLowerCase());
// // // //         const stateMatches = detectedState.toLowerCase().includes(selectedState.toLowerCase()) ||
// // // //                             selectedState.toLowerCase().includes(detectedState.toLowerCase());
        
// // // //         if (cityMatches && stateMatches) {
// // // //           // Location verified successfully
// // // //           setLocationVerified(true);
// // // //           setFormdata(prev => ({
// // // //             ...prev,
// // // //             GPS_Latitude: location.latitude,
// // // //             GPS_Longitude: location.longitude,
// // // //             GPS_Accuracy: location.accuracy,
// // // //             GPS_Timestamp: location.timestamp,
// // // //             Location_Verified: true,
// // // //             Detected_City: detectedCity,
// // // //             Detected_State: detectedState
// // // //           }));
// // // //           toast.success(`✓ Location verified! You are in ${detectedCity}, ${detectedState}`);
// // // //         } else {
// // // //           // Location does not match
// // // //           setLocationVerified(false);
// // // //           setLocationError(
// // // //             `Location mismatch! Your GPS shows ${detectedCity}, ${detectedState} but you selected ${selectedCity}, ${selectedState}`
// // // //           );
// // // //           toast.error(`Location verification failed! You are not in ${selectedCity}`, {
// // // //             duration: 5000
// // // //           });
// // // //         }
// // // //       } else {
// // // //         // Could not verify location
// // // //         setLocationError('Could not verify location. Please try again.');
// // // //         toast.error('Could not verify your location. Please try again.');
// // // //       }
// // // //     } catch (error) {
// // // //       console.error('Location verification error:', error);
// // // //       setLocationError('Error verifying location. Please try again.');
// // // //       toast.error('Error verifying location');
// // // //     }
// // // //   };

// // // //   // Calculate distance between two GPS coordinates (Haversine formula)
// // // //   const calculateDistance = (lat1, lon1, lat2, lon2) => {
// // // //     const R = 6371; // Earth's radius in km
// // // //     const dLat = (lat2 - lat1) * Math.PI / 180;
// // // //     const dLon = (lon2 - lon1) * Math.PI / 180;
// // // //     const a = 
// // // //       Math.sin(dLat/2) * Math.sin(dLat/2) +
// // // //       Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
// // // //       Math.sin(dLon/2) * Math.sin(dLon/2);
// // // //     const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
// // // //     return R * c; // Distance in km
// // // //   };

// // // //   // Get current date in YYYY-MM-DD format
// // // //   const getCurrentDate = () => {
// // // //     const today = new Date();
// // // //     const year = today.getFullYear();
// // // //     const month = String(today.getMonth() + 1).padStart(2, '0');
// // // //     const day = String(today.getDate()).padStart(2, '0');
// // // //     return `${year}-${month}-${day}`;
// // // //   };

// // // //   // Format date to YYYY-MM-DD for input field
// // // //   const formatDateForInput = (date) => {
// // // //     if (!date) return getCurrentDate();
// // // //     const dateObj = typeof date === 'string' ? new Date(date) : date;
// // // //     const year = dateObj.getFullYear();
// // // //     const month = String(dateObj.getMonth() + 1).padStart(2, '0');
// // // //     const day = String(dateObj.getDate()).padStart(2, '0');
// // // //     return `${year}-${month}-${day}`;
// // // //   };

// // // //   useEffect(() => {
// // // //     if (visible && !formdata?._id) {
// // // //       // Initialize form with default values for new entry
// // // //       const initialData = {
// // // //         Country_ID: '101',
// // // //         Country_Name: 'India',
// // // //         Employee_Name: currentUserName,
// // // //         Visit_Date: getCurrentDate(),
// // // //         Status: 'Submitted',
// // // //         State_ID: '',
// // // //         State_Name: '',
// // // //         City_ID: '',
// // // //         City_Name: '',
// // // //         Region: '',
// // // //         Pincode: '',
// // // //         Complete_Address: '',
// // // //         Bunk_Name: '',
// // // //         Oil_Company: '',
// // // //         Dealer_Name: '',
// // // //         Dealer_Contact: '',
// // // //         Visit_Notes: '',
// // // //         GPS_Latitude: null,
// // // //         GPS_Longitude: null,
// // // //         GPS_Accuracy: null,
// // // //         GPS_Timestamp: null
// // // //       };
// // // //       console.log('Initializing form with:', initialData);
// // // //       setFormdata(initialData);
      
// // // //       // DO NOT auto-capture location when form opens
// // // //       // Employee must select city first, then manually verify
// // // //     }

// // // //     // Set image preview if editing
// // // //     if (formdata?.Visit_Image) {
// // // //       setImagePreview(formdata.Visit_Image);
// // // //     }

// // // //     // Set country/state/city IDs if editing
// // // //     if (formdata?.Country_ID) {
// // // //       setCountryid(Number(formdata.Country_ID));
// // // //     }
// // // //     if (formdata?.State_ID) {
// // // //       setStateid(Number(formdata.State_ID));
// // // //     }
// // // //     if (formdata?.City_ID) {
// // // //       setCityid(Number(formdata.City_ID));
// // // //     }
    
// // // //     // Set location verified if editing existing record
// // // //     if (formdata?._id && formdata?.GPS_Latitude) {
// // // //       setLocationVerified(true);
// // // //       setCurrentLocation({
// // // //         latitude: formdata.GPS_Latitude,
// // // //         longitude: formdata.GPS_Longitude,
// // // //         accuracy: formdata.GPS_Accuracy,
// // // //         timestamp: formdata.GPS_Timestamp
// // // //       });
// // // //     }
// // // //   }, [visible, formdata?._id]);

// // // //   const handleImageChange = (e) => {
// // // //     if (e.target.files && e.target.files[0]) {
// // // //       const file = e.target.files[0];
// // // //       const reader = new FileReader();
      
// // // //       reader.onload = (event) => {
// // // //         setImagePreview(event.target.result);
// // // //       };
      
// // // //       reader.readAsDataURL(file);
// // // //       handlechange(e);
// // // //     }
// // // //   };

// // // //   const handleCountryChange = (country) => {
// // // //     console.log('Country selected:', country);
// // // //     setCountryid(country.id);
// // // //     setStateid(0);
// // // //     setCityid(0);
    
// // // //     const updatedData = {
// // // //       ...formdata,
// // // //       Country_ID: String(country.id),
// // // //       Country_Name: country.name,
// // // //       State_ID: '',
// // // //       State_Name: '',
// // // //       City_ID: '',
// // // //       City_Name: '',
// // // //       Region: '',
// // // //       Pincode: ''
// // // //     };
    
// // // //     console.log('Updated data after country selection:', updatedData);
// // // //     setFormdata(updatedData);
// // // //     setPincodes([]);
// // // //   };

// // // //   const handleStateChange = (state) => {
// // // //     console.log('State selected:', state);
// // // //     setStateid(state.id);
// // // //     setCityid(0);
    
// // // //     const updatedData = {
// // // //       ...formdata,
// // // //       State_ID: String(state.id),
// // // //       State_Name: state.name,
// // // //       City_ID: '',
// // // //       City_Name: '',
// // // //       Region: '',
// // // //       Pincode: ''
// // // //     };
    
// // // //     console.log('Updated data after state selection:', updatedData);
// // // //     setFormdata(updatedData);
// // // //     setPincodes([]);
// // // //   };

// // // //   const handleCityChange = (city) => {
// // // //     console.log('City onChange triggered');
// // // //     console.log('City object received:', city);
// // // //     console.log('City object keys:', Object.keys(city));
    
// // // //     // Handle different possible structures
// // // //     const cityId = city.id || city.city_id;
// // // //     const cityName = city.name || city.city_name;
    
// // // //     console.log('Extracted cityId:', cityId);
// // // //     console.log('Extracted cityName:', cityName);
    
// // // //     if (!cityId || !cityName) {
// // // //       console.error('City selection failed - missing id or name');
// // // //       return;
// // // //     }
    
// // // //     setCityid(cityId);
    
// // // //     // Create a clean copy without modifying Country_ID or State_ID
// // // //     const updatedData = {
// // // //       ...formdata,
// // // //       City_ID: String(cityId),
// // // //       City_Name: cityName,
// // // //       Pincode: ''
// // // //     };
    
// // // //     console.log('Updated data after city selection:', updatedData);
// // // //     console.log('City_ID set to:', updatedData.City_ID);
// // // //     console.log('City_Name set to:', updatedData.City_Name);
    
// // // //     setFormdata(updatedData);
    
// // // //     // Fetch pincodes and region for selected city
// // // //     fetchPincodesForCity(cityName);
// // // //   };

// // // //   const fetchPincodesForCity = async (cityName) => {
// // // //     console.log('Fetching pincodes for:', cityName);
// // // //     try {
// // // //       const response = await fetch(`https://api.postalpincode.in/postoffice/${cityName}`);
// // // //       const data = await response.json();
      
// // // //       if (data && data[0]?.Status === 'Success' && data[0]?.PostOffice) {
// // // //         const postOffices = data[0].PostOffice;
        
// // // //         // Get unique pincodes
// // // //         const uniquePincodes = [...new Set(postOffices.map(office => office.Pincode))];
// // // //         setPincodes(uniquePincodes.sort());
        
// // // //         // Auto-fill region - preserve existing City_ID and City_Name
// // // //         if (postOffices.length > 0) {
// // // //           const region = postOffices[0].Division || postOffices[0].Region || postOffices[0].District || '';
// // // //           setFormdata(prevData => ({
// // // //             ...prevData,
// // // //             Region: region
// // // //           }));
// // // //         }
// // // //       } else {
// // // //         setPincodes([]);
// // // //       }
// // // //     } catch (error) {
// // // //       console.error('Error fetching pincodes:', error);
// // // //       setPincodes([]);
// // // //     }
// // // //   };

// // // //   const handleClose = () => {
// // // //     setVisible(false);
// // // //     setErrors({});
// // // //     setImagePreview(null);
// // // //     setCountryid(101);
// // // //     setStateid(0);
// // // //     setCityid(0);
// // // //     setPincodes([]);
// // // //     setCurrentLocation(null);
// // // //     setLocationError(null);
// // // //     setLocationVerified(false);
// // // //   };

// // // //   const validateForm = () => {
// // // //     console.log('=== FORM VALIDATION ===');
// // // //     console.log('Full form data:', JSON.stringify(formdata, null, 2));
    
// // // //     // Check GPS location verification
// // // //     if (!locationVerified || !formdata.GPS_Latitude || !formdata.GPS_Longitude) {
// // // //       console.error('❌ GPS location not captured');
// // // //       toast.error('Please capture your current location first!');
// // // //       return false;
// // // //     }
    
// // // //     const requiredFields = {
// // // //       'Visit_Date': 'Visit Date',
// // // //       'Employee_Name': 'Employee Name',
// // // //       'Country_ID': 'Country',
// // // //       'State_ID': 'State',
// // // //       'City_ID': 'City',
// // // //       'City_Name': 'City Name',
// // // //       'Pincode': 'Pincode',
// // // //       'Complete_Address': 'Complete Address',
// // // //       'Bunk_Name': 'Petrol Bunk Name',
// // // //       'Oil_Company': 'Oil Company',
// // // //       'Dealer_Name': 'Dealer Name',
// // // //       'Dealer_Contact': 'Dealer Contact',
// // // //       'Visit_Notes': 'Visit Notes',
// // // //       'Visit_Image': 'Visit Image'
// // // //     };

// // // //     const missingFields = [];
    
// // // //     for (const [field, label] of Object.entries(requiredFields)) {
// // // //       const value = formdata[field];
// // // //       console.log(`Checking ${field} (${label}):`, value);
// // // //       if (!value || value === '' || value === null || value === undefined) {
// // // //         missingFields.push(label);
// // // //       }
// // // //     }
    
// // // //     if (missingFields.length > 0) {
// // // //       console.error('❌ Missing required fields:', missingFields);
// // // //       toast.error(`Please fill in: ${missingFields.join(', ')}`);
// // // //       return false;
// // // //     }

// // // //     console.log('✅ All fields validated successfully');
// // // //     console.log('📍 GPS Location:', {
// // // //       lat: formdata.GPS_Latitude,
// // // //       lng: formdata.GPS_Longitude,
// // // //       accuracy: formdata.GPS_Accuracy
// // // //     });
    
// // // //     return true;
// // // //   };

// // // //   const handleFormSubmit = (e) => {
// // // //     e.preventDefault();
    
// // // //     console.log('Form data before submit:', formdata);
    
// // // //     // Validate form
// // // //     if (!validateForm()) {
// // // //       return;
// // // //     }

// // // //     if (formdata?._id) {
// // // //       handleupdate(e);
// // // //     } else {
// // // //       handlesave(e);
// // // //     }
// // // //   };

// // // //   if (!visible) return null;

// // // //   const isEditMode = !!formdata?._id;

// // // //   return (
// // // //     <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
// // // //       <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
// // // //         {/* Modal Header */}
// // // //         <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
// // // //           <div className="flex items-center gap-3">
// // // //             <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-cyan-500">
// // // //               <MapPin className="w-5 h-5 text-white" />
// // // //             </div>
// // // //             <div>
// // // //               <h3 className="text-xl font-semibold text-slate-900">
// // // //                 {isEditMode ? 'Edit Field Visit' : 'Petrol Bunk Field Visit'}
// // // //               </h3>
// // // //               <p className="text-sm text-slate-500">
// // // //                 Record dealer visit and petrol bunk details
// // // //               </p>
// // // //             </div>
// // // //           </div>
// // // //           <button
// // // //             onClick={handleClose}
// // // //             className="text-gray-400 hover:text-gray-600 transition-colors"
// // // //           >
// // // //             <X className="w-6 h-6" />
// // // //           </button>
// // // //         </div>

// // // //         {/* Modal Body - Scrollable */}
// // // //         <div className="p-6 overflow-y-auto flex-1">
// // // //           <div className="space-y-6">
// // // //             {/* Visit Date and Employee Name */}
// // // //             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //               <div>
// // // //                 <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                   Visit Date <span className="text-red-500">*</span>
// // // //                 </label>
// // // //                 <div className="relative">
// // // //                   <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
// // // //                   <input
// // // //                     type="date"
// // // //                     name="Visit_Date"
// // // //                     value={formatDateForInput(formdata?.Visit_Date)}
// // // //                     onChange={handlechange}
// // // //                     className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     required
// // // //                   />
// // // //                 </div>
// // // //               </div>

// // // //               <div>
// // // //                 <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                   Employee Name <span className="text-red-500">*</span>
// // // //                 </label>
// // // //                 <input
// // // //                   type="text"
// // // //                   name="Employee_Name"
// // // //                   value={formdata?.Employee_Name || currentUserName}
// // // //                   onChange={handlechange}
// // // //                   disabled
// // // //                   className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
// // // //                   required
// // // //                 />
// // // //                 <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
// // // //               </div>
// // // //             </div>

// // // //             {/* GPS Location Verification - Move after Location Details */}
// // // //             <div className="bg-purple-50 border-l-4 border-purple-500 rounded-lg p-4">
// // // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // // //                 <MapPin className="w-5 h-5 text-purple-600" />
// // // //                 Location Verification <span className="text-red-500">*</span>
// // // //               </h4>
              
// // // //               {!formdata?.City_Name ? (
// // // //                 <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
// // // //                   ⚠️ Please select your City first, then verify your location.
// // // //                 </div>
// // // //               ) : locationVerified && currentLocation ? (
// // // //                 <div className="space-y-2">
// // // //                   <div className="flex items-center gap-2 text-green-600 font-medium">
// // // //                     <Check className="w-5 h-5" />
// // // //                     <span>Location Verified ✓</span>
// // // //                   </div>
// // // //                   <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
// // // //                     ✓ Your GPS location matches {formdata.City_Name}, {formdata.State_Name}
// // // //                   </div>
// // // //                   <div className="grid grid-cols-2 gap-2 text-sm bg-white p-3 rounded-lg">
// // // //                     <div>
// // // //                       <span className="text-gray-600">Latitude:</span>
// // // //                       <span className="ml-2 font-mono">{currentLocation.latitude.toFixed(6)}</span>
// // // //                     </div>
// // // //                     <div>
// // // //                       <span className="text-gray-600">Longitude:</span>
// // // //                       <span className="ml-2 font-mono">{currentLocation.longitude.toFixed(6)}</span>
// // // //                     </div>
// // // //                     <div>
// // // //                       <span className="text-gray-600">Accuracy:</span>
// // // //                       <span className="ml-2">{currentLocation.accuracy.toFixed(0)}m</span>
// // // //                     </div>
// // // //                     <div>
// // // //                       <span className="text-gray-600">Time:</span>
// // // //                       <span className="ml-2">{new Date(currentLocation.timestamp).toLocaleTimeString()}</span>
// // // //                     </div>
// // // //                   </div>
// // // //                   <div className="flex gap-3">
// // // //                     <a
// // // //                       href={`https://www.google.com/maps?q=${currentLocation.latitude},${currentLocation.longitude}`}
// // // //                       target="_blank"
// // // //                       rel="noopener noreferrer"
// // // //                       className="text-blue-600 text-sm hover:underline inline-flex items-center gap-1"
// // // //                     >
// // // //                       📍 View on Google Maps
// // // //                     </a>
// // // //                     <button
// // // //                       type="button"
// // // //                       onClick={getCurrentGPSLocation}
// // // //                       className="text-purple-600 text-sm hover:underline"
// // // //                       disabled={gettingLocation}
// // // //                     >
// // // //                       🔄 Re-verify Location
// // // //                     </button>
// // // //                   </div>
// // // //                 </div>
// // // //               ) : (
// // // //                 <div className="space-y-3">
// // // //                   <p className="text-sm text-gray-700 bg-white p-3 rounded-lg border border-purple-200">
// // // //                     📍 Click the button below to verify you are at <strong>{formdata.City_Name}</strong>.
// // // //                     <br/>
// // // //                     <span className="text-xs text-gray-600 mt-1 block">
// // // //                       We will check if your GPS location matches the selected city.
// // // //                     </span>
// // // //                   </p>
                  
// // // //                   {locationError && (
// // // //                     <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
// // // //                       ⚠️ {locationError}
// // // //                     </div>
// // // //                   )}
                  
// // // //                   <button
// // // //                     type="button"
// // // //                     onClick={getCurrentGPSLocation}
// // // //                     disabled={gettingLocation}
// // // //                     className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
// // // //                   >
// // // //                     {gettingLocation ? (
// // // //                       <>
// // // //                         <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
// // // //                           <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
// // // //                           <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
// // // //                         </svg>
// // // //                         Verifying Location...
// // // //                       </>
// // // //                     ) : (
// // // //                       <>
// // // //                         <MapPin className="w-5 h-5" />
// // // //                         Verify I'm at {formdata.City_Name}
// // // //                       </>
// // // //                     )}
// // // //                   </button>
                  
// // // //                   <p className="text-xs text-gray-500 bg-purple-50 p-2 rounded">
// // // //                     ℹ️ This verifies you are actually at the petrol bunk location. Your GPS coordinates will be checked against {formdata.City_Name}.
// // // //                   </p>
// // // //                 </div>
// // // //               )}
// // // //             </div>

// // // //             {/* Location Details */}
// // // //             <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4">
// // // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // // //                 <MapPin className="w-5 h-5 text-green-600" />
// // // //                 Location Details
// // // //               </h4>
// // // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Country <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <CountrySelect
// // // //                     onChange={handleCountryChange}
// // // //                     placeHolder="Select Country"
// // // //                     defaultValue={{ id: 101, name: 'India' }}
// // // //                     containerClassName="w-full"
// // // //                     inputClassName="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                   />
// // // //                   {formdata?.Country_Name && (
// // // //                     <p className="text-xs text-green-600 mt-1">✓ {formdata.Country_Name}</p>
// // // //                   )}
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     State <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <StateSelect
// // // //                     countryid={countryid}
// // // //                     onChange={handleStateChange}
// // // //                     placeHolder="Select State"
// // // //                     containerClassName="w-full"
// // // //                     inputClassName="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                   />
// // // //                   {formdata?.State_Name && (
// // // //                     <p className="text-xs text-green-600 mt-1">✓ {formdata.State_Name}</p>
// // // //                   )}
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     City <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <CitySelect
// // // //                     countryid={countryid}
// // // //                     stateid={stateid}
// // // //                     onChange={handleCityChange}
// // // //                     placeHolder="Select City"
// // // //                     containerClassName="w-full"
// // // //                     inputClassName="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                   />
// // // //                   {formdata?.City_Name ? (
// // // //                     <p className="text-xs text-green-600 mt-1 font-semibold">✓ {formdata.City_Name} (ID: {formdata.City_ID})</p>
// // // //                   ) : stateid > 0 ? (
// // // //                     <p className="text-xs text-orange-600 mt-1">⚠ Please select a city from the dropdown</p>
// // // //                   ) : (
// // // //                     <p className="text-xs text-gray-500 mt-1">Select state first</p>
// // // //                   )}
                  
// // // //                   {/* Manual input fallback if dropdown doesn't work */}
// // // //                   <div className="mt-2">
// // // //                     <input
// // // //                       type="text"
// // // //                       name="City_Name"
// // // //                       value={formdata?.City_Name || ''}
// // // //                       onChange={(e) => {
// // // //                         handlechange(e);
// // // //                         // Also set City_ID to the city name if manually entered
// // // //                         if (!formdata?.City_ID) {
// // // //                           handlechange({ target: { name: 'City_ID', value: e.target.value } });
// // // //                         }
// // // //                       }}
// // // //                       className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
// // // //                       placeholder="Or type city name manually"
// // // //                     />
// // // //                     <p className="text-xs text-gray-400 mt-1">Backup: Enter city name if dropdown doesn't work</p>
// // // //                   </div>
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Region / Division
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     name="Region"
// // // //                     value={formdata?.Region || ''}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50"
// // // //                     placeholder="Auto-filled based on city"
// // // //                     readOnly
// // // //                   />
// // // //                   <p className="text-xs text-gray-500 mt-1">Auto-filled from postal data</p>
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Pincode <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   {pincodes.length > 0 ? (
// // // //                     <select
// // // //                       name="Pincode"
// // // //                       value={formdata?.Pincode || ''}
// // // //                       onChange={handlechange}
// // // //                       className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
// // // //                       required
// // // //                     >
// // // //                       <option value="">Select Pincode</option>
// // // //                       {pincodes.map((pincode) => (
// // // //                         <option key={pincode} value={pincode}>
// // // //                           {pincode}
// // // //                         </option>
// // // //                       ))}
// // // //                     </select>
// // // //                   ) : (
// // // //                     <input
// // // //                       type="text"
// // // //                       name="Pincode"
// // // //                       value={formdata?.Pincode || ''}
// // // //                       onChange={handlechange}
// // // //                       className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                       placeholder="Enter pincode or select city first"
// // // //                       maxLength="6"
// // // //                       pattern="[0-9]{6}"
// // // //                       required
// // // //                     />
// // // //                   )}
// // // //                 </div>

// // // //                 <div className="md:col-span-2">
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Complete Address <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <textarea
// // // //                     name="Complete_Address"
// // // //                     value={formdata?.Complete_Address || ''}
// // // //                     onChange={handlechange}
// // // //                     rows="2"
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
// // // //                     placeholder="Full address of petrol bunk"
// // // //                     required
// // // //                   />
// // // //                 </div>
// // // //               </div>
// // // //             </div>

// // // //             {/* Petrol Bunk Details */}
// // // //             <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-4">
// // // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // // //                 <Building2 className="w-5 h-5 text-orange-600" />
// // // //                 Petrol Bunk Details
// // // //               </h4>
// // // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Petrol Bunk Name <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     name="Bunk_Name"
// // // //                     value={formdata?.Bunk_Name || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     placeholder="E.g., Indian Oil Petrol Pump"
// // // //                     required
// // // //                   />
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Oil Company <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <select
// // // //                     name="Oil_Company"
// // // //                     value={formdata?.Oil_Company || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
// // // //                     required
// // // //                   >
// // // //                     <option value="">Select Oil Company</option>
// // // //                     <option value="Indian Oil">Indian Oil</option>
// // // //                     <option value="Bharat Petroleum">Bharat Petroleum</option>
// // // //                     <option value="Hindustan Petroleum">Hindustan Petroleum</option>
// // // //                     <option value="Reliance">Reliance</option>
// // // //                     <option value="Shell">Shell</option>
// // // //                     <option value="Essar">Essar</option>
// // // //                     <option value="Nayara Energy">Nayara Energy</option>
// // // //                     <option value="Other">Other</option>
// // // //                   </select>
// // // //                 </div>
// // // //               </div>
// // // //             </div>

// // // //             {/* Dealer Details */}
// // // //             <div className="bg-cyan-50 border-l-4 border-cyan-500 rounded-lg p-4">
// // // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // // //                 <Building2 className="w-5 h-5 text-cyan-600" />
// // // //                 Dealer Information
// // // //               </h4>
// // // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Dealer Name <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     name="Dealer_Name"
// // // //                     value={formdata?.Dealer_Name || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     placeholder="Enter dealer's name"
// // // //                     required
// // // //                   />
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Dealer Contact Number <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <input
// // // //                     type="tel"
// // // //                     name="Dealer_Contact"
// // // //                     value={formdata?.Dealer_Contact || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     placeholder="Enter contact number"
// // // //                     maxLength="10"
// // // //                     required
// // // //                   />
// // // //                 </div>
// // // //               </div>
// // // //             </div>

// // // //             {/* Visit Notes */}
// // // //             <div>
// // // //               <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                 Visit Notes <span className="text-red-500">*</span>
// // // //               </label>
// // // //               <textarea
// // // //                 name="Visit_Notes"
// // // //                 value={formdata?.Visit_Notes || ''}
// // // //                 onChange={handlechange}
// // // //                 rows="4"
// // // //                 className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
// // // //                 placeholder="Write your observations, discussions, and any important points from the visit..."
// // // //                 required
// // // //               />
// // // //             </div>

// // // //             {/* Visit Verification Image */}
// // // //             <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 bg-gradient-to-br from-blue-50 to-cyan-50">
// // // //               <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
// // // //                 <Camera className="w-5 h-5 text-blue-600" />
// // // //                 Visit Verification Photo <span className="text-red-500">*</span>
// // // //               </label>
// // // //               <p className="text-xs text-gray-600 mb-4">Upload photo proof of your visit</p>
              
// // // //               {imagePreview ? (
// // // //                 <div className="relative inline-block">
// // // //                   <img 
// // // //                     src={imagePreview} 
// // // //                     alt="Visit Verification" 
// // // //                     className="max-w-full h-48 object-contain rounded-lg border-2 border-blue-200 shadow-md"
// // // //                   />
// // // //                   <button
// // // //                     type="button"
// // // //                     onClick={() => {
// // // //                       setImagePreview(null);
// // // //                       setFormdata({...formdata, Visit_Image: null});
// // // //                     }}
// // // //                     className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
// // // //                   >
// // // //                     <X className="w-4 h-4" />
// // // //                   </button>
// // // //                 </div>
// // // //               ) : (
// // // //                 <div className="flex flex-col items-center justify-center py-6">
// // // //                   <Camera className="w-12 h-12 text-blue-400 mb-3" />
// // // //                   <label className="cursor-pointer">
// // // //                     <div className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-cyan-700 transition-all shadow-md hover:shadow-lg">
// // // //                       <Upload className="w-4 h-4" />
// // // //                       Upload Visit Photo
// // // //                     </div>
// // // //                     <input
// // // //                       type="file"
// // // //                       name="Visit_Image"
// // // //                       accept="image/*"
// // // //                       onChange={handleImageChange}
// // // //                       className="hidden"
// // // //                       required={!formdata?.Visit_Image}
// // // //                     />
// // // //                   </label>
// // // //                   <p className="text-xs text-gray-500 mt-2">PNG, JPG up to 5MB</p>
// // // //                 </div>
// // // //               )}
// // // //             </div>

// // // //             {/* Status */}
// // // //             <div>
// // // //               <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                 Status <span className="text-red-500">*</span>
// // // //               </label>
// // // //               <select
// // // //                 name="Status"
// // // //                 value={formdata?.Status || 'Submitted'}
// // // //                 onChange={handlechange}
// // // //                 className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
// // // //                 required
// // // //               >
// // // //                 <option value="Submitted">Submitted</option>
// // // //                 <option value="In Review">In Review</option>
// // // //                 <option value="Approved">Approved</option>
// // // //                 <option value="Needs Clarification">Needs Clarification</option>
// // // //               </select>
// // // //             </div>
// // // //           </div>
// // // //         </div>

// // // //         {/* Modal Footer */}
// // // //         <div className="flex gap-3 p-6 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50 flex-shrink-0">
// // // //           <button
// // // //             type="button"
// // // //             onClick={handleClose}
// // // //             disabled={loading}
// // // //             className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
// // // //           >
// // // //             Cancel
// // // //           </button>
// // // //           <button
// // // //             type="button"
// // // //             onClick={handleFormSubmit}
// // // //             disabled={loading}
// // // //             className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium transition-all hover:from-blue-700 hover:to-cyan-700 hover:shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
// // // //           >
// // // //             {loading ? (
// // // //               <>
// // // //                 <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
// // // //                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
// // // //                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
// // // //                 </svg>
// // // //                 {isEditMode ? 'Updating...' : 'Submitting...'}
// // // //               </>
// // // //             ) : (
// // // //               <>
// // // //                 <Check className="w-5 h-5" />
// // // //                 {isEditMode ? 'Update Visit' : 'Submit Visit Report'}
// // // //               </>
// // // //             )}
// // // //           </button>
// // // //         </div>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }


// // // import React, { useState, useEffect } from 'react';
// // // import { X, Check, Calendar, MapPin, Upload, Building2, Camera, RefreshCw, Navigation } from 'lucide-react';
// // // import { CountrySelect, StateSelect, CitySelect } from "react-country-state-city";
// // // import "react-country-state-city/dist/react-country-state-city.css";
// // // import { getuserdetails } from '../../../../shared/services/Token/token';
// // // import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';
// // // import toast from 'react-hot-toast';

// // // export default function PetrolBunkFieldVisitForm({ visible, setVisible, loading, formdata, setFormdata, handlechange, handlesave, handleupdate }) {
// // //   const [errors, setErrors] = useState({});
// // //   const [imagePreview, setImagePreview] = useState(null);
  
// // //   // State for react-country-state-city
// // //   const [countryid, setCountryid] = useState(101);
// // //   const [stateid, setStateid] = useState(0);
// // //   const [cityid, setCityid] = useState(0);
  
// // //   // Pincode data
// // //   const [pincodes, setPincodes] = useState([]);
  
// // //   // GPS Location tracking
// // //   const [currentLocation, setCurrentLocation] = useState(null);
// // //   const [locationError, setLocationError] = useState(null);
// // //   const [gettingLocation, setGettingLocation] = useState(false);
// // //   const [locationVerified, setLocationVerified] = useState(false);
// // //   const [autoDetecting, setAutoDetecting] = useState(false);

// // //   // Get current user details from token
// // //   const userDetails = getuserdetails();
// // //   const currentUserName = userDetails?.Name || '';

// // //   // Auto-detect location on form open (like Zomato/Swiggy/Amazon)
// // //   const autoDetectLocation = () => {
// // //     setAutoDetecting(true);
// // //     setGettingLocation(true);
// // //     setLocationError(null);
    
// // //     const toastId = toast.loading('📍 Detecting your location...', { duration: 10000 });

// // //     if (!navigator.geolocation) {
// // //       const error = 'Location services not available on this device';
// // //       setLocationError(error);
// // //       setGettingLocation(false);
// // //       setAutoDetecting(false);
// // //       toast.error(error, { id: toastId });
// // //       return;
// // //     }

// // //     navigator.geolocation.getCurrentPosition(
// // //       async (position) => {
// // //         const location = {
// // //           latitude: position.coords.latitude,
// // //           longitude: position.coords.longitude,
// // //           accuracy: position.coords.accuracy,
// // //           timestamp: new Date().toISOString()
// // //         };
        
// // //         console.log('📍 GPS Location obtained:', location);
// // //         setCurrentLocation(location);
        
// // //         toast.loading('🗺️ Getting address details...', { id: toastId });
        
// // //         // Get address from coordinates
// // //         await getAddressFromCoordinates(location, toastId);
        
// // //         setGettingLocation(false);
// // //         setAutoDetecting(false);
// // //       },
// // //       (error) => {
// // //         console.error('GPS Error:', error);
// // //         let errorMessage = 'Unable to get location';
        
// // //         switch(error.code) {
// // //           case error.PERMISSION_DENIED:
// // //             errorMessage = '🚫 Location permission denied. Please enable location access in your browser settings.';
// // //             break;
// // //           case error.POSITION_UNAVAILABLE:
// // //             errorMessage = '📍 Location information unavailable. Please check your GPS.';
// // //             break;
// // //           case error.TIMEOUT:
// // //             errorMessage = '⏱️ Location request timed out. Trying again...';
// // //             setTimeout(() => autoDetectLocation(), 1000);
// // //             return;
// // //         }
        
// // //         setLocationError(errorMessage);
// // //         setGettingLocation(false);
// // //         setAutoDetecting(false);
// // //         toast.error(errorMessage, { id: toastId });
// // //       },
// // //       {
// // //         enableHighAccuracy: true,
// // //         timeout: 30000,
// // //         maximumAge: 0 // Always get fresh location
// // //       }
// // //     );
// // //   };

// // //   // Get complete address from GPS coordinates (Reverse Geocoding)
// // //   const getAddressFromCoordinates = async (location, toastId) => {
// // //     try {
// // //       const response = await fetch(
// // //         `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.latitude}&lon=${location.longitude}&zoom=18&addressdetails=1`
// // //       );
      
// // //       const data = await response.json();
// // //       console.log('🗺️ Reverse geocoding result:', data);
      
// // //       if (data && data.address) {
// // //         const address = data.address;
        
// // //         // Extract address components
// // //         const city = address.city || address.town || address.village || address.municipality || '';
// // //         const state = address.state || '';
// // //         const pincode = address.postcode || '';
// // //         const country = address.country || 'India';
        
// // //         // Build complete address
// // //         const completeAddress = [
// // //           address.road || address.street,
// // //           address.suburb || address.neighbourhood,
// // //           address.city || address.town || address.village,
// // //           address.state_district,
// // //           address.state,
// // //           address.postcode
// // //         ].filter(Boolean).join(', ');
        
// // //         console.log('📍 Detected Location:', {
// // //           city,
// // //           state,
// // //           pincode,
// // //           completeAddress
// // //         });
        
// // //         // Update form data with detected location
// // //         setFormdata(prev => ({
// // //           ...prev,
// // //           GPS_Latitude: location.latitude,
// // //           GPS_Longitude: location.longitude,
// // //           GPS_Accuracy: location.accuracy,
// // //           GPS_Timestamp: location.timestamp,
// // //           City_Name: city,
// // //           State_Name: state,
// // //           Pincode: pincode,
// // //           Complete_Address: completeAddress,
// // //           Location_Verified: true,
// // //           Detected_City: city,
// // //           Detected_State: state
// // //         }));
        
// // //         setLocationVerified(true);
        
// // //         // Fetch pincodes for the detected city
// // //         if (city) {
// // //           fetchPincodesForCity(city);
// // //         }
        
// // //         toast.success(`✅ Location detected: ${city}, ${state}`, { id: toastId, duration: 4000 });
        
// // //       } else {
// // //         toast.error('Could not get address details. Please enter manually.', { id: toastId });
// // //       }
// // //     } catch (error) {
// // //       console.error('Address fetch error:', error);
// // //       toast.error('Error getting address. Please enter manually.', { id: toastId });
// // //     }
// // //   };

// // //   // Refresh/Re-detect location
// // //   const refreshLocation = () => {
// // //     // Clear existing location data
// // //     setCurrentLocation(null);
// // //     setLocationVerified(false);
// // //     setFormdata(prev => ({
// // //       ...prev,
// // //       GPS_Latitude: null,
// // //       GPS_Longitude: null,
// // //       GPS_Accuracy: null,
// // //       GPS_Timestamp: null,
// // //       Location_Verified: false
// // //     }));
    
// // //     // Trigger auto-detection again
// // //     autoDetectLocation();
// // //   };

// // //   // Get current date in YYYY-MM-DD format
// // //   const getCurrentDate = () => {
// // //     const today = new Date();
// // //     const year = today.getFullYear();
// // //     const month = String(today.getMonth() + 1).padStart(2, '0');
// // //     const day = String(today.getDate()).padStart(2, '0');
// // //     return `${year}-${month}-${day}`;
// // //   };

// // //   // Format date to YYYY-MM-DD for input field
// // //   const formatDateForInput = (date) => {
// // //     if (!date) return getCurrentDate();
// // //     const dateObj = typeof date === 'string' ? new Date(date) : date;
// // //     const year = dateObj.getFullYear();
// // //     const month = String(dateObj.getMonth() + 1).padStart(2, '0');
// // //     const day = String(dateObj.getDate()).padStart(2, '0');
// // //     return `${year}-${month}-${day}`;
// // //   };

// // //   // Initialize form when it opens
// // //   // useEffect(() => {
// // //   //   if (visible && !formdata?._id) {
// // //   //     // Initialize form with default values for new entry
// // //   //     const initialData = {
// // //   //       Country_ID: '101',
// // //   //       Country_Name: 'India',
// // //   //       Employee_Name: currentUserName,
// // //   //       Visit_Date: getCurrentDate(),
// // //   //       Status: 'Submitted',
// // //   //       State_ID: '',
// // //   //       State_Name: '',
// // //   //       City_ID: '',
// // //   //       City_Name: '',
// // //   //       Region: '',
// // //   //       Pincode: '',
// // //   //       Complete_Address: '',
// // //   //       Bunk_Name: '',
// // //   //       Oil_Company: '',
// // //   //       Dealer_Name: '',
// // //   //       Dealer_Contact: '',
// // //   //       Visit_Notes: '',
// // //   //       GPS_Latitude: null,
// // //   //       GPS_Longitude: null,
// // //   //       GPS_Accuracy: null,
// // //   //       GPS_Timestamp: null
// // //   //     };
// // //   //     console.log('Initializing form with:', initialData);
// // //   //     setFormdata(initialData);
      
// // //   //     // Auto-detect location when form opens (like Zomato/Swiggy/Amazon)
// // //   //     setTimeout(() => {
// // //   //       autoDetectLocation();
// // //   //     }, 500); // Small delay to ensure form is ready
// // //   //   }

// // //   //   // Set image preview if editing
// // //   //   if (formdata?.Visit_Image) {
// // //   //     setImagePreview(formdata.Visit_Image);
// // //   //   }

// // //   //   // Set country/state/city IDs if editing
// // //   //   if (formdata?.Country_ID) {
// // //   //     setCountryid(Number(formdata.Country_ID));
// // //   //   }
// // //   //   if (formdata?.State_ID) {
// // //   //     setStateid(Number(formdata.State_ID));
// // //   //   }
// // //   //   if (formdata?.City_ID) {
// // //   //     setCityid(Number(formdata.City_ID));
// // //   //   }
    
// // //   //   // Set location verified if editing existing record
// // //   //   if (formdata?._id && formdata?.GPS_Latitude) {
// // //   //     setLocationVerified(true);
// // //   //     setCurrentLocation({
// // //   //       latitude: formdata.GPS_Latitude,
// // //   //       longitude: formdata.GPS_Longitude,
// // //   //       accuracy: formdata.GPS_Accuracy,
// // //   //       timestamp: formdata.GPS_Timestamp
// // //   //     });
// // //   //   }
// // //   // }, [visible, formdata?._id]);

// // //   useEffect(() => {
// // //     if (visible && !formdata?._id) {
// // //       // Initialize form with default values for new entry
// // //       const initialData = {
// // //         Country_ID: '101',
// // //         Country_Name: 'India',
// // //         Employee_Name: currentUserName,
// // //         Visit_Date: getCurrentDate(),
// // //         Status: 'Submitted',
// // //         State_ID: '',
// // //         State_Name: '',
// // //         City_ID: '',
// // //         City_Name: '',
// // //         Region: '',
// // //         Pincode: '',
// // //         Complete_Address: '',
// // //         Bunk_Name: '',
// // //         Oil_Company: '',
// // //         Dealer_Name: '',
// // //         Dealer_Contact: '',
// // //         Visit_Notes: '',
// // //         GPS_Latitude: null,
// // //         GPS_Longitude: null,
// // //         GPS_Accuracy: null,
// // //         GPS_Timestamp: null
// // //       };
// // //       console.log('Initializing form with:', initialData);
// // //       setFormdata(initialData);
      
// // //       // Auto-detect location when form opens (like Zomato/Swiggy/Amazon)
// // //       setTimeout(() => {
// // //         autoDetectLocation();
// // //       }, 500); // Small delay to ensure form is ready
// // //     }

// // //     // Set image preview if editing
// // //     if (formdata?.Visit_Image) {
// // //       // Check if it's a string path (existing image from server)
// // //       if (typeof formdata.Visit_Image === 'string') {
// // //         setImagePreview(`${apiendpoint()}/${formdata.Visit_Image}`);
// // //       } else if (formdata.Visit_Image instanceof File) {
// // //         // Newly uploaded file
// // //         const reader = new FileReader();
// // //         reader.onload = (event) => {
// // //           setImagePreview(event.target.result);
// // //         };
// // //         reader.readAsDataURL(formdata.Visit_Image);
// // //       }
// // //     } else {
// // //       setImagePreview(null);
// // //     }

// // //     // Set country/state/city IDs if editing
// // //     if (formdata?.Country_ID) {
// // //       setCountryid(Number(formdata.Country_ID));
// // //     }
// // //     if (formdata?.State_ID) {
// // //       setStateid(Number(formdata.State_ID));
// // //     }
// // //     if (formdata?.City_ID) {
// // //       setCityid(Number(formdata.City_ID));
// // //     }
    
// // //     // Set location verified if editing existing record
// // //     if (formdata?._id && formdata?.GPS_Latitude) {
// // //       setLocationVerified(true);
// // //       setCurrentLocation({
// // //         latitude: formdata.GPS_Latitude,
// // //         longitude: formdata.GPS_Longitude,
// // //         accuracy: formdata.GPS_Accuracy,
// // //         timestamp: formdata.GPS_Timestamp
// // //       });
// // //     }
// // //   }, [visible, formdata?._id, formdata?.Visit_Image]);

// // //   const handleImageChange = (e) => {
// // //     if (e.target.files && e.target.files[0]) {
// // //       const file = e.target.files[0];
// // //       const reader = new FileReader();
      
// // //       reader.onload = (event) => {
// // //         setImagePreview(event.target.result);
// // //       };
      
// // //       reader.readAsDataURL(file);
// // //       handlechange(e);
// // //     }
// // //   };

// // //   const handleCountryChange = (country) => {
// // //     console.log('Country selected:', country);
// // //     setCountryid(country.id);
// // //     setStateid(0);
// // //     setCityid(0);
    
// // //     const updatedData = {
// // //       ...formdata,
// // //       Country_ID: String(country.id),
// // //       Country_Name: country.name,
// // //       State_ID: '',
// // //       State_Name: '',
// // //       City_ID: '',
// // //       City_Name: '',
// // //       Region: '',
// // //       Pincode: ''
// // //     };
    
// // //     console.log('Updated data after country selection:', updatedData);
// // //     setFormdata(updatedData);
// // //     setPincodes([]);
// // //   };

// // //   const handleStateChange = (state) => {
// // //     console.log('State selected:', state);
// // //     setStateid(state.id);
// // //     setCityid(0);
    
// // //     const updatedData = {
// // //       ...formdata,
// // //       State_ID: String(state.id),
// // //       State_Name: state.name,
// // //       City_ID: '',
// // //       City_Name: '',
// // //       Region: '',
// // //       Pincode: ''
// // //     };
    
// // //     console.log('Updated data after state selection:', updatedData);
// // //     setFormdata(updatedData);
// // //     setPincodes([]);
// // //   };

// // //   const handleCityChange = (city) => {
// // //     console.log('City onChange triggered');
// // //     console.log('City object received:', city);
// // //     console.log('City object keys:', Object.keys(city));
    
// // //     // Handle different possible structures
// // //     const cityId = city.id || city.city_id;
// // //     const cityName = city.name || city.city_name;
    
// // //     console.log('Extracted cityId:', cityId);
// // //     console.log('Extracted cityName:', cityName);
    
// // //     if (!cityId || !cityName) {
// // //       console.error('City selection failed - missing id or name');
// // //       return;
// // //     }
    
// // //     setCityid(cityId);
    
// // //     // Create a clean copy without modifying Country_ID or State_ID
// // //     const updatedData = {
// // //       ...formdata,
// // //       City_ID: String(cityId),
// // //       City_Name: cityName,
// // //       Pincode: ''
// // //     };
    
// // //     console.log('Updated data after city selection:', updatedData);
// // //     console.log('City_ID set to:', updatedData.City_ID);
// // //     console.log('City_Name set to:', updatedData.City_Name);
    
// // //     setFormdata(updatedData);
    
// // //     // Fetch pincodes and region for selected city
// // //     fetchPincodesForCity(cityName);
// // //   };

// // //   const fetchPincodesForCity = async (cityName) => {
// // //     console.log('Fetching pincodes for:', cityName);
// // //     try {
// // //       const response = await fetch(`https://api.postalpincode.in/postoffice/${cityName}`);
// // //       const data = await response.json();
      
// // //       if (data && data[0]?.Status === 'Success' && data[0]?.PostOffice) {
// // //         const postOffices = data[0].PostOffice;
        
// // //         // Get unique pincodes
// // //         const uniquePincodes = [...new Set(postOffices.map(office => office.Pincode))];
// // //         setPincodes(uniquePincodes.sort());
        
// // //         // Auto-fill region - preserve existing City_ID and City_Name
// // //         if (postOffices.length > 0) {
// // //           const region = postOffices[0].Division || postOffices[0].Region || postOffices[0].District || '';
// // //           setFormdata(prevData => ({
// // //             ...prevData,
// // //             Region: region
// // //           }));
// // //         }
// // //       } else {
// // //         setPincodes([]);
// // //       }
// // //     } catch (error) {
// // //       console.error('Error fetching pincodes:', error);
// // //       setPincodes([]);
// // //     }
// // //   };

// // //   const handleClose = () => {
// // //     setVisible(false);
// // //     setErrors({});
// // //     setImagePreview(null);
// // //     setCountryid(101);
// // //     setStateid(0);
// // //     setCityid(0);
// // //     setPincodes([]);
// // //     setCurrentLocation(null);
// // //     setLocationError(null);
// // //     setLocationVerified(false);
// // //     setAutoDetecting(false);
// // //   };

// // //   const validateForm = () => {
// // //     console.log('=== FORM VALIDATION ===');
// // //     console.log('Full form data:', JSON.stringify(formdata, null, 2));
    
// // //     // Check GPS location verification
// // //     if (!locationVerified || !formdata.GPS_Latitude || !formdata.GPS_Longitude) {
// // //       console.error('❌ GPS location not captured');
// // //       toast.error('Please wait for location detection or refresh location!');
// // //       return false;
// // //     }
    
// // //     const requiredFields = {
// // //       'Visit_Date': 'Visit Date',
// // //       'Employee_Name': 'Employee Name',
// // //       'Country_ID': 'Country',
// // //       'State_Name': 'State',
// // //       'City_Name': 'City',
// // //       'Pincode': 'Pincode',
// // //       'Complete_Address': 'Complete Address',
// // //       'Bunk_Name': 'Petrol Bunk Name',
// // //       'Oil_Company': 'Oil Company',
// // //       'Dealer_Name': 'Dealer Name',
// // //       'Dealer_Contact': 'Dealer Contact',
// // //       'Visit_Notes': 'Visit Notes',
// // //       'Visit_Image': 'Visit Image'
// // //     };

// // //     const missingFields = [];
    
// // //     for (const [field, label] of Object.entries(requiredFields)) {
// // //       const value = formdata[field];
// // //       console.log(`Checking ${field} (${label}):`, value);
// // //       if (!value || value === '' || value === null || value === undefined) {
// // //         missingFields.push(label);
// // //       }
// // //     }
    
// // //     if (missingFields.length > 0) {
// // //       console.error('❌ Missing required fields:', missingFields);
// // //       toast.error(`Please fill in: ${missingFields.join(', ')}`);
// // //       return false;
// // //     }

// // //     console.log('✅ All fields validated successfully');
// // //     console.log('📍 GPS Location:', {
// // //       lat: formdata.GPS_Latitude,
// // //       lng: formdata.GPS_Longitude,
// // //       accuracy: formdata.GPS_Accuracy
// // //     });
    
// // //     return true;
// // //   };

// // //   const handleFormSubmit = (e) => {
// // //     e.preventDefault();
    
// // //     console.log('Form data before submit:', formdata);
    
// // //     // Validate form
// // //     if (!validateForm()) {
// // //       return;
// // //     }

// // //     if (formdata?._id) {
// // //       handleupdate(e);
// // //     } else {
// // //       handlesave(e);
// // //     }
// // //   };

// // //   if (!visible) return null;

// // //   const isEditMode = !!formdata?._id;

// // //   return (
// // //     <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
// // //       <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
// // //         {/* Modal Header */}
// // //         <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
// // //           <div className="flex items-center gap-3">
// // //             <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-cyan-500">
// // //               <MapPin className="w-5 h-5 text-white" />
// // //             </div>
// // //             <div>
// // //               <h3 className="text-xl font-semibold text-slate-900">
// // //                 {isEditMode ? 'Edit Field Visit' : 'Petrol Bunk Field Visit'}
// // //               </h3>
// // //               <p className="text-sm text-slate-500">
// // //                 Record dealer visit and petrol bunk details
// // //               </p>
// // //             </div>
// // //           </div>
// // //           <button
// // //             onClick={handleClose}
// // //             className="text-gray-400 hover:text-gray-600 transition-colors"
// // //           >
// // //             <X className="w-6 h-6" />
// // //           </button>
// // //         </div>

// // //         {/* Modal Body - Scrollable */}
// // //         <div className="p-6 overflow-y-auto flex-1">
// // //           <div className="space-y-6">
// // //             {/* Auto Location Detection Banner */}
// // //             {autoDetecting && (
// // //               <div className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg p-4 flex items-center gap-3 animate-pulse">
// // //                 <Navigation className="w-6 h-6 animate-spin" />
// // //                 <div>
// // //                   <p className="font-semibold">Detecting your location...</p>
// // //                   <p className="text-sm text-blue-100">Please wait while we fetch your current location</p>
// // //                 </div>
// // //               </div>
// // //             )}

// // //             {/* Location Verification Status */}
// // //             <div className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-200 rounded-lg p-4">
// // //               <div className="flex items-start justify-between">
// // //                 <div className="flex-1">
// // //                   <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
// // //                     <MapPin className="w-5 h-5 text-purple-600" />
// // //                     Current Location Status
// // //                   </h4>
                  
// // //                   {locationVerified && currentLocation ? (
// // //                     <div className="space-y-3">
// // //                       <div className="flex items-center gap-2 text-green-600 font-medium">
// // //                         <Check className="w-5 h-5" />
// // //                         <span>Location Detected Successfully ✓</span>
// // //                       </div>
                      
// // //                       <div className="bg-white border border-green-200 rounded-lg p-3 space-y-2">
// // //                         <div className="text-sm">
// // //                           <span className="text-gray-600">📍 Address:</span>
// // //                           <p className="font-medium text-gray-800 mt-1">{formdata.Complete_Address || 'Detecting...'}</p>
// // //                         </div>
                        
// // //                         <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-gray-200">
// // //                           <div>
// // //                             <span className="text-gray-500">City:</span>
// // //                             <span className="ml-2 font-semibold text-gray-700">{formdata.City_Name}</span>
// // //                           </div>
// // //                           <div>
// // //                             <span className="text-gray-500">State:</span>
// // //                             <span className="ml-2 font-semibold text-gray-700">{formdata.State_Name}</span>
// // //                           </div>
// // //                           <div>
// // //                             <span className="text-gray-500">Pincode:</span>
// // //                             <span className="ml-2 font-semibold text-gray-700">{formdata.Pincode}</span>
// // //                           </div>
// // //                           <div>
// // //                             <span className="text-gray-500">Accuracy:</span>
// // //                             <span className="ml-2 font-semibold text-gray-700">{currentLocation.accuracy?.toFixed(0)}m</span>
// // //                           </div>
// // //                         </div>
// // //                       </div>
                      
// // //                       <div className="flex gap-3">
// // //                         <a
// // //                           href={`https://www.google.com/maps?q=${currentLocation.latitude},${currentLocation.longitude}`}
// // //                           target="_blank"
// // //                           rel="noopener noreferrer"
// // //                           className="text-blue-600 text-sm hover:underline inline-flex items-center gap-1"
// // //                         >
// // //                           📍 View on Google Maps
// // //                         </a>
// // //                       </div>
// // //                     </div>
// // //                   ) : locationError ? (
// // //                     <div className="space-y-3">
// // //                       <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
// // //                         ⚠️ {locationError}
// // //                       </div>
// // //                     </div>
// // //                   ) : (
// // //                     <div className="text-sm text-gray-600 bg-white p-3 rounded-lg border border-purple-200">
// // //                       ⏳ Waiting for location detection...
// // //                     </div>
// // //                   )}
// // //                 </div>
                
// // //                 <button
// // //                   type="button"
// // //                   onClick={refreshLocation}
// // //                   disabled={gettingLocation}
// // //                   className="ml-3 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
// // //                   title="Refresh location"
// // //                 >
// // //                   <RefreshCw className={`w-4 h-4 ${gettingLocation ? 'animate-spin' : ''}`} />
// // //                   Refresh
// // //                 </button>
// // //               </div>
// // //             </div>

// // //             {/* Visit Date and Employee Name */}
// // //             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // //               <div>
// // //                 <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                   Visit Date <span className="text-red-500">*</span>
// // //                 </label>
// // //                 <div className="relative">
// // //                   <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
// // //                   <input
// // //                     type="date"
// // //                     name="Visit_Date"
// // //                     value={formatDateForInput(formdata?.Visit_Date)}
// // //                     onChange={handlechange}
// // //                     className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // //                     required
// // //                   />
// // //                 </div>
// // //               </div>

// // //               <div>
// // //                 <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                   Employee Name <span className="text-red-500">*</span>
// // //                 </label>
// // //                 <input
// // //                   type="text"
// // //                   name="Employee_Name"
// // //                   value={formdata?.Employee_Name || currentUserName}
// // //                   onChange={handlechange}
// // //                   disabled
// // //                   className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
// // //                   required
// // //                 />
// // //                 <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
// // //               </div>
// // //             </div>

// // //             {/* Location Details - Auto-filled */}
// // //             <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4">
// // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // //                 <MapPin className="w-5 h-5 text-green-600" />
// // //                 Location Details (Auto-detected)
// // //               </h4>
// // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     Country <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     value={formdata?.Country_Name || 'India'}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50"
// // //                     readOnly
// // //                   />
// // //                 </div>

// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     State <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     name="State_Name"
// // //                     value={formdata?.State_Name || ''}
// // //                     onChange={handlechange}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // //                     placeholder="Auto-detected or enter manually"
// // //                   />
// // //                 </div>

// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     City <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     name="City_Name"
// // //                     value={formdata?.City_Name || ''}
// // //                     onChange={handlechange}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // //                     placeholder="Auto-detected or enter manually"
// // //                   />
// // //                 </div>

// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     Pincode <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     name="Pincode"
// // //                     value={formdata?.Pincode || ''}
// // //                     onChange={handlechange}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // //                     placeholder="Auto-detected or enter manually"
// // //                     maxLength="6"
// // //                   />
// // //                 </div>

// // //                 <div className="md:col-span-2">
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     Complete Address <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <textarea
// // //                     name="Complete_Address"
// // //                     value={formdata?.Complete_Address || ''}
// // //                     onChange={handlechange}
// // //                     rows="3"
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
// // //                     placeholder="Auto-detected full address or enter manually"
// // //                     required
// // //                   />
// // //                 </div>
// // //               </div>
// // //             </div>

// // //             {/* Petrol Bunk Details */}
// // //             <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-4">
// // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // //                 <Building2 className="w-5 h-5 text-orange-600" />
// // //                 Petrol Bunk Details
// // //               </h4>
// // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     Petrol Bunk Name <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     name="Bunk_Name"
// // //                     value={formdata?.Bunk_Name || ''}
// // //                     onChange={handlechange}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // //                     placeholder="E.g., Indian Oil Petrol Pump"
// // //                     required
// // //                   />
// // //                 </div>

// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     Oil Company <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <select
// // //                     name="Oil_Company"
// // //                     value={formdata?.Oil_Company || ''}
// // //                     onChange={handlechange}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
// // //                     required
// // //                   >
// // //                     <option value="">Select Oil Company</option>
// // //                     <option value="Indian Oil">Indian Oil</option>
// // //                     <option value="Bharat Petroleum">Bharat Petroleum</option>
// // //                     <option value="Hindustan Petroleum">Hindustan Petroleum</option>
// // //                     <option value="Reliance">Reliance</option>
// // //                     <option value="Shell">Shell</option>
// // //                     <option value="Essar">Essar</option>
// // //                     <option value="Nayara Energy">Nayara Energy</option>
// // //                     <option value="Other">Other</option>
// // //                   </select>
// // //                 </div>
// // //               </div>
// // //             </div>

// // //             {/* Dealer Details */}
// // //             <div className="bg-cyan-50 border-l-4 border-cyan-500 rounded-lg p-4">
// // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // //                 <Building2 className="w-5 h-5 text-cyan-600" />
// // //                 Dealer Information
// // //               </h4>
// // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     Dealer Name <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     name="Dealer_Name"
// // //                     value={formdata?.Dealer_Name || ''}
// // //                     onChange={handlechange}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // //                     placeholder="Enter dealer's name"
// // //                     required
// // //                   />
// // //                 </div>

// // //                 <div>
// // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                     Dealer Contact Number <span className="text-red-500">*</span>
// // //                   </label>
// // //                   <input
// // //                     type="tel"
// // //                     name="Dealer_Contact"
// // //                     value={formdata?.Dealer_Contact || ''}
// // //                     onChange={handlechange}
// // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // //                     placeholder="Enter contact number"
// // //                     maxLength="10"
// // //                     required
// // //                   />
// // //                 </div>
// // //               </div>
// // //             </div>

// // //             {/* Visit Notes */}
// // //             <div>
// // //               <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                 Visit Notes <span className="text-red-500">*</span>
// // //               </label>
// // //               <textarea
// // //                 name="Visit_Notes"
// // //                 value={formdata?.Visit_Notes || ''}
// // //                 onChange={handlechange}
// // //                 rows="4"
// // //                 className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
// // //                 placeholder="Write your observations, discussions, and any important points from the visit..."
// // //                 required
// // //               />
// // //             </div>

// // //             {/* Visit Verification Image */}
// // //             <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 bg-gradient-to-br from-blue-50 to-cyan-50">
// // //               <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
// // //                 <Camera className="w-5 h-5 text-blue-600" />
// // //                 Visit Verification Photo <span className="text-red-500">*</span>
// // //               </label>
// // //               <p className="text-xs text-gray-600 mb-4">Upload photo proof of your visit</p>
              
// // //               {imagePreview ? (
// // //                 <div className="relative inline-block">
// // //                   <img 
// // //                     src={imagePreview} 
// // //                     alt="Visit Verification" 
// // //                     className="max-w-full h-48 object-contain rounded-lg border-2 border-blue-200 shadow-md"
// // //                   />
// // //                   <button
// // //                     type="button"
// // //                     onClick={() => {
// // //                       setImagePreview(null);
// // //                       setFormdata({...formdata, Visit_Image: null});
// // //                     }}
// // //                     className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
// // //                   >
// // //                     <X className="w-4 h-4" />
// // //                   </button>
// // //                 </div>
// // //               ) : (
// // //                 <div className="flex flex-col items-center justify-center py-6">
// // //                   <Camera className="w-12 h-12 text-blue-400 mb-3" />
// // //                   <label className="cursor-pointer">
// // //                     <div className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-cyan-700 transition-all shadow-md hover:shadow-lg">
// // //                       <Upload className="w-4 h-4" />
// // //                       Upload Visit Photo
// // //                     </div>
// // //                     <input
// // //                       type="file"
// // //                       name="Visit_Image"
// // //                       accept="image/*"
// // //                       onChange={handleImageChange}
// // //                       className="hidden"
// // //                       required={!formdata?.Visit_Image}
// // //                     />
// // //                   </label>
// // //                   <p className="text-xs text-gray-500 mt-2">PNG, JPG up to 5MB</p>
// // //                 </div>
// // //               )}
// // //             </div>

// // //             {/* Status */}
// // //             <div>
// // //               <label className="block text-sm font-medium text-gray-700 mb-2">
// // //                 Status <span className="text-red-500">*</span>
// // //               </label>
// // //               <select
// // //                 name="Status"
// // //                 value={formdata?.Status || 'Submitted'}
// // //                 onChange={handlechange}
// // //                 className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
// // //                 required
// // //               >
// // //                 <option value="Submitted">Submitted</option>
// // //                 <option value="In Review">In Review</option>
// // //                 <option value="Approved">Approved</option>
// // //                 <option value="Needs Clarification">Needs Clarification</option>
// // //               </select>
// // //             </div>
// // //           </div>
// // //         </div>

// // //         {/* Modal Footer */}
// // //         <div className="flex gap-3 p-6 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50 flex-shrink-0">
// // //           <button
// // //             type="button"
// // //             onClick={handleClose}
// // //             disabled={loading}
// // //             className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
// // //           >
// // //             Cancel
// // //           </button>
// // //           <button
// // //             type="button"
// // //             onClick={handleFormSubmit}
// // //             disabled={loading || !locationVerified}
// // //             className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium transition-all hover:from-blue-700 hover:to-cyan-700 hover:shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
// // //           >
// // //             {loading ? (
// // //               <>
// // //                 <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
// // //                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
// // //                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
// // //                 </svg>
// // //                 {isEditMode ? 'Updating...' : 'Submitting...'}
// // //               </>
// // //             ) : (
// // //               <>
// // //                 <Check className="w-5 h-5" />
// // //                 {isEditMode ? 'Update Visit' : 'Submit Visit Report'}
// // //               </>
// // //             )}
// // //           </button>
// // //         </div>
// // //       </div>
// // //     </div>
// // //   );
// // // }






// // // // import React, { useState, useEffect } from 'react';
// // // // import { X, Check, Calendar, MapPin, Upload, Building2, Camera } from 'lucide-react';
// // // // import { CountrySelect, StateSelect, CitySelect } from "react-country-state-city";
// // // // import "react-country-state-city/dist/react-country-state-city.css";

// // // // export default function PetrolBunkFieldVisitForm({ visible, setVisible, loading, formdata, setFormdata, handlechange, handlesave, handleupdate }) {
// // // //   const [errors, setErrors] = useState({});
// // // //   const [imagePreview, setImagePreview] = useState(null);
  
// // // //   // State for react-country-state-city
// // // //   const [countryid, setCountryid] = useState(101);
// // // //   const [stateid, setStateid] = useState(0);
// // // //   const [cityid, setCityid] = useState(0);
  
// // // //   // Pincode data
// // // //   const [pincodes, setPincodes] = useState([]);

// // // //   // Mock user details - replace with your actual token service
// // // //   const currentUserName = 'John Doe';

// // // //   // Get current date
// // // //   const getCurrentDate = () => {
// // // //     const today = new Date();
// // // //     const year = today.getFullYear();
// // // //     const month = String(today.getMonth() + 1).padStart(2, '0');
// // // //     const day = String(today.getDate()).padStart(2, '0');
// // // //     return `${year}-${month}-${day}`;
// // // //   };

// // // //   const formatDateForInput = (date) => {
// // // //     if (!date) return getCurrentDate();
// // // //     const dateObj = typeof date === 'string' ? new Date(date) : date;
// // // //     const year = dateObj.getFullYear();
// // // //     const month = String(dateObj.getMonth() + 1).padStart(2, '0');
// // // //     const day = String(dateObj.getDate()).padStart(2, '0');
// // // //     return `${year}-${month}-${day}`;
// // // //   };

// // // //   // Initialize form
// // // //   useEffect(() => {
// // // //     if (visible && !formdata?._id) {
// // // //       const initialData = {
// // // //         Country_ID: '101',
// // // //         Country_Name: 'India',
// // // //         Employee_Name: currentUserName,
// // // //         Visit_Date: getCurrentDate(),
// // // //         Status: 'Submitted',
// // // //         State_ID: '',
// // // //         State_Name: '',
// // // //         City_ID: '',
// // // //         City_Name: '',
// // // //         Region: '',
// // // //         Pincode: '',
// // // //         Complete_Address: '',
// // // //         Bunk_Name: '',
// // // //         Oil_Company: '',
// // // //         Dealer_Name: '',
// // // //         Dealer_Contact: '',
// // // //         Visit_Notes: ''
// // // //       };
      
// // // //       setFormdata(initialData);
// // // //     }

// // // //     // Set image preview if editing
// // // //     if (formdata?.Visit_Image) {
// // // //       if (typeof formdata.Visit_Image === 'string') {
// // // //         setImagePreview(formdata.Visit_Image);
// // // //       } else if (formdata.Visit_Image instanceof File) {
// // // //         const reader = new FileReader();
// // // //         reader.onload = (event) => {
// // // //           setImagePreview(event.target.result);
// // // //         };
// // // //         reader.readAsDataURL(formdata.Visit_Image);
// // // //       }
// // // //     } else {
// // // //       setImagePreview(null);
// // // //     }

// // // //     // Set location data if editing
// // // //     if (formdata?.Country_ID) setCountryid(Number(formdata.Country_ID));
// // // //     if (formdata?.State_ID) setStateid(Number(formdata.State_ID));
// // // //     if (formdata?.City_ID) setCityid(Number(formdata.City_ID));
// // // //   }, [visible, formdata?._id, formdata?.Visit_Image]);

// // // //   const handleImageChange = (e) => {
// // // //     if (e.target.files && e.target.files[0]) {
// // // //       const file = e.target.files[0];
// // // //       const reader = new FileReader();
      
// // // //       reader.onload = (event) => {
// // // //         setImagePreview(event.target.result);
// // // //       };
      
// // // //       reader.readAsDataURL(file);
// // // //       handlechange(e);
// // // //     }
// // // //   };

// // // //   const handleCountryChange = (country) => {
// // // //     setCountryid(country.id);
// // // //     setStateid(0);
// // // //     setCityid(0);
    
// // // //     setFormdata({
// // // //       ...formdata,
// // // //       Country_ID: String(country.id),
// // // //       Country_Name: country.name,
// // // //       State_ID: '',
// // // //       State_Name: '',
// // // //       City_ID: '',
// // // //       City_Name: '',
// // // //       Region: '',
// // // //       Pincode: ''
// // // //     });
// // // //     setPincodes([]);
// // // //   };

// // // //   const handleStateChange = (state) => {
// // // //     setStateid(state.id);
// // // //     setCityid(0);
    
// // // //     setFormdata({
// // // //       ...formdata,
// // // //       State_ID: String(state.id),
// // // //       State_Name: state.name,
// // // //       City_ID: '',
// // // //       City_Name: '',
// // // //       Region: '',
// // // //       Pincode: ''
// // // //     });
// // // //     setPincodes([]);
// // // //   };

// // // //   const handleCityChange = (city) => {
// // // //     const cityId = city.id;
// // // //     const cityName = city.name;
    
// // // //     setCityid(cityId);
    
// // // //     setFormdata({
// // // //       ...formdata,
// // // //       City_ID: String(cityId),
// // // //       City_Name: cityName,
// // // //       Pincode: ''
// // // //     });
    
// // // //     fetchPincodesForCity(cityName);
// // // //   };

// // // //   const fetchPincodesForCity = async (cityName) => {
// // // //     try {
// // // //       const response = await fetch(`https://api.postalpincode.in/postoffice/${cityName}`);
// // // //       const data = await response.json();
      
// // // //       if (data && data[0]?.Status === 'Success' && data[0]?.PostOffice) {
// // // //         const postOffices = data[0].PostOffice;
// // // //         const uniquePincodes = [...new Set(postOffices.map(office => office.Pincode))];
// // // //         setPincodes(uniquePincodes.sort());
        
// // // //         if (postOffices.length > 0) {
// // // //           const region = postOffices[0].Division || postOffices[0].Region || postOffices[0].District || '';
// // // //           setFormdata(prevData => ({
// // // //             ...prevData,
// // // //             Region: region
// // // //           }));
// // // //         }
// // // //       } else {
// // // //         setPincodes([]);
// // // //       }
// // // //     } catch (error) {
// // // //       console.error('Error fetching pincodes:', error);
// // // //       setPincodes([]);
// // // //     }
// // // //   };

// // // //   const handleClose = () => {
// // // //     setVisible(false);
// // // //     setErrors({});
// // // //     setImagePreview(null);
// // // //     setCountryid(101);
// // // //     setStateid(0);
// // // //     setCityid(0);
// // // //     setPincodes([]);
// // // //   };

// // // //   const validateForm = () => {
// // // //     console.log('=== FORM VALIDATION ===');
// // // //     console.log('Full form data:', formdata);
    
// // // //     const requiredFields = {
// // // //       'Visit_Date': 'Visit Date',
// // // //       'Employee_Name': 'Employee Name',
// // // //       'Country_ID': 'Country',
// // // //       'State_Name': 'State',
// // // //       'City_Name': 'City',
// // // //       'Pincode': 'Pincode',
// // // //       'Complete_Address': 'Complete Address',
// // // //       'Bunk_Name': 'Petrol Bunk Name',
// // // //       'Oil_Company': 'Oil Company',
// // // //       'Dealer_Name': 'Dealer Name',
// // // //       'Dealer_Contact': 'Dealer Contact',
// // // //       'Visit_Notes': 'Visit Notes',
// // // //       'Visit_Image': 'Visit Image'
// // // //     };

// // // //     const missingFields = [];
    
// // // //     for (const [field, label] of Object.entries(requiredFields)) {
// // // //       const value = formdata[field];
// // // //       if (!value || value === '' || value === null || value === undefined) {
// // // //         missingFields.push(label);
// // // //       }
// // // //     }
    
// // // //     if (missingFields.length > 0) {
// // // //       console.error('❌ Missing required fields:', missingFields);
// // // //       alert(`Please fill in: ${missingFields.join(', ')}`);
// // // //       return false;
// // // //     }

// // // //     console.log('✅ All fields validated successfully');
// // // //     return true;
// // // //   };

// // // //   const handleFormSubmit = (e) => {
// // // //     e.preventDefault();
    
// // // //     if (!validateForm()) {
// // // //       return;
// // // //     }

// // // //     if (formdata?._id) {
// // // //       handleupdate(e);
// // // //     } else {
// // // //       handlesave(e);
// // // //     }
// // // //   };

// // // //   if (!visible) return null;

// // // //   const isEditMode = !!formdata?._id;

// // // //   return (
// // // //     <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
// // // //       <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
// // // //         {/* Header */}
// // // //         <div className="flex items-center justify-between p-6 border-b border-gray-200">
// // // //           <div className="flex items-center gap-3">
// // // //             <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-cyan-500">
// // // //               <MapPin className="w-5 h-5 text-white" />
// // // //             </div>
// // // //             <div>
// // // //               <h3 className="text-xl font-semibold text-slate-900">
// // // //                 {isEditMode ? 'Edit Field Visit' : 'Petrol Bunk Field Visit'}
// // // //               </h3>
// // // //               <p className="text-sm text-slate-500">
// // // //                 Record dealer visit and petrol bunk details
// // // //               </p>
// // // //             </div>
// // // //           </div>
// // // //           <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors">
// // // //             <X className="w-6 h-6" />
// // // //           </button>
// // // //         </div>

// // // //         {/* Body */}
// // // //         <div className="p-6 overflow-y-auto flex-1">
// // // //           <div className="space-y-6">
// // // //             {/* Visit Date and Employee */}
// // // //             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //               <div>
// // // //                 <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                   Visit Date <span className="text-red-500">*</span>
// // // //                 </label>
// // // //                 <div className="relative">
// // // //                   <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
// // // //                   <input
// // // //                     type="date"
// // // //                     name="Visit_Date"
// // // //                     value={formatDateForInput(formdata?.Visit_Date)}
// // // //                     onChange={handlechange}
// // // //                     className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                   />
// // // //                 </div>
// // // //               </div>

// // // //               <div>
// // // //                 <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                   Employee Name <span className="text-red-500">*</span>
// // // //                 </label>
// // // //                 <input
// // // //                   type="text"
// // // //                   value={formdata?.Employee_Name || currentUserName}
// // // //                   disabled
// // // //                   className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
// // // //                 />
// // // //                 <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
// // // //               </div>
// // // //             </div>

// // // //             {/* Manual Location Entry */}
// // // //             <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
// // // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // // //                 <MapPin className="w-5 h-5 text-blue-600" />
// // // //                 Location Details
// // // //               </h4>
// // // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Country <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <CountrySelect
// // // //                     onChange={handleCountryChange}
// // // //                     placeHolder="Select Country"
// // // //                     defaultValue={countryid}
// // // //                   />
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     State <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <StateSelect
// // // //                     countryid={countryid}
// // // //                     onChange={handleStateChange}
// // // //                     placeHolder="Select State"
// // // //                     defaultValue={stateid}
// // // //                   />
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     City <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <CitySelect
// // // //                     countryid={countryid}
// // // //                     stateid={stateid}
// // // //                     onChange={handleCityChange}
// // // //                     placeHolder="Select City"
// // // //                     defaultValue={cityid}
// // // //                   />
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Pincode <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   {pincodes.length > 0 ? (
// // // //                     <select
// // // //                       name="Pincode"
// // // //                       value={formdata?.Pincode || ''}
// // // //                       onChange={handlechange}
// // // //                       className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     >
// // // //                       <option value="">Select Pincode</option>
// // // //                       {pincodes.map(pin => (
// // // //                         <option key={pin} value={pin}>{pin}</option>
// // // //                       ))}
// // // //                     </select>
// // // //                   ) : (
// // // //                     <input
// // // //                       type="text"
// // // //                       name="Pincode"
// // // //                       value={formdata?.Pincode || ''}
// // // //                       onChange={handlechange}
// // // //                       className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                       placeholder="Enter pincode"
// // // //                       maxLength="6"
// // // //                     />
// // // //                   )}
// // // //                 </div>

// // // //                 <div className="md:col-span-2">
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Complete Address <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <textarea
// // // //                     name="Complete_Address"
// // // //                     value={formdata?.Complete_Address || ''}
// // // //                     onChange={handlechange}
// // // //                     rows="3"
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
// // // //                     placeholder="Enter complete address"
// // // //                   />
// // // //                 </div>
// // // //               </div>
// // // //             </div>

// // // //             {/* Petrol Bunk Details */}
// // // //             <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-4">
// // // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // // //                 <Building2 className="w-5 h-5 text-orange-600" />
// // // //                 Petrol Bunk Details
// // // //               </h4>
// // // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Petrol Bunk Name <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     name="Bunk_Name"
// // // //                     value={formdata?.Bunk_Name || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     placeholder="E.g., Indian Oil Petrol Pump"
// // // //                   />
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Oil Company <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <select
// // // //                     name="Oil_Company"
// // // //                     value={formdata?.Oil_Company || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
// // // //                   >
// // // //                     <option value="">Select Oil Company</option>
// // // //                     <option value="Indian Oil">Indian Oil</option>
// // // //                     <option value="Bharat Petroleum">Bharat Petroleum</option>
// // // //                     <option value="Hindustan Petroleum">Hindustan Petroleum</option>
// // // //                     <option value="Reliance">Reliance</option>
// // // //                     <option value="Shell">Shell</option>
// // // //                     <option value="Essar">Essar</option>
// // // //                     <option value="Nayara Energy">Nayara Energy</option>
// // // //                     <option value="Other">Other</option>
// // // //                   </select>
// // // //                 </div>
// // // //               </div>
// // // //             </div>

// // // //             {/* Dealer Details */}
// // // //             <div className="bg-cyan-50 border-l-4 border-cyan-500 rounded-lg p-4">
// // // //               <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
// // // //                 <Building2 className="w-5 h-5 text-cyan-600" />
// // // //                 Dealer Information
// // // //               </h4>
// // // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Dealer Name <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     name="Dealer_Name"
// // // //                     value={formdata?.Dealer_Name || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     placeholder="Enter dealer's name"
// // // //                   />
// // // //                 </div>

// // // //                 <div>
// // // //                   <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                     Dealer Contact <span className="text-red-500">*</span>
// // // //                   </label>
// // // //                   <input
// // // //                     type="tel"
// // // //                     name="Dealer_Contact"
// // // //                     value={formdata?.Dealer_Contact || ''}
// // // //                     onChange={handlechange}
// // // //                     className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
// // // //                     placeholder="Enter contact number"
// // // //                     maxLength="10"
// // // //                   />
// // // //                 </div>
// // // //               </div>
// // // //             </div>

// // // //             {/* Visit Notes */}
// // // //             <div>
// // // //               <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                 Visit Notes <span className="text-red-500">*</span>
// // // //               </label>
// // // //               <textarea
// // // //                 name="Visit_Notes"
// // // //                 value={formdata?.Visit_Notes || ''}
// // // //                 onChange={handlechange}
// // // //                 rows="4"
// // // //                 className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
// // // //                 placeholder="Write your observations, discussions, and any important points from the visit..."
// // // //               />
// // // //             </div>

// // // //             {/* Visit Image */}
// // // //             <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 bg-gradient-to-br from-blue-50 to-cyan-50">
// // // //               <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
// // // //                 <Camera className="w-5 h-5 text-blue-600" />
// // // //                 Visit Verification Photo <span className="text-red-500">*</span>
// // // //               </label>
// // // //               <p className="text-xs text-gray-600 mb-4">Upload photo proof of your visit</p>
              
// // // //               {imagePreview ? (
// // // //                 <div className="relative inline-block">
// // // //                   <img 
// // // //                     src={imagePreview} 
// // // //                     alt="Visit" 
// // // //                     className="max-w-full h-48 object-contain rounded-lg border-2 border-blue-200 shadow-md"
// // // //                   />
// // // //                   <button
// // // //                     type="button"
// // // //                     onClick={() => {
// // // //                       setImagePreview(null);
// // // //                       setFormdata({...formdata, Visit_Image: null});
// // // //                     }}
// // // //                     className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
// // // //                   >
// // // //                     <X className="w-4 h-4" />
// // // //                   </button>
// // // //                 </div>
// // // //               ) : (
// // // //                 <label className="flex flex-col items-center justify-center py-6 cursor-pointer">
// // // //                   <Camera className="w-12 h-12 text-blue-400 mb-3" />
// // // //                   <div className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-cyan-700 transition-all shadow-md hover:shadow-lg inline-flex items-center gap-2">
// // // //                     <Upload className="w-4 h-4" />
// // // //                     Upload Visit Photo
// // // //                   </div>
// // // //                   <input
// // // //                     type="file"
// // // //                     name="Visit_Image"
// // // //                     accept="image/*"
// // // //                     onChange={handleImageChange}
// // // //                     className="hidden"
// // // //                   />
// // // //                   <p className="text-xs text-gray-500 mt-2">PNG, JPG up to 5MB</p>
// // // //                 </label>
// // // //               )}
// // // //             </div>

// // // //             {/* Status */}
// // // //             <div>
// // // //               <label className="block text-sm font-medium text-gray-700 mb-2">
// // // //                 Status <span className="text-red-500">*</span>
// // // //               </label>
// // // //               <select
// // // //                 name="Status"
// // // //                 value={formdata?.Status || 'Submitted'}
// // // //                 onChange={handlechange}
// // // //                 className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
// // // //               >
// // // //                 <option value="Submitted">Submitted</option>
// // // //                 <option value="In Review">In Review</option>
// // // //                 <option value="Approved">Approved</option>
// // // //                 <option value="Needs Clarification">Needs Clarification</option>
// // // //               </select>
// // // //             </div>
// // // //           </div>
// // // //         </div>

// // // //         {/* Footer */}
// // // //         <div className="flex gap-3 p-6 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50">
// // // //           <button
// // // //             type="button"
// // // //             onClick={handleClose}
// // // //             disabled={loading}
// // // //             className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
// // // //           >
// // // //             Cancel
// // // //           </button>
// // // //           <button
// // // //             type="button"
// // // //             onClick={handleFormSubmit}
// // // //             disabled={loading}
// // // //             className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-cyan-700 transition-all hover:shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
// // // //           >
// // // //             {loading ? (
// // // //               <>
// // // //                 <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
// // // //                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
// // // //                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
// // // //                 </svg>
// // // //                 {isEditMode ? 'Updating...' : 'Submitting...'}
// // // //               </>
// // // //             ) : (
// // // //               <>
// // // //                 <Check className="w-5 h-5" />
// // // //                 {isEditMode ? 'Update Visit' : 'Submit Visit Report'}
// // // //               </>
// // // //             )}
// // // //           </button>
// // // //         </div>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }


import React, { useState, useEffect } from 'react';
import { X, Check, Calendar, MapPin, Upload, Building2, Camera } from 'lucide-react';
import { CountrySelect, StateSelect, CitySelect } from "react-country-state-city";
import "react-country-state-city/dist/react-country-state-city.css";
import { getuserdetails } from '../../../../shared/services/Token/token';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';
import toast from 'react-hot-toast';

export default function PetrolBunkFieldVisitForm({ visible, setVisible, loading, formdata, setFormdata, handlechange, handlesave, handleupdate }) {
  const [errors, setErrors] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  
  // State for react-country-state-city
  const [countryid, setCountryid] = useState(101);
  const [stateid, setStateid] = useState(0);
  const [cityid, setCityid] = useState(0);
  
  // Pincode data
  const [pincodes, setPincodes] = useState([]);

  // Get current user details from token
  const userDetails = getuserdetails();
  const currentUserName = userDetails?.Name || '';

  // Get current date in YYYY-MM-DD format
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Format date to YYYY-MM-DD for input field
  const formatDateForInput = (date) => {
    if (!date) return getCurrentDate();
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Initialize form when it opens
  useEffect(() => {
    if (visible && !formdata?._id) {
      // Initialize form with default values for new entry
      const initialData = {
        Country_ID: '101',
        Country_Name: 'India',
        Employee_Name: currentUserName,
        Visit_Date: getCurrentDate(),
        Status: 'Submitted',
        State_ID: '',
        State_Name: '',
        City_ID: '',
        City_Name: '',
        Region: '',
        Pincode: '',
        Complete_Address: '',
        Bunk_Name: '',
        Oil_Company: '',
        Dealer_Name: '',
        Dealer_Contact: '',
        Visit_Notes: '',
        Purpose_of_Visit:'',
      };
      setFormdata(initialData);
      setImageFile(null);
      setImagePreview(null);
    }

    // Set image preview if editing
    if (visible && formdata?._id && formdata?.Visit_Image) {
      if (typeof formdata.Visit_Image === 'string') {
        setImagePreview(`${apiendpoint()}/${formdata.Visit_Image}`);
        setImageFile(null);
      }
    }

    // Set country/state/city IDs if editing
    if (formdata?.Country_ID) {
      setCountryid(Number(formdata.Country_ID));
    }
    if (formdata?.State_ID) {
      setStateid(Number(formdata.State_ID));
    }
    if (formdata?.City_ID) {
      setCityid(Number(formdata.City_ID));
    }
  }, [visible]);

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      console.log('=== IMAGE UPLOAD ===');
      console.log('File selected:', file.name);
      
      // Store file separately
      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target.result);
        console.log('Image preview created');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCountryChange = (country) => {
    setCountryid(country.id);
    setStateid(0);
    setCityid(0);
    
    setFormdata(prev => ({
      ...prev,
      Country_ID: String(country.id),
      Country_Name: country.name,
      State_ID: '',
      State_Name: '',
      City_ID: '',
      City_Name: '',
      Region: '',
      Pincode: ''
    }));
    setPincodes([]);
  };

  const handleStateChange = (state) => {
    setStateid(state.id);
    setCityid(0);
    
    setFormdata(prev => ({
      ...prev,
      State_ID: String(state.id),
      State_Name: state.name,
      City_ID: '',
      City_Name: '',
      Region: '',
      Pincode: ''
    }));
    setPincodes([]);
  };

  const handleCityChange = (city) => {
    const cityId = city.id || city.city_id;
    const cityName = city.name || city.city_name;
    
    if (!cityId || !cityName) {
      console.error('City selection failed - missing id or name');
      return;
    }
    
    setCityid(cityId);
    
    setFormdata(prev => ({
      ...prev,
      City_ID: String(cityId),
      City_Name: cityName,
      Pincode: ''
    }));
    
    fetchPincodesForCity(cityName);
  };

  const fetchPincodesForCity = async (cityName) => {
    try {
      const response = await fetch(`https://api.postalpincode.in/postoffice/${cityName}`);
      const data = await response.json();
      
      if (data && data[0]?.Status === 'Success' && data[0]?.PostOffice) {
        const postOffices = data[0].PostOffice;
        const uniquePincodes = [...new Set(postOffices.map(office => office.Pincode))];
        setPincodes(uniquePincodes.sort());
        
        if (postOffices.length > 0) {
          const region = postOffices[0].Division || postOffices[0].Region || postOffices[0].District || '';
          setFormdata(prev => ({
            ...prev,
            Region: region
          }));
        }
      } else {
        setPincodes([]);
      }
    } catch (error) {
      console.error('Error fetching pincodes:', error);
      setPincodes([]);
    }
  };

  const handleClose = () => {
    setVisible(false);
    setErrors({});
    setImagePreview(null);
    setImageFile(null);
    setCountryid(101);
    setStateid(0);
    setCityid(0);
    setPincodes([]);
  };

  const validateForm = () => {
    console.log('=== FORM VALIDATION ===');
    console.log('Form data:', formdata);
    console.log('Image file:', imageFile);
    
    const requiredFields = {
      'Visit_Date': 'Visit Date',
      'Employee_Name': 'Employee Name',
      'Country_ID': 'Country',
      'State_Name': 'State',
      'City_Name': 'City',
      'Pincode': 'Pincode',
      'Complete_Address': 'Complete Address',
      'Bunk_Name': 'Petrol Bunk Name',
      'Oil_Company': 'Oil Company',
      'Dealer_Name': 'Dealer Name',
      'Dealer_Contact': 'Dealer Contact',
      'Visit_Notes': 'Visit Notes',
      'Purpose_of_Visit': 'Purpose of Visit'
    };

    const missingFields = [];
    
    for (const [field, label] of Object.entries(requiredFields)) {
      const value = formdata[field];
      if (!value || value === '' || value === null || value === undefined) {
        missingFields.push(label);
      }
    }
    
    // Check image for new entries
    if (!formdata?._id && !imageFile) {
      missingFields.push('Visit Image');
    }
    
    if (missingFields.length > 0) {
      console.error('❌ Missing required fields:', missingFields);
      toast.error(`Please fill in: ${missingFields.join(', ')}`);
      return false;
    }

    console.log('✅ All fields validated successfully');
    return true;
  };

  // const handleFormSubmit = async (e) => {
  //   e.preventDefault();
    
  //   console.log('=== FORM SUBMIT ===');
  //   console.log('Current formdata:', formdata);
  //   console.log('Current imageFile:', imageFile);
    
  //   // Validate form
  //   if (!validateForm()) {
  //     return;
  //   }

  //   // Create a complete form data object with image
  //   const completeFormData = { ...formdata };
  //   if (imageFile) {
  //     completeFormData.Visit_Image = imageFile;
  //     console.log('Added image file to form data');
  //   }
    
  //   console.log('Complete form data to submit:', completeFormData);
    
  //   // Update formdata with complete data including image
  //   await setFormdata(completeFormData);
    
  //   // Use setTimeout to ensure state update completes
  //   setTimeout(() => {
  //     if (completeFormData?._id) {
  //       handleupdate(e, completeFormData);
  //     } else {
  //       handlesave(e, completeFormData);
  //     }
  //   }, 150);
  // };

const handleFormSubmit = async (e) => {
  e.preventDefault();
  
  console.log('=== FORM SUBMIT ===');
  console.log('Current formdata:', formdata);
  console.log('Current imageFile:', imageFile);
  
  // Validate form
  if (!validateForm()) {
    return;
  }

  // Create complete data object
  const completeFormData = { ...formdata };
  
  // Add the image file if it exists
  if (imageFile) {
    completeFormData.Visit_Image = imageFile;
    console.log('✅ Image file added to submission');
  }
  
  console.log('📤 Submitting data:', completeFormData);
  
  // Call the appropriate handler
  if (completeFormData?._id) {
    handleupdate(e, completeFormData);
  } else {
    handlesave(e, completeFormData);
  }
};


  if (!visible) return null;

  const isEditMode = !!formdata?._id;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-cyan-500">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                {isEditMode ? 'Edit Field Visit' : 'Petrol Bunk Field Visit'}
              </h3>
              <p className="text-sm text-slate-500">
                Record dealer visit and petrol bunk details
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="space-y-6">
            {/* Visit Date and Employee Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Visit Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="date"
                    name="Visit_Date"
                    value={formatDateForInput(formdata?.Visit_Date)}
                    onChange={handlechange}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Employee Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="Employee_Name"
                  value={formdata?.Employee_Name || currentUserName}
                  onChange={handlechange}
                  disabled
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
              </div>
            </div>

            {/* Location Details */}
            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Location Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Country <span className="text-red-500">*</span>
                  </label>
                  <CountrySelect
                    onChange={handleCountryChange}
                    placeHolder="Select Country"
                    defaultValue={countryid}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State <span className="text-red-500">*</span>
                  </label>
                  <StateSelect
                    countryid={countryid}
                    onChange={handleStateChange}
                    placeHolder="Select State"
                    defaultValue={stateid}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City <span className="text-red-500">*</span>
                  </label>
                  <CitySelect
                    countryid={countryid}
                    stateid={stateid}
                    onChange={handleCityChange}
                    placeHolder="Select City"
                    defaultValue={cityid}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pincode <span className="text-red-500">*</span>
                  </label>
                  {pincodes.length > 0 ? (
                    <select
                      name="Pincode"
                      value={formdata?.Pincode || ''}
                      onChange={handlechange}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Pincode</option>
                      {pincodes.map(pin => (
                        <option key={pin} value={pin}>{pin}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      name="Pincode"
                      value={formdata?.Pincode || ''}
                      onChange={handlechange}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter pincode"
                      maxLength="6"
                    />
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Complete Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="Complete_Address"
                    value={formdata?.Complete_Address || ''}
                    onChange={handlechange}
                    rows="3"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    placeholder="Enter complete address"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Petrol Bunk Details */}
            <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-orange-600" />
                Petrol Bunk Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Petrol Bunk Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="Bunk_Name"
                    value={formdata?.Bunk_Name || ''}
                    onChange={handlechange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="E.g., Indian Oil Petrol Pump"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Oil Company <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="Oil_Company"
                    value={formdata?.Oil_Company || ''}
                    onChange={handlechange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
                    required
                  >
                    <option value="">Select Oil Company</option>
                    <option value="Indian Oil">Indian Oil</option>
                    <option value="Bharat Petroleum">Bharat Petroleum</option>
                    <option value="Hindustan Petroleum">Hindustan Petroleum</option>
                    <option value="Reliance">Reliance</option>
                    <option value="Shell">Shell</option>
                    <option value="Essar">Essar</option>
                    <option value="Nayara Energy">Nayara Energy</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Dealer Details */}
            <div className="bg-cyan-50 border-l-4 border-cyan-500 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-cyan-600" />
                Dealer Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dealer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="Dealer_Name"
                    value={formdata?.Dealer_Name || ''}
                    onChange={handlechange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter dealer's name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dealer Contact Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    name="Dealer_Contact"
                    value={formdata?.Dealer_Contact || ''}
                    onChange={handlechange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter contact number"
                    maxLength="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Visit Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Visit Notes <span className="text-red-500">*</span>
              </label>
              <textarea
                name="Visit_Notes"
                value={formdata?.Visit_Notes || ''}
                onChange={handlechange}
                rows="4"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Write your observations, discussions, and any important points from the visit..."
                required
              />
            </div>
            
            <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Purpose of Visit <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="Purpose_of_Visit"
                    value={formdata?.Purpose_of_Visit || ''}
                    onChange={handlechange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
                    required
                  >
                    <option value="">Select Purpose</option>
                    <option value="DPD Visit">DPD Visit</option>
                    <option value="New Dealer Visit">New Dealer Visit</option>
                    <option value="Follow-up Visit">Follow-up Visit</option>
                    <option value="RO Office Visit">RO Office Visit</option>
                    <option value="Document collection Visit">Document collection Visit</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

            {/* Visit Verification Image */}
            <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 bg-gradient-to-br from-blue-50 to-cyan-50">
              <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <Camera className="w-5 h-5 text-blue-600" />
                Visit Verification Photo <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-gray-600 mb-4">Upload photo proof of your visit</p>
              
              {imagePreview ? (
                <div className="relative inline-block">
                  <img 
                    src={imagePreview} 
                    alt="Visit Verification" 
                    className="max-w-full h-48 object-contain rounded-lg border-2 border-blue-200 shadow-md"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setImageFile(null);
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6">
                  <Camera className="w-12 h-12 text-blue-400 mb-3" />
                  <label className="cursor-pointer">
                    <div className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-cyan-700 transition-all shadow-md hover:shadow-lg">
                      <Upload className="w-4 h-4" />
                      Upload Visit Photo
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-xs text-gray-500 mt-2">PNG, JPG up to 5MB</p>
                </div>
              )}
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status <span className="text-red-500">*</span>
              </label>
              <select
                name="Status"
                value={formdata?.Status || 'Submitted'}
                onChange={handlechange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
                required
              >
                <option value="Submitted">Submitted</option>
                <option value="In Review">In Review</option>
                <option value="Approved">Approved</option>
                <option value="Needs Clarification">Needs Clarification</option>
              </select>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50 flex-shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFormSubmit}
            disabled={loading}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium transition-all hover:from-blue-700 hover:to-cyan-700 hover:shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {isEditMode ? 'Updating...' : 'Submitting...'}
              </>
            ) : (
              <>
                <Check className="w-5 h-5" />
                {isEditMode ? 'Update Visit' : 'Submit Visit Report'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}



// import React, { useState, useEffect, useRef } from 'react';
// import {
//   X, Check, Calendar, MapPin, Upload, Building2,
//   Camera, Search, Phone, User, FileText, Fuel,
//   ChevronRight, ChevronLeft
// } from 'lucide-react';
// import { CountrySelect, StateSelect } from "react-country-state-city";
// import "react-country-state-city/dist/react-country-state-city.css";
// import { getuserdetails } from '../../../../shared/services/Token/token';
// import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';
// import toast from 'react-hot-toast';

// // ─── API helpers ──────────────────────────────────────────────────────────────
// const postalSearch = async (query, signal) => {
//   try {
//     const res = await fetch(
//       `https://api.postalpincode.in/postoffice/${encodeURIComponent(query.trim())}`,
//       { signal }
//     );
//     const data = await res.json();
//     if (data?.[0]?.Status === 'Success') return data[0].PostOffice || [];
//   } catch { /* abort/timeout */ }
//   return [];
// };

// const postalByPin = async (pin) => {
//   try {
//     const res = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pin)}`);
//     const data = await res.json();
//     if (data?.[0]?.Status === 'Success') return data[0].PostOffice || [];
//   } catch { /* ignore */ }
//   return [];
// };

// // ─── District sub-query map ───────────────────────────────────────────────────
// const DISTRICT_SUBQUERIES = {
//   'Chennai':      ['Chennai','Adyar','Ambattur','Anna Nagar','Avadi','Chrompet','Egmore',
//                    'Guindy','Kilpauk','Kodambakkam','Kolathur','Madhavaram','Madipakkam',
//                    'Manali','Medavakkam','Mylapore','Nungambakkam','Pallavaram','Perambur',
//                    'Porur','Poonamallee','Royapettah','Sholinganallur','T Nagar','Tambaram',
//                    'Tondiarpet','Triplicane','Velachery','Villivakkam','Virugambakkam','Washermanpet'],
//   'Tiruvallur':   ['Tiruvallur','Avadi','Ambattur','Poonamallee','Gummidipoondi','Tiruttani',
//                    'Red Hills','Ponneri','Uthukottai','Pallipattu','Sholavaram','Manali',
//                    'Madhavaram','Minjur','Thiruverkadu','Numbal','Ayapakkam','Redhills'],
//   'Kancheepuram': ['Kancheepuram','Sriperumbudur','Tambaram','Pallavaram','Uthiramerur','Madurantakam'],
//   'Chengalpattu': ['Chengalpattu','Madurantakam','Vandavasi','Thirukalukundram'],
//   'Coimbatore':   ['Coimbatore','Peelamedu','Gandhipuram','RS Puram','Singanallur','Saravanampatti'],
//   'Madurai':      ['Madurai','Anna Nagar Madurai','KK Nagar Madurai','Tallakulam','Avaniyapuram'],
//   'Salem':        ['Salem','Fairlands','Suramangalam','Kondalampatti'],
//   'Vellore':      ['Vellore','Katpadi','Gudiyatham','Ranipet'],
//   'Bangalore':    ['Bangalore','Indiranagar','Koramangala','Whitefield','Electronic City',
//                    'Hebbal','Malleswaram','Jayanagar','HSR Layout','Marathahalli','Yelahanka','Rajajinagar'],
//   'Mumbai':       ['Mumbai','Andheri','Bandra','Borivali','Dadar','Goregaon',
//                    'Kandivali','Kurla','Malad','Santacruz','Worli','Chembur'],
//   'Delhi':        ['Delhi','Connaught Place','Karol Bagh','Dwarka','Rohini',
//                    'Pitampura','Janakpuri','Lajpat Nagar','Nehru Place','Saket'],
//   'Hyderabad':    ['Hyderabad','Secunderabad','Ameerpet','Banjara Hills',
//                    'Gachibowli','Kukatpally','Madhapur','Uppal','LB Nagar'],
//   'Pune':         ['Pune','Aundh','Baner','Hadapsar','Hinjewadi','Kothrud',
//                    'Magarpatta','Pimpri','Shivajinagar','Viman Nagar','Wakad'],
// };

// const fetchAllForDistrict = async (districtName, stateName = '') => {
//   const all = new Map();
//   const queries = DISTRICT_SUBQUERIES[districtName] || [districtName];
//   const ctrl = new AbortController();
//   const BATCH = 5;
//   const stateNorm = stateName.toLowerCase().trim();

//   for (let i = 0; i < queries.length; i += BATCH) {
//     const results = await Promise.all(
//       queries.slice(i, i + BATCH).map(q => postalSearch(q, ctrl.signal))
//     );
//     results.flat().forEach(po => {
//       if (!po.Pincode) return;
//       if (stateNorm && po.State) {
//         const ps = po.State.toLowerCase();
//         if (!ps.includes(stateNorm) && !stateNorm.includes(ps)) return;
//       }
//       if (districtName && po.District) {
//         const pd = po.District.toLowerCase();
//         const wd = districtName.toLowerCase();
//         if (!pd.includes(wd) && !wd.includes(pd)) return;
//       }
//       all.set(po.Pincode, po);
//     });
//   }
//   return [...all.values()].sort((a, b) => a.Pincode.localeCompare(b.Pincode));
// };

// const OIL_COMPANIES = [
//   'Indian Oil','Bharat Petroleum','Hindustan Petroleum',
//   'Reliance','Shell','Essar','Nayara Energy','Other',
// ];
// const STATUSES = ['Submitted','In Review','Approved','Needs Clarification'];
// const STEPS = ['Visit Info','Location','Bunk & Dealer','Photo & Notes'];

// // ─── Reusable UI primitives ───────────────────────────────────────────────────
// function Field({ label, required, hint, children }) {
//   return (
//     <div className="space-y-1">
//       <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">
//         {label}{required && <span className="text-red-500 ml-0.5">*</span>}
//       </label>
//       {children}
//       {hint && <p className="text-xs text-gray-400">{hint}</p>}
//     </div>
//   );
// }

// function Input({ icon: Icon, className = '', ...props }) {
//   return (
//     <div className="relative">
//       {Icon && (
//         <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
//       )}
//       <input
//         {...props}
//         className={`w-full ${Icon ? 'pl-10' : 'px-4'} pr-4 py-3 border border-gray-200 rounded-2xl
//           text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
//           transition-all placeholder:text-gray-400
//           ${props.disabled ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'bg-white hover:border-blue-300'}
//           ${className}`}
//       />
//     </div>
//   );
// }

// // ─── Step progress bar (mobile-friendly) ─────────────────────────────────────
// function StepBar({ current }) {
//   return (
//     <div className="px-4 sm:px-6 pt-2 pb-4 flex-shrink-0">
//       {/* Mobile: compact pill progress */}
//       <div className="flex sm:hidden items-center gap-2 mb-1">
//         <span className="text-xs font-bold text-blue-600">Step {current + 1} of {STEPS.length}</span>
//         <span className="text-xs text-gray-400">— {STEPS[current]}</span>
//       </div>
//       <div className="flex sm:hidden gap-1.5 mb-3">
//         {STEPS.map((_, i) => (
//           <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
//             i < current ? 'bg-emerald-400' : i === current ? 'bg-blue-500' : 'bg-gray-200'
//           }`} />
//         ))}
//       </div>

//       {/* Desktop: full step indicator */}
//       <div className="hidden sm:flex items-center">
//         {STEPS.map((label, i) => (
//           <React.Fragment key={i}>
//             <div className="flex flex-col items-center flex-shrink-0">
//               <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
//                 i < current ? 'bg-emerald-500 text-white' :
//                 i === current ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' :
//                 'bg-gray-100 text-gray-400'
//               }`}>
//                 {i < current ? <Check className="w-4 h-4" /> : i + 1}
//               </div>
//               <span className={`text-xs mt-1 font-semibold whitespace-nowrap ${
//                 i === current ? 'text-blue-600' : i < current ? 'text-emerald-500' : 'text-gray-400'
//               }`}>{label}</span>
//             </div>
//             {i < STEPS.length - 1 && (
//               <div className={`h-0.5 flex-1 mx-2 mb-4 transition-all ${i < current ? 'bg-emerald-400' : 'bg-gray-200'}`} />
//             )}
//           </React.Fragment>
//         ))}
//       </div>
//     </div>
//   );
// }

// // ─── District search ──────────────────────────────────────────────────────────
// function DistrictSearch({ value, onSelect }) {
//   const [q, setQ] = useState(value || '');
//   const [sugg, setSugg] = useState([]);
//   const [busy, setBusy] = useState(false);
//   const [open, setOpen] = useState(false);
//   const box = useRef(null);
//   const timer = useRef(null);
//   const ctrl = useRef(null);

//   useEffect(() => { setQ(value || ''); }, [value]);
//   useEffect(() => {
//     const fn = e => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
//     document.addEventListener('mousedown', fn);
//     return () => document.removeEventListener('mousedown', fn);
//   }, []);

//   const run = (text) => {
//     if (text.length < 2) { setSugg([]); setOpen(false); return; }
//     clearTimeout(timer.current);
//     timer.current = setTimeout(async () => {
//       ctrl.current?.abort();
//       ctrl.current = new AbortController();
//       setBusy(true);
//       const pos = await postalSearch(text, ctrl.current.signal);
//       const map = new Map();
//       pos.forEach(po => { if (po.District && !map.has(po.District)) map.set(po.District, po.State); });
//       setSugg([...map.entries()].map(([d, s]) => ({ district: d, state: s })));
//       setOpen(map.size > 0);
//       setBusy(false);
//     }, 350);
//   };

//   return (
//     <div ref={box} className="relative">
//       <div className="relative">
//         <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
//         {busy && (
//           <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
//         )}
//         <input
//           type="text" value={q}
//           onChange={e => { setQ(e.target.value); run(e.target.value); }}
//           onFocus={() => sugg.length > 0 && setOpen(true)}
//           placeholder="e.g. Chennai, Tiruvallur, Coimbatore…"
//           className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-2xl text-sm
//             focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
//             hover:border-blue-300 transition-all bg-white"
//         />
//       </div>
//       {open && sugg.length > 0 && (
//         <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden max-h-56 overflow-y-auto">
//           {sugg.map(({ district, state }) => (
//             <button key={district} type="button"
//               onClick={() => { setQ(district); onSelect(district); setOpen(false); setSugg([]); }}
//               className="w-full text-left px-4 py-3 hover:bg-blue-50 active:bg-blue-100 transition-colors flex items-center justify-between border-b border-gray-50 last:border-0"
//             >
//               <div className="flex items-center gap-2">
//                 <MapPin className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
//                 <span className="text-sm font-semibold text-gray-800">{district}</span>
//               </div>
//               <span className="text-xs text-gray-400 ml-2 flex-shrink-0">{state}</span>
//             </button>
//           ))}
//         </div>
//       )}
//     </div>
//   );
// }

// // ─── Pincode area picker ──────────────────────────────────────────────────────
// function AreaPicker({ postOffices, value, onChange }) {
//   const [srch, setSrch] = useState('');
//   const [collapsed, setCollapsed] = useState(false);

//   // Auto-collapse when value is selected; auto-expand when cleared
//   useEffect(() => { setCollapsed(!!value); }, [value]);

//   const handleSelect = (pin, area) => {
//     onChange(pin, area);
//     setCollapsed(true);
//     setSrch('');
//   };

//   // Show selected summary chip when collapsed
//   if (collapsed && value) {
//     const selectedAreas = postOffices
//       .filter(po => po.Pincode === value)
//       .map(po => po.Name)
//       .slice(0, 2);

//     return (
//       <div className="flex items-center justify-between bg-emerald-50 border-2 border-emerald-400 rounded-2xl px-4 py-3 gap-3">
//         <div className="flex items-center gap-3 min-w-0">
//           <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0 shadow-md shadow-emerald-200">
//             <Check className="w-5 h-5 text-white" />
//           </div>
//           <div className="min-w-0">
//             <p className="font-mono font-extrabold text-xl text-emerald-700 leading-tight">{value}</p>
//             {selectedAreas.length > 0 && (
//               <p className="text-xs text-emerald-600 truncate mt-0.5">{selectedAreas.join(' · ')}</p>
//             )}
//           </div>
//         </div>
//         <button
//           type="button"
//           onClick={() => { setCollapsed(false); setSrch(''); onChange('', ''); }}
//           className="flex-shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800
//             bg-white border border-blue-200 px-3 py-2 rounded-xl active:scale-95 transition-all whitespace-nowrap"
//         >
//           Change
//         </button>
//       </div>
//     );
//   }

//   const grouped = postOffices
//     .filter(po =>
//       po.Name?.toLowerCase().includes(srch.toLowerCase()) ||
//       po.Pincode?.includes(srch)
//     )
//     .reduce((acc, po) => {
//       if (!acc[po.Pincode]) acc[po.Pincode] = [];
//       acc[po.Pincode].push(po.Name);
//       return acc;
//     }, {});

//   const entries = Object.entries(grouped);

//   return (
//     <div className="rounded-2xl border border-gray-200 overflow-hidden">
//       {/* Search bar */}
//       <div className="p-2.5 bg-gray-50 border-b border-gray-200 flex items-center gap-2">
//         <div className="relative flex-1">
//           <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
//           <input
//             autoFocus
//             type="text" value={srch}
//             onChange={e => setSrch(e.target.value)}
//             placeholder="Search area or pincode…"
//             className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl
//               focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white"
//           />
//         </div>
//         <span className="text-xs font-semibold text-gray-400 whitespace-nowrap pr-1">
//           {entries.length} found
//         </span>
//       </div>

//       {/* List */}
//       <div className="overflow-y-auto" style={{ maxHeight: '240px' }}>
//         {entries.length === 0 ? (
//           <div className="flex flex-col items-center justify-center py-8 text-gray-400">
//             <Search className="w-8 h-8 mb-2 opacity-40" />
//             <p className="text-sm">No results found</p>
//           </div>
//         ) : (
//           <div className="p-2 space-y-1">
//             {entries.map(([pin, areas]) => (
//               <button
//                 key={pin} type="button"
//                 onClick={() => handleSelect(pin, areas[0])}
//                 className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center justify-between active:scale-[0.98] ${
//                   value === pin
//                     ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
//                     : 'bg-white hover:bg-blue-50 border border-gray-100 active:bg-blue-100'
//                 }`}
//               >
//                 <div className="flex-1 min-w-0">
//                   <span className={`font-mono font-bold text-base mr-3 ${value === pin ? 'text-white' : 'text-gray-800'}`}>
//                     {pin}
//                   </span>
//                   <span className={`text-xs ${value === pin ? 'text-blue-100' : 'text-gray-500'}`}>
//                     {areas.slice(0, 2).join(' · ')}{areas.length > 2 ? ` +${areas.length - 2}` : ''}
//                   </span>
//                 </div>
//                 {value === pin
//                   ? <Check className="w-5 h-5 text-white flex-shrink-0 ml-2" />
//                   : <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 ml-2" />
//                 }
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// // ─── Manual pin input ─────────────────────────────────────────────────────────
// function ManualPin({ value, onChange }) {
//   const [pin, setPin] = useState(value || '');
//   const [areas, setAreas] = useState([]);
//   const [busy, setBusy] = useState(false);

//   useEffect(() => { setPin(value || ''); }, [value]);

//   const lookup = async (p) => {
//     if (p.length !== 6) { setAreas([]); return; }
//     setBusy(true);
//     const pos = await postalByPin(p);
//     const names = pos.map(po => po.Name).filter(Boolean);
//     setAreas(names);
//     if (pos.length > 0) onChange(p, pos[0].Name);
//     setBusy(false);
//   };

//   return (
//     <div className="space-y-2">
//       <div className="relative">
//         <input
//           type="text" inputMode="numeric" value={pin} maxLength={6}
//           onChange={e => { setPin(e.target.value); lookup(e.target.value); }}
//           placeholder="Enter 6-digit pincode"
//           className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm font-mono
//             focus:outline-none focus:ring-2 focus:ring-blue-500 hover:border-blue-300 transition-all"
//         />
//         {busy && (
//           <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
//         )}
//       </div>
//       {areas.length > 0 && (
//         <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
//           <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
//           <p className="text-xs text-emerald-700 font-semibold">
//             {areas.slice(0, 3).join(', ')}{areas.length > 3 ? `…` : ''}
//           </p>
//         </div>
//       )}
//     </div>
//   );
// }

// // ─── Chip button row ──────────────────────────────────────────────────────────
// function ChipGroup({ options, value, onChange, color = 'blue' }) {
//   const colors = {
//     blue:   { on: 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-100', off: 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 active:bg-blue-50' },
//     orange: { on: 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-100', off: 'bg-white text-gray-600 border-gray-200 hover:border-orange-300 active:bg-orange-50' },
//   };
//   return (
//     <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
//       {options.map(opt => (
//         <button
//           key={opt} type="button"
//           onClick={() => onChange(opt)}
//           className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all text-center active:scale-95 ${
//             value === opt ? colors[color].on : colors[color].off
//           }`}
//         >
//           {opt}
//         </button>
//       ))}
//     </div>
//   );
// }

// // ═══════════════════════════════════════════════════════════════════════════════
// export default function PetrolBunkFieldVisitForm({
//   visible, setVisible, loading,
//   formdata, setFormdata, handlechange,
//   handlesave, handleupdate
// }) {
//   const [step, setStep] = useState(0);
//   const [imgPreview, setImgPreview] = useState(null);
//   const [imgFile, setImgFile] = useState(null);

//   const [countryid, setCountryid] = useState(101);
//   const [stateid, setStateid] = useState(0);
//   const [district, setDistrict] = useState('');
//   const [postOffices, setPostOffices] = useState([]);
//   const [poLoading, setPoLoading] = useState(false);
//   const [manualPin, setManualPin] = useState(false);

//   const user = getuserdetails();
//   const me = user?.Name || '';
//   const today = () => new Date().toISOString().split('T')[0];
//   const fmtDate = d => { try { return new Date(d).toISOString().split('T')[0]; } catch { return today(); } };

//   useEffect(() => {
//     if (!visible) return;
//     if (!formdata?._id) {
//       setFormdata({
//         Country_ID: '101', Country_Name: 'India',
//         Employee_Name: me, Visit_Date: today(), Status: 'Submitted',
//         State_ID: '', State_Name: '', District_Name: '', City_Name: '',
//         Region: '', Pincode: '', Complete_Address: '',
//         Bunk_Name: '', Oil_Company: '', Dealer_Name: '', Dealer_Contact: '', Visit_Notes: ''
//       });
//       setImgFile(null); setImgPreview(null);
//       setStep(0); setDistrict(''); setPostOffices([]); setManualPin(false);
//     }
//     if (formdata?._id && formdata?.Visit_Image)
//       setImgPreview(typeof formdata.Visit_Image === 'string' ? `${apiendpoint()}/${formdata.Visit_Image}` : null);
//     if (formdata?.Country_ID) setCountryid(Number(formdata.Country_ID));
//     if (formdata?.State_ID) setStateid(Number(formdata.State_ID));
//     if (formdata?.District_Name) setDistrict(formdata.District_Name);
//   }, [visible]);

//   const onCountry = c => {
//     setCountryid(c.id); setStateid(0); setDistrict(''); setPostOffices([]);
//     setFormdata(p => ({ ...p, Country_ID: String(c.id), Country_Name: c.name, State_ID: '', State_Name: '', District_Name: '', City_Name: '', Region: '', Pincode: '' }));
//   };
//   const onState = s => {
//     setStateid(s.id); setDistrict(''); setPostOffices([]);
//     setFormdata(p => ({ ...p, State_ID: String(s.id), State_Name: s.name, District_Name: '', City_Name: '', Region: '', Pincode: '' }));
//   };
//   const onDistrict = async (name) => {
//     setDistrict(name);
//     setFormdata(p => ({ ...p, District_Name: name, City_Name: name, Pincode: '', Region: '' }));
//     setPostOffices([]); setPoLoading(true);
//     const pos = await fetchAllForDistrict(name, formdata?.State_Name || '');
//     setPostOffices(pos);
//     if (pos[0]) setFormdata(p => ({ ...p, Region: pos[0].Division || pos[0].Region || name }));
//     setPoLoading(false);
//   };
//   const onArea = (pin, area) => setFormdata(p => ({ ...p, Pincode: pin, City_Name: area || district }));
//   const onManualPin = (pin, area) => setFormdata(p => ({ ...p, Pincode: pin, City_Name: area || district }));

//   const onImg = e => {
//     const f = e.target.files?.[0]; if (!f) return;
//     setImgFile(f);
//     const r = new FileReader(); r.onload = ev => setImgPreview(ev.target.result); r.readAsDataURL(f);
//   };

//   const close = () => {
//     setVisible(false); setImgPreview(null); setImgFile(null);
//     setCountryid(101); setStateid(0); setDistrict(''); setPostOffices([]); setStep(0); setManualPin(false);
//   };

//   const validate = s => {
//     const f = formdata;
//     if (s === 0 && !f?.Visit_Date) { toast.error('Visit date is required'); return false; }
//     if (s === 1) {
//       if (!f?.State_Name) { toast.error('Please select a State'); return false; }
//       if (!f?.District_Name) { toast.error('Please enter a District'); return false; }
//       if (!f?.Pincode) { toast.error('Please select a Pincode'); return false; }
//       if (!f?.Complete_Address?.trim()) { toast.error('Complete address is required'); return false; }
//     }
//     if (s === 2) {
//       if (!f?.Bunk_Name?.trim()) { toast.error('Petrol bunk name required'); return false; }
//       if (!f?.Oil_Company) { toast.error('Select an oil company'); return false; }
//       if (!f?.Dealer_Name?.trim()) { toast.error('Dealer name required'); return false; }
//       if (!f?.Dealer_Contact?.trim()) { toast.error('Dealer contact number is required'); return false; }
//       if (!/^[0-9]{10}$/.test(f.Dealer_Contact.trim())) { toast.error('Enter a valid 10-digit mobile number'); return false; }
//     }
//     if (s === 3) {
//       if (!f?.Visit_Notes?.trim()) { toast.error('Visit notes required'); return false; }
//       if (!formdata?._id && !imgFile) { toast.error('Upload a visit photo'); return false; }
//     }
//     return true;
//   };

//   const next = () => { if (validate(step)) setStep(s => s + 1); };
//   const prev = () => setStep(s => s - 1);
//   const submit = e => {
//     e.preventDefault(); if (!validate(3)) return;
//     const d = { ...formdata }; if (imgFile) d.Visit_Image = imgFile;
//     if (d._id) handleupdate(e, d); else handlesave(e, d);
//   };

//   if (!visible) return null;
//   const isEdit = !!formdata?._id;

//   // ── Steps ──────────────────────────────────────────────────────────────────
//   const renderStep = () => {
//     switch (step) {

//       // Step 0 ─ Visit Info
//       case 0: return (
//         <div className="space-y-4">
//           <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-4 sm:p-5 space-y-4">
//             <p className="text-sm font-bold text-blue-700 flex items-center gap-2">
//               <Calendar className="w-4 h-4" /> Visit Information
//             </p>
//             {/* Mobile: stacked, Desktop: side-by-side */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <Field label="Visit Date" required>
//                 <Input icon={Calendar} type="date" name="Visit_Date"
//                   value={fmtDate(formdata?.Visit_Date)} onChange={handlechange} />
//               </Field>
//               <Field label="Employee Name" required hint="Auto-filled from your profile">
//                 <Input icon={User} type="text" name="Employee_Name"
//                   value={formdata?.Employee_Name || me} disabled />
//               </Field>
//             </div>
//           </div>

//           <div className="rounded-2xl bg-white border border-gray-100 p-4 sm:p-5">
//             <Field label="Status" required>
//               <ChipGroup options={STATUSES} value={formdata?.Status}
//                 onChange={v => setFormdata(p => ({ ...p, Status: v }))} color="blue" />
//             </Field>
//           </div>
//         </div>
//       );

//       // Step 1 ─ Location
//       case 1: return (
//         <div className="space-y-4">
//           {/* Tip banner */}
//           <div className="flex gap-2 bg-amber-50 border border-amber-200 rounded-2xl p-3">
//             <MapPin className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
//             <p className="text-xs text-amber-700 font-medium leading-relaxed">
//               Select <strong>State → District → Pincode</strong>.
//               Type your district name and all pincodes load automatically.
//             </p>
//           </div>

//           {/* Country + State */}
//           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//             <Field label="Country" required>
//               <CountrySelect onChange={onCountry} placeHolder="Select Country" defaultValue={countryid} />
//             </Field>
//             <Field label="State" required>
//               <StateSelect countryid={countryid} onChange={onState} placeHolder="Select State" defaultValue={stateid} />
//             </Field>
//           </div>

//           {/* District search */}
//           <Field label="District / City" required
//             hint={district
//               ? poLoading ? 'Loading pincodes…' : `${postOffices.length} post offices loaded`
//               : 'Type to search district'}>
//             <DistrictSearch value={district} onSelect={onDistrict} />
//           </Field>

//           {/* Pincode section */}
//           {(district || poLoading) && (
//             <div className="space-y-2">
//               <div className="flex items-center justify-between">
//                 <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">
//                   Pincode <span className="text-red-500">*</span>
//                 </label>
//                 <button type="button" onClick={() => setManualPin(v => !v)}
//                   className="text-xs font-bold text-blue-600 hover:text-blue-800 active:opacity-70 transition-all">
//                   {manualPin ? '← Back to list' : "Can't find? Enter manually"}
//                 </button>
//               </div>

//               {poLoading ? (
//                 <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-2xl p-4">
//                   <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
//                   <div>
//                     <p className="text-sm font-bold text-blue-700">Loading pincodes for {district}…</p>
//                     <p className="text-xs text-blue-400">Querying all sub-areas</p>
//                   </div>
//                 </div>
//               ) : manualPin ? (
//                 <ManualPin value={formdata?.Pincode} onChange={onManualPin} />
//               ) : (
//                 <AreaPicker postOffices={postOffices} value={formdata?.Pincode || ''} onChange={onArea} />
//               )}
//             </div>
//           )}

//           {/* Selected location badges */}
//           {(formdata?.State_Name || formdata?.District_Name || formdata?.Pincode) && (
//             <div className="flex flex-wrap gap-2">
//               {formdata.State_Name && (
//                 <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
//                   <MapPin className="w-3 h-3" />{formdata.State_Name}
//                 </span>
//               )}
//               {formdata.District_Name && (
//                 <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-violet-100 text-violet-700 text-xs font-bold rounded-full">
//                   🏙 {formdata.District_Name}
//                 </span>
//               )}
//               {formdata.Pincode && (
//                 <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-100 text-emerald-700 text-xs font-mono font-bold rounded-full">
//                   📮 {formdata.Pincode}
//                 </span>
//               )}
//             </div>
//           )}

//           {/* Address */}
//           <Field label="Complete Address" required>
//             <textarea
//               name="Complete_Address" rows={3}
//               value={formdata?.Complete_Address || ''} onChange={handlechange}
//               placeholder="Door no., street, landmark, area…"
//               className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm
//                 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
//                 hover:border-blue-300 transition-all resize-none placeholder:text-gray-400"
//             />
//           </Field>
//         </div>
//       );

//       // Step 2 ─ Bunk & Dealer
//       case 2: return (
//         <div className="space-y-4">
//           {/* Bunk */}
//           <div className="rounded-2xl bg-orange-50 border border-orange-100 p-4 sm:p-5 space-y-4">
//             <p className="text-sm font-bold text-orange-700 flex items-center gap-2">
//               <Fuel className="w-4 h-4" /> Petrol Bunk Details
//             </p>
//             <Field label="Petrol Bunk Name" required>
//               <Input icon={Building2} type="text" name="Bunk_Name"
//                 value={formdata?.Bunk_Name || ''} onChange={handlechange}
//                 placeholder="e.g. Indian Oil — Anna Salai" />
//             </Field>
//             <Field label="Oil Company" required>
//               <ChipGroup options={OIL_COMPANIES} value={formdata?.Oil_Company}
//                 onChange={v => setFormdata(p => ({ ...p, Oil_Company: v }))} color="orange" />
//             </Field>
//           </div>

//           {/* Dealer */}
//           <div className="rounded-2xl bg-cyan-50 border border-cyan-100 p-4 sm:p-5 space-y-4">
//             <p className="text-sm font-bold text-cyan-700 flex items-center gap-2">
//               <User className="w-4 h-4" /> Dealer Information
//             </p>
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <Field label="Dealer Name" required>
//                 <Input icon={User} type="text" name="Dealer_Name"
//                   value={formdata?.Dealer_Name || ''} onChange={handlechange}
//                   placeholder="Dealer's full name" />
//               </Field>
//               <Field label="Contact Number" required>
//                 <div className="space-y-1.5">
//                   <div className="relative">
//                     <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
//                     <input
//                       type="tel"
//                       inputMode="numeric"
//                       name="Dealer_Contact"
//                       value={formdata?.Dealer_Contact || ''}
//                       onChange={e => {
//                         // Allow only digits
//                         const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
//                         handlechange({ target: { name: 'Dealer_Contact', value: digits } });
//                       }}
//                       placeholder="10-digit mobile number"
//                       maxLength={10}
//                       className={`w-full pl-10 pr-14 py-3 border rounded-2xl text-sm
//                         focus:outline-none focus:ring-2 focus:border-transparent transition-all
//                         ${(formdata?.Dealer_Contact?.length > 0 && formdata?.Dealer_Contact?.length < 10)
//                           ? 'border-red-400 focus:ring-red-400 bg-red-50'
//                           : formdata?.Dealer_Contact?.length === 10
//                           ? 'border-emerald-400 focus:ring-emerald-400 bg-emerald-50'
//                           : 'border-gray-200 focus:ring-blue-500 hover:border-blue-300 bg-white'
//                         }`}
//                     />
//                     {/* Digit counter badge */}
//                     <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold tabular-nums ${
//                       formdata?.Dealer_Contact?.length === 10 ? 'text-emerald-600' :
//                       formdata?.Dealer_Contact?.length > 0 ? 'text-red-500' : 'text-gray-400'
//                     }`}>
//                       {formdata?.Dealer_Contact?.length || 0}/10
//                     </span>
//                   </div>
//                   {/* Inline feedback */}
//                   {formdata?.Dealer_Contact?.length > 0 && formdata?.Dealer_Contact?.length < 10 && (
//                     <p className="flex items-center gap-1 text-xs text-red-500 font-semibold">
//                       <span>⚠</span> {10 - (formdata?.Dealer_Contact?.length || 0)} more digit{10 - formdata.Dealer_Contact.length !== 1 ? 's' : ''} needed
//                     </p>
//                   )}
//                   {formdata?.Dealer_Contact?.length === 10 && (
//                     <p className="flex items-center gap-1 text-xs text-emerald-600 font-semibold">
//                       <span>✅</span> Valid mobile number
//                     </p>
//                   )}
//                 </div>
//               </Field>
//             </div>
//           </div>
//         </div>
//       );

//       // Step 3 ─ Photo & Notes
//       case 3: return (
//         <div className="space-y-4">
//           <Field label="Visit Notes" required>
//             <div className="relative">
//               <FileText className="absolute left-3 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
//               <textarea
//                 name="Visit_Notes" rows={4}
//                 value={formdata?.Visit_Notes || ''} onChange={handlechange}
//                 placeholder="Describe observations, discussions, key outcomes…"
//                 className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-2xl text-sm
//                   focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none
//                   hover:border-blue-300 transition-all placeholder:text-gray-400"
//               />
//             </div>
//           </Field>

//           <div>
//             <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">
//               Visit Photo <span className="text-red-500">*</span>
//             </label>

//             {imgPreview ? (
//               <div className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-gray-50">
//                 <img src={imgPreview} alt="Visit" className="w-full object-contain" style={{ maxHeight: 220 }} />
//                 {/* Mobile: visible remove button. Desktop: hover */}
//                 <button
//                   type="button"
//                   onClick={() => { setImgPreview(null); setImgFile(null); }}
//                   className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-2 rounded-xl
//                     flex items-center gap-1 text-xs font-bold shadow-lg active:scale-95 transition-all"
//                 >
//                   <X className="w-3.5 h-3.5" /> Remove
//                 </button>
//               </div>
//             ) : (
//               <label className="cursor-pointer block">
//                 <div className="border-2 border-dashed border-blue-300 rounded-2xl
//                   bg-gradient-to-br from-blue-50 to-sky-50
//                   hover:from-blue-100 hover:to-sky-100 active:from-blue-100 active:to-sky-100
//                   transition-all flex flex-col items-center gap-3 py-10 px-4">
//                   <div className="w-16 h-16 rounded-2xl bg-white shadow-md flex items-center justify-center">
//                     <Camera className="w-8 h-8 text-blue-400" />
//                   </div>
//                   <div className="text-center">
//                     <p className="text-sm font-bold text-blue-700">Tap to upload photo</p>
//                     <p className="text-xs text-gray-400 mt-0.5">PNG or JPG, max 5MB</p>
//                   </div>
//                   <div className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-200 active:scale-95 transition-transform">
//                     <Upload className="w-4 h-4" /> Choose Photo
//                   </div>
//                 </div>
//                 <input type="file" accept="image/*" capture="environment" onChange={onImg} className="hidden" />
//               </label>
//             )}
//           </div>
//         </div>
//       );

//       default: return null;
//     }
//   };

//   return (
//     /* Overlay */
//     <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
//       style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>

//       {/*
//         Mobile  → bottom sheet: slides up from bottom, rounded top corners, full width
//         Desktop → centered modal: max-w-2xl, fully rounded
//       */}
//       <div className={`
//         bg-white flex flex-col w-full
//         rounded-t-3xl sm:rounded-3xl
//         sm:max-w-2xl
//         shadow-2xl
//         max-h-[92vh] sm:max-h-[90vh]
//         transition-all duration-300
//       `}>

//         {/* Mobile drag handle */}
//         <div className="flex sm:hidden justify-center pt-3 pb-1 flex-shrink-0">
//           <div className="w-10 h-1 rounded-full bg-gray-300" />
//         </div>

//         {/* Header */}
//         <div className="flex items-center justify-between px-4 sm:px-6 pt-3 sm:pt-5 pb-3 flex-shrink-0">
//           <div className="flex items-center gap-3">
//             <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500
//               flex items-center justify-center shadow-lg shadow-blue-200 flex-shrink-0">
//               <Fuel className="w-5 h-5 text-white" />
//             </div>
//             <div>
//               <h3 className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight">
//                 {isEdit ? 'Edit Field Visit' : 'New Field Visit'}
//               </h3>
//               <p className="text-xs text-gray-400">Petrol bunk dealer visit report</p>
//             </div>
//           </div>
//           <button onClick={close}
//             className="w-9 h-9 flex items-center justify-center rounded-xl
//               hover:bg-gray-100 active:bg-gray-200 transition-colors">
//             <X className="w-5 h-5 text-gray-500" />
//           </button>
//         </div>

//         {/* Step indicator */}
//         <StepBar current={step} />

//         {/* Scrollable body */}
//         <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-4 overscroll-contain">
//           {renderStep()}
//         </div>

//         {/* Footer nav */}
//         <div className="flex gap-3 px-4 sm:px-6 py-4 border-t border-gray-100 bg-white flex-shrink-0
//           rounded-b-none sm:rounded-b-3xl">
//           {step > 0 && (
//             <button type="button" onClick={prev} disabled={loading}
//               className="flex items-center gap-1.5 px-4 sm:px-5 py-3 border border-gray-200 rounded-2xl
//                 text-sm font-bold text-gray-600 hover:bg-gray-50 active:bg-gray-100 transition-all
//                 disabled:opacity-50">
//               <ChevronLeft className="w-4 h-4" /> Back
//             </button>
//           )}

//           {step < STEPS.length - 1 ? (
//             <button type="button" onClick={next}
//               className="flex-1 flex items-center justify-center gap-1.5 py-3 px-5
//                 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-2xl
//                 text-sm font-extrabold shadow-lg shadow-blue-200
//                 hover:from-blue-700 hover:to-cyan-700 active:scale-[0.98] transition-all">
//               Next <ChevronRight className="w-4 h-4" />
//             </button>
//           ) : (
//             <button type="button" onClick={submit} disabled={loading}
//               className="flex-1 flex items-center justify-center gap-2 py-3 px-5
//                 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl
//                 text-sm font-extrabold shadow-lg shadow-emerald-200
//                 hover:from-emerald-600 hover:to-teal-600 active:scale-[0.98] transition-all
//                 disabled:opacity-50 disabled:cursor-not-allowed">
//               {loading ? (
//                 <>
//                   <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
//                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
//                   </svg>
//                   {isEdit ? 'Updating…' : 'Submitting…'}
//                 </>
//               ) : (
//                 <><Check className="w-4 h-4" />{isEdit ? 'Update Visit' : 'Submit Report'}</>
//               )}
//             </button>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }

// import React, { useState, useEffect, useRef } from 'react';
// import {
//   X, Check, Calendar, MapPin, Upload, Building2,
//   Camera, Search, Phone, User, FileText, Fuel,
//   ChevronRight, ChevronLeft
// } from 'lucide-react';

// import { getuserdetails } from '../../../../shared/services/Token/token';
// import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';
// import toast from 'react-hot-toast';

// // ─── API helpers ──────────────────────────────────────────────────────────────
// const postalSearch = async (query, signal) => {
//   try {
//     const res = await fetch(
//       `https://api.postalpincode.in/postoffice/${encodeURIComponent(query.trim())}`,
//       { signal }
//     );
//     const data = await res.json();
//     if (data?.[0]?.Status === 'Success') return data[0].PostOffice || [];
//   } catch { /* abort/timeout */ }
//   return [];
// };

// const postalByPin = async (pin) => {
//   try {
//     const res = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pin)}`);
//     const data = await res.json();
//     if (data?.[0]?.Status === 'Success') return data[0].PostOffice || [];
//   } catch { /* ignore */ }
//   return [];
// };

// // ─── District → pincode ranges (guarantees 100% coverage) ───────────────────
// // Each entry: [start, end] inclusive. API queried for every pin in range.
// const DISTRICT_PINCODE_RANGES = {
//   // Tamil Nadu
//   'Chennai':       [[600001,600130]],
//   'Tiruvallur':    [[600060,600120],[601101,601302]],
//   'Kancheepuram':  [[600001,600130],[631501,631804]],
//   'Chengalpattu':  [[603001,603320]],
//   'Vellore':       [[632001,632520]],
//   'Ranipet':       [[632401,632519]],
//   'Tirupattur':    [[635601,635815]],
//   'Salem':         [[636001,636455]],
//   'Namakkal':      [[637001,638183]],
//   'Erode':         [[638001,638812]],
//   'Tirupur':       [[638601,641687]],
//   'Coimbatore':    [[641001,642154]],
//   'Nilgiris':      [[643001,643253]],
//   'Dharmapuri':    [[635001,635305]],
//   'Krishnagiri':   [[635001,635126]],
//   'Cuddalore':     [[607001,608904]],
//   'Villupuram':    [[604001,607001]],
//   'Puducherry':    [[605001,605115]],
//   'Thanjavur':     [[612001,614904]],
//   'Tiruvarur':     [[609001,612804]],
//   'Nagapattinam':  [[609001,611108]],
//   'Madurai':       [[625001,625706]],
//   'Theni':         [[625501,625582]],
//   'Dindigul':      [[624001,625587]],
//   'Virudhunagar':  [[626001,626204]],
//   'Ramanathapuram':[[623501,623806]],
//   'Sivaganga':     [[623501,630713]],
//   'Tirunelveli':   [[627001,627954]],
//   'Thoothukudi':   [[628001,628952]],
//   'Tenkasi':       [[627801,627861]],
//   'Kanniyakumari': [[629001,629810]],
//   'Karur':         [[639001,639206]],
//   'Perambalur':    [[621212,621220]],
//   'Ariyalur':      [[621701,621804]],
//   'Tiruchirappalli':[[620001,621215]],
//   'Pudukkottai':   [[622001,622515]],
//   'Sivagangai':    [[630001,630713]],
//   // Karnataka
//   'Bangalore':     [[560001,560110]],
//   'Mysuru':        [[570001,571617]],
//   'Mangaluru':     [[575001,576285]],
//   'Hubballi':      [[580001,582210]],
//   'Belagavi':      [[590001,591346]],
//   // Maharashtra
//   'Mumbai':        [[400001,400107]],
//   'Pune':          [[411001,412220]],
//   'Nagpur':        [[440001,441614]],
//   'Nashik':        [[422001,423701]],
//   'Aurangabad':    [[431001,431210]],
//   // Delhi
//   'Delhi':         [[110001,110110]],
//   'New Delhi':     [[110001,110067]],
//   // Telangana
//   'Hyderabad':     [[500001,500110]],
//   'Secunderabad':  [[500003,500094]],
//   // Andhra Pradesh
//   'Visakhapatnam': [[530001,531173]],
//   'Vijayawada':    [[520001,521457]],
//   // Kerala
//   'Thiruvananthapuram':[[695001,695615]],
//   'Kochi':         [[682001,682315]],
//   'Kozhikode':     [[673001,676528]],
//   // West Bengal
//   'Kolkata':       [[700001,700160]],
//   // Rajasthan
//   'Jaipur':        [[302001,303904]],
//   // Gujarat
//   'Ahmedabad':     [[380001,382481]],
//   'Surat':         [[394101,395023]],
//   // Uttar Pradesh
//   'Lucknow':       [[226001,226401]],
//   'Kanpur':        [[208001,209401]],
//   // Madhya Pradesh
//   'Bhopal':        [[462001,462047]],
//   'Indore':        [[452001,453771]],
// };

// // Generate all pincode numbers in a range
// const expandRange = ([start, end]) => {
//   const pins = [];
//   for (let p = start; p <= end; p++) pins.push(String(p));
//   return pins;
// };

// // Fetch ALL pincodes for a district using pincode-range scanning
// // This guarantees 100% coverage — no sub-area guessing needed
// const fetchAllForDistrict = async (districtName, stateName = '') => {
//   const all = new Map();
//   const stateNorm = stateName.toLowerCase().trim();
//   const distNorm = districtName.toLowerCase().trim();
//   const ctrl = new AbortController();

//   const ranges = DISTRICT_PINCODE_RANGES[districtName];

//   if (ranges) {
//     // ── Range mode: scan every pincode number ────────────────────────────────
//     // Generate all pin numbers, then batch-fetch via /pincode/ endpoint
//     const allPins = ranges.flatMap(expandRange);
//     const BATCH = 8;

//     for (let i = 0; i < allPins.length; i += BATCH) {
//       const batch = allPins.slice(i, i + BATCH);
//       const results = await Promise.all(
//         batch.map(async pin => {
//           try {
//             const res = await fetch(
//               `https://api.postalpincode.in/pincode/${pin}`,
//               { signal: ctrl.signal }
//             );
//             const data = await res.json();
//             if (data?.[0]?.Status === 'Success') return data[0].PostOffice || [];
//           } catch { /* ignore */ }
//           return [];
//         })
//       );
//       results.flat().forEach(po => {
//         if (!po.Pincode) return;
//         // State filter
//         if (stateNorm && po.State) {
//           const ps = po.State.toLowerCase();
//           if (!ps.includes(stateNorm) && !stateNorm.includes(ps)) return;
//         }
//         all.set(po.Pincode, po);
//       });
//     }
//   } else {
//     // ── Fallback: postoffice name search for unknown districts ───────────────
//     try {
//       const pos = await postalSearch(districtName, ctrl.signal);
//       pos.forEach(po => {
//         if (!po.Pincode) return;
//         if (stateNorm && po.State) {
//           const ps = po.State.toLowerCase();
//           if (!ps.includes(stateNorm) && !stateNorm.includes(ps)) return;
//         }
//         if (distNorm && po.District) {
//           const pd = po.District.toLowerCase();
//           if (!pd.includes(distNorm) && !distNorm.includes(pd)) return;
//         }
//         all.set(po.Pincode, po);
//       });
//     } catch { /* ignore */ }
//   }

//   return [...all.values()].sort((a, b) => a.Pincode.localeCompare(b.Pincode));
// };

// // ─── India states ────────────────────────────────────────────────────────────
// const INDIA_STATES = [
//   'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
//   'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
//   'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
//   'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand',
//   'West Bengal','Andaman and Nicobar Islands','Chandigarh',
//   'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
//   'Ladakh','Lakshadweep','Puducherry'
// ];

// // ─── Searchable State Selector ────────────────────────────────────────────────
// function StateSelector({ value, onChange }) {
//   const [open, setOpen] = useState(false);
//   const [srch, setSrch] = useState('');
//   const ref = useRef(null);
//   const inputRef = useRef(null);

//   const filtered = INDIA_STATES.filter(s =>
//     s.toLowerCase().includes(srch.toLowerCase())
//   );

//   useEffect(() => {
//     const fn = e => {
//       if (ref.current && !ref.current.contains(e.target)) {
//         setOpen(false); setSrch('');
//       }
//     };
//     document.addEventListener('mousedown', fn);
//     return () => document.removeEventListener('mousedown', fn);
//   }, []);

//   const handleOpen = () => {
//     setOpen(true);
//     setSrch('');
//     setTimeout(() => inputRef.current?.focus(), 50);
//   };

//   const handleSelect = (state) => {
//     onChange(state);
//     setOpen(false);
//     setSrch('');
//   };

//   return (
//     <div ref={ref} className="relative">
//       {/* Trigger button */}
//       <button
//         type="button"
//         onClick={handleOpen}
//         className={`w-full flex items-center justify-between px-4 py-3 border rounded-2xl text-sm
//           transition-all focus:outline-none focus:ring-2 focus:ring-blue-500
//           ${value ? 'border-blue-300 bg-blue-50 text-gray-800' : 'border-gray-200 bg-white text-gray-400'}
//           hover:border-blue-400`}
//       >
//         <div className="flex items-center gap-2">
//           <MapPin className="w-4 h-4 text-blue-400 flex-shrink-0" />
//           <span className={`font-semibold ${value ? 'text-gray-800' : 'text-gray-400'}`}>
//             {value || 'Select State'}
//           </span>
//         </div>
//         <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-90' : ''}`} />
//       </button>

//       {/* Dropdown */}
//       {open && (
//         <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden">
//           {/* Search input */}
//           <div className="p-2.5 border-b border-gray-100 bg-gray-50">
//             <div className="relative">
//               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
//               <input
//                 ref={inputRef}
//                 type="text"
//                 value={srch}
//                 onChange={e => setSrch(e.target.value)}
//                 placeholder="Search state…"
//                 className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl
//                   focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white"
//               />
//             </div>
//           </div>
//           {/* State list */}
//           <div className="overflow-y-auto" style={{ maxHeight: '220px' }}>
//             {filtered.length === 0 ? (
//               <p className="text-xs text-gray-400 text-center py-6">No state found</p>
//             ) : (
//               <div className="p-1.5 space-y-0.5">
//                 {filtered.map(state => (
//                   <button
//                     key={state}
//                     type="button"
//                     onClick={() => handleSelect(state)}
//                     className={`w-full text-left px-4 py-2.5 rounded-xl text-sm transition-all active:scale-[0.98]
//                       flex items-center justify-between
//                       ${value === state
//                         ? 'bg-blue-600 text-white font-bold shadow-md'
//                         : 'hover:bg-blue-50 text-gray-700 font-medium'
//                       }`}
//                   >
//                     <span>{state}</span>
//                     {value === state && <Check className="w-4 h-4 text-white flex-shrink-0" />}
//                   </button>
//                 ))}
//               </div>
//             )}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// const OIL_COMPANIES = [
//   'Indian Oil','Bharat Petroleum','Hindustan Petroleum',
//   'Reliance','Shell','Essar','Nayara Energy','Other',
// ];
// const STATUSES = ['Submitted','In Review','Approved','Needs Clarification'];
// const STEPS = ['Visit Info','Location','Bunk & Dealer','Photo & Notes'];

// // ─── Reusable UI primitives ───────────────────────────────────────────────────
// function Field({ label, required, hint, children }) {
//   return (
//     <div className="space-y-1">
//       <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">
//         {label}{required && <span className="text-red-500 ml-0.5">*</span>}
//       </label>
//       {children}
//       {hint && <p className="text-xs text-gray-400">{hint}</p>}
//     </div>
//   );
// }

// function Input({ icon: Icon, className = '', ...props }) {
//   return (
//     <div className="relative">
//       {Icon && (
//         <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
//       )}
//       <input
//         {...props}
//         className={`w-full ${Icon ? 'pl-10' : 'px-4'} pr-4 py-3 border border-gray-200 rounded-2xl
//           text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
//           transition-all placeholder:text-gray-400
//           ${props.disabled ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'bg-white hover:border-blue-300'}
//           ${className}`}
//       />
//     </div>
//   );
// }

// // ─── Step progress bar (mobile-friendly) ─────────────────────────────────────
// function StepBar({ current }) {
//   return (
//     <div className="px-4 sm:px-6 pt-2 pb-4 flex-shrink-0">
//       {/* Mobile: compact pill progress */}
//       <div className="flex sm:hidden items-center gap-2 mb-1">
//         <span className="text-xs font-bold text-blue-600">Step {current + 1} of {STEPS.length}</span>
//         <span className="text-xs text-gray-400">— {STEPS[current]}</span>
//       </div>
//       <div className="flex sm:hidden gap-1.5 mb-3">
//         {STEPS.map((_, i) => (
//           <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
//             i < current ? 'bg-emerald-400' : i === current ? 'bg-blue-500' : 'bg-gray-200'
//           }`} />
//         ))}
//       </div>

//       {/* Desktop: full step indicator */}
//       <div className="hidden sm:flex items-center">
//         {STEPS.map((label, i) => (
//           <React.Fragment key={i}>
//             <div className="flex flex-col items-center flex-shrink-0">
//               <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
//                 i < current ? 'bg-emerald-500 text-white' :
//                 i === current ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' :
//                 'bg-gray-100 text-gray-400'
//               }`}>
//                 {i < current ? <Check className="w-4 h-4" /> : i + 1}
//               </div>
//               <span className={`text-xs mt-1 font-semibold whitespace-nowrap ${
//                 i === current ? 'text-blue-600' : i < current ? 'text-emerald-500' : 'text-gray-400'
//               }`}>{label}</span>
//             </div>
//             {i < STEPS.length - 1 && (
//               <div className={`h-0.5 flex-1 mx-2 mb-4 transition-all ${i < current ? 'bg-emerald-400' : 'bg-gray-200'}`} />
//             )}
//           </React.Fragment>
//         ))}
//       </div>
//     </div>
//   );
// }

// // ─── District search ──────────────────────────────────────────────────────────
// function DistrictSearch({ value, onSelect, stateName = '' }) {
//   const [q, setQ] = useState(value || '');
//   const [sugg, setSugg] = useState([]);
//   const [busy, setBusy] = useState(false);
//   const [open, setOpen] = useState(false);
//   const box = useRef(null);
//   const timer = useRef(null);
//   const ctrl = useRef(null);

//   // Reset when state changes
//   useEffect(() => { setQ(''); setSugg([]); setOpen(false); }, [stateName]);
//   useEffect(() => { setQ(value || ''); }, [value]);
//   useEffect(() => {
//     const fn = e => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
//     document.addEventListener('mousedown', fn);
//     return () => document.removeEventListener('mousedown', fn);
//   }, []);

//   const run = (text) => {
//     if (text.length < 2) { setSugg([]); setOpen(false); return; }
//     clearTimeout(timer.current);
//     timer.current = setTimeout(async () => {
//       ctrl.current?.abort();
//       ctrl.current = new AbortController();
//       setBusy(true);
//       const pos = await postalSearch(text, ctrl.current.signal);
//       const map = new Map();
//       const stateNorm = stateName.toLowerCase().trim();
//       pos.forEach(po => {
//         if (!po.District) return;
//         // Filter to only show districts from the selected state
//         if (stateNorm && po.State) {
//           const ps = po.State.toLowerCase();
//           if (!ps.includes(stateNorm) && !stateNorm.includes(ps)) return;
//         }
//         if (!map.has(po.District)) map.set(po.District, po.State);
//       });
//       setSugg([...map.entries()].map(([d, s]) => ({ district: d, state: s })));
//       setOpen(map.size > 0);
//       setBusy(false);
//     }, 350);
//   };

//   return (
//     <div ref={box} className="relative">
//       {!stateName && (
//         <div className="flex items-center gap-2 px-4 py-3 border border-amber-200 bg-amber-50 rounded-2xl text-xs text-amber-700 font-semibold mb-1">
//           ⚠ Please select a State first
//         </div>
//       )}
//       <div className="relative">
//         <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
//         {busy && (
//           <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
//         )}
//         <input
//           type="text" value={q}
//           disabled={!stateName}
//           onChange={e => { setQ(e.target.value); run(e.target.value); }}
//           onFocus={() => sugg.length > 0 && setOpen(true)}
//           placeholder={stateName ? `Search district in ${stateName}…` : 'Select state first…'}
//           className={`w-full pl-10 pr-10 py-3 border rounded-2xl text-sm
//             focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
//             transition-all
//             ${!stateName ? 'bg-gray-50 text-gray-400 cursor-not-allowed border-gray-200' : 'bg-white hover:border-blue-300 border-gray-200'}`}
//         />
//       </div>
//       {open && sugg.length > 0 && (
//         <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden max-h-56 overflow-y-auto">
//           {sugg.map(({ district, state }) => (
//             <button key={district} type="button"
//               onClick={() => { setQ(district); onSelect(district); setOpen(false); setSugg([]); }}
//               className="w-full text-left px-4 py-3 hover:bg-blue-50 active:bg-blue-100 transition-colors flex items-center justify-between border-b border-gray-50 last:border-0"
//             >
//               <div className="flex items-center gap-2">
//                 <MapPin className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
//                 <span className="text-sm font-semibold text-gray-800">{district}</span>
//               </div>
//               <span className="text-xs font-medium text-blue-500 ml-2 flex-shrink-0 bg-blue-50 px-2 py-0.5 rounded-full">{state}</span>
//             </button>
//           ))}
//         </div>
//       )}
//       {open && sugg.length === 0 && !busy && q.length >= 2 && (
//         <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-2xl shadow-xl p-4 text-center">
//           <p className="text-xs text-gray-400">No districts found in {stateName}. Try a different name.</p>
//         </div>
//       )}
//     </div>
//   );
// }

// // ─── Pincode area picker ──────────────────────────────────────────────────────
// function AreaPicker({ postOffices, value, onChange }) {
//   const [srch, setSrch] = useState('');
//   const [collapsed, setCollapsed] = useState(false);

//   // Auto-collapse when value is selected; auto-expand when cleared
//   useEffect(() => { setCollapsed(!!value); }, [value]);

//   const handleSelect = (pin, area) => {
//     onChange(pin, area);
//     setCollapsed(true);
//     setSrch('');
//   };

//   // Show selected summary chip when collapsed
//   if (collapsed && value) {
//     const selectedAreas = postOffices
//       .filter(po => po.Pincode === value)
//       .map(po => po.Name)
//       .slice(0, 2);

//     return (
//       <div className="flex items-center justify-between bg-emerald-50 border-2 border-emerald-400 rounded-2xl px-4 py-3 gap-3">
//         <div className="flex items-center gap-3 min-w-0">
//           <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0 shadow-md shadow-emerald-200">
//             <Check className="w-5 h-5 text-white" />
//           </div>
//           <div className="min-w-0">
//             <p className="font-mono font-extrabold text-xl text-emerald-700 leading-tight">{value}</p>
//             {selectedAreas.length > 0 && (
//               <p className="text-xs text-emerald-600 truncate mt-0.5">{selectedAreas.join(' · ')}</p>
//             )}
//           </div>
//         </div>
//         <button
//           type="button"
//           onClick={() => { setCollapsed(false); setSrch(''); onChange('', ''); }}
//           className="flex-shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800
//             bg-white border border-blue-200 px-3 py-2 rounded-xl active:scale-95 transition-all whitespace-nowrap"
//         >
//           Change
//         </button>
//       </div>
//     );
//   }

//   const grouped = postOffices
//     .filter(po =>
//       po.Name?.toLowerCase().includes(srch.toLowerCase()) ||
//       po.Pincode?.includes(srch)
//     )
//     .reduce((acc, po) => {
//       if (!acc[po.Pincode]) acc[po.Pincode] = [];
//       acc[po.Pincode].push(po.Name);
//       return acc;
//     }, {});

//   const entries = Object.entries(grouped);

//   return (
//     <div className="rounded-2xl border border-gray-200 overflow-hidden">
//       {/* Search bar */}
//       <div className="p-2.5 bg-gray-50 border-b border-gray-200 flex items-center gap-2">
//         <div className="relative flex-1">
//           <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
//           <input
//             autoFocus
//             type="text" value={srch}
//             onChange={e => setSrch(e.target.value)}
//             placeholder="Search area or pincode…"
//             className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl
//               focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white"
//           />
//         </div>
//         <span className="text-xs font-semibold text-gray-400 whitespace-nowrap pr-1">
//           {entries.length} found
//         </span>
//       </div>

//       {/* List */}
//       <div className="overflow-y-auto" style={{ maxHeight: '240px' }}>
//         {entries.length === 0 ? (
//           <div className="flex flex-col items-center justify-center py-8 text-gray-400">
//             <Search className="w-8 h-8 mb-2 opacity-40" />
//             <p className="text-sm">No results found</p>
//           </div>
//         ) : (
//           <div className="p-2 space-y-1">
//             {entries.map(([pin, areas]) => (
//               <button
//                 key={pin} type="button"
//                 onClick={() => handleSelect(pin, areas[0])}
//                 className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center justify-between active:scale-[0.98] ${
//                   value === pin
//                     ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
//                     : 'bg-white hover:bg-blue-50 border border-gray-100 active:bg-blue-100'
//                 }`}
//               >
//                 <div className="flex-1 min-w-0">
//                   <span className={`font-mono font-bold text-base mr-3 ${value === pin ? 'text-white' : 'text-gray-800'}`}>
//                     {pin}
//                   </span>
//                   <span className={`text-xs ${value === pin ? 'text-blue-100' : 'text-gray-500'}`}>
//                     {areas.slice(0, 2).join(' · ')}{areas.length > 2 ? ` +${areas.length - 2}` : ''}
//                   </span>
//                 </div>
//                 {value === pin
//                   ? <Check className="w-5 h-5 text-white flex-shrink-0 ml-2" />
//                   : <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 ml-2" />
//                 }
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// // ─── Manual pin input ─────────────────────────────────────────────────────────
// function ManualPin({ value, onChange }) {
//   const [pin, setPin] = useState(value || '');
//   const [areas, setAreas] = useState([]);
//   const [busy, setBusy] = useState(false);

//   useEffect(() => { setPin(value || ''); }, [value]);

//   const lookup = async (p) => {
//     if (p.length !== 6) { setAreas([]); return; }
//     setBusy(true);
//     const pos = await postalByPin(p);
//     const names = pos.map(po => po.Name).filter(Boolean);
//     setAreas(names);
//     if (pos.length > 0) onChange(p, pos[0].Name);
//     setBusy(false);
//   };

//   return (
//     <div className="space-y-2">
//       <div className="relative">
//         <input
//           type="text" inputMode="numeric" value={pin} maxLength={6}
//           onChange={e => { setPin(e.target.value); lookup(e.target.value); }}
//           placeholder="Enter 6-digit pincode"
//           className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm font-mono
//             focus:outline-none focus:ring-2 focus:ring-blue-500 hover:border-blue-300 transition-all"
//         />
//         {busy && (
//           <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
//         )}
//       </div>
//       {areas.length > 0 && (
//         <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
//           <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
//           <p className="text-xs text-emerald-700 font-semibold">
//             {areas.slice(0, 3).join(', ')}{areas.length > 3 ? `…` : ''}
//           </p>
//         </div>
//       )}
//     </div>
//   );
// }

// // ─── Chip button row ──────────────────────────────────────────────────────────
// function ChipGroup({ options, value, onChange, color = 'blue' }) {
//   const colors = {
//     blue:   { on: 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-100', off: 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 active:bg-blue-50' },
//     orange: { on: 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-100', off: 'bg-white text-gray-600 border-gray-200 hover:border-orange-300 active:bg-orange-50' },
//   };
//   return (
//     <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
//       {options.map(opt => (
//         <button
//           key={opt} type="button"
//           onClick={() => onChange(opt)}
//           className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all text-center active:scale-95 ${
//             value === opt ? colors[color].on : colors[color].off
//           }`}
//         >
//           {opt}
//         </button>
//       ))}
//     </div>
//   );
// }

// // ═══════════════════════════════════════════════════════════════════════════════
// export default function PetrolBunkFieldVisitForm({
//   visible, setVisible, loading,
//   formdata, setFormdata, handlechange,
//   handlesave, handleupdate
// }) {
//   const [step, setStep] = useState(0);
//   const [imgPreview, setImgPreview] = useState(null);
//   const [imgFile, setImgFile] = useState(null);

//   const [countryid, setCountryid] = useState(101);
//   const [stateid, setStateid] = useState(0);
//   const [district, setDistrict] = useState('');
//   const [postOffices, setPostOffices] = useState([]);
//   const [poLoading, setPoLoading] = useState(false);
//   const [manualPin, setManualPin] = useState(false);

//   const user = getuserdetails();
//   const me = user?.Name || '';
//   const today = () => new Date().toISOString().split('T')[0];
//   const fmtDate = d => { try { return new Date(d).toISOString().split('T')[0]; } catch { return today(); } };

//   useEffect(() => {
//     if (!visible) return;
//     if (!formdata?._id) {
//       setFormdata({
//         Country_ID: '101', Country_Name: 'India',
//         Employee_Name: me, Visit_Date: today(), Status: 'Submitted',
//         State_ID: '', State_Name: '', District_Name: '', City_Name: '',
//         Region: '', Pincode: '', Complete_Address: '',
//         Bunk_Name: '', Oil_Company: '', Dealer_Name: '', Dealer_Contact: '', Visit_Notes: ''
//       });
//       setImgFile(null); setImgPreview(null);
//       setStep(0); setDistrict(''); setPostOffices([]); setManualPin(false);
//     }
//     if (formdata?._id && formdata?.Visit_Image)
//       setImgPreview(typeof formdata.Visit_Image === 'string' ? `${apiendpoint()}/${formdata.Visit_Image}` : null);
//     if (formdata?.Country_ID) setCountryid(Number(formdata.Country_ID));
//     if (formdata?.State_ID) setStateid(Number(formdata.State_ID));
//     if (formdata?.District_Name) setDistrict(formdata.District_Name);
//   }, [visible]);

//   const onCountry = c => {
//     setCountryid(c.id); setStateid(0); setDistrict(''); setPostOffices([]);
//     setFormdata(p => ({ ...p, Country_ID: String(c.id), Country_Name: c.name, State_ID: '', State_Name: '', District_Name: '', City_Name: '', Region: '', Pincode: '' }));
//   };
//   const onState = s => {
//     const name = typeof s === 'string' ? s : s.name;
//     setStateid(name); setDistrict(''); setPostOffices([]);
//     setFormdata(p => ({ ...p, State_ID: name, State_Name: name, District_Name: '', City_Name: '', Region: '', Pincode: '' }));
//   };
//   const onDistrict = async (name) => {
//     setDistrict(name);
//     setFormdata(p => ({ ...p, District_Name: name, City_Name: name, Pincode: '', Region: '' }));
//     setPostOffices([]); setPoLoading(true);
//     const pos = await fetchAllForDistrict(name, formdata?.State_Name || '');
//     setPostOffices(pos);
//     if (pos[0]) setFormdata(p => ({ ...p, Region: pos[0].Division || pos[0].Region || name }));
//     setPoLoading(false);
//   };
//   const onArea = (pin, area) => setFormdata(p => ({ ...p, Pincode: pin, City_Name: area || district }));
//   const onManualPin = (pin, area) => setFormdata(p => ({ ...p, Pincode: pin, City_Name: area || district }));

//   const onImg = e => {
//     const f = e.target.files?.[0]; if (!f) return;
//     setImgFile(f);
//     const r = new FileReader(); r.onload = ev => setImgPreview(ev.target.result); r.readAsDataURL(f);
//   };

//   const close = () => {
//     setVisible(false); setImgPreview(null); setImgFile(null);
//     setCountryid(101); setStateid(0); setDistrict(''); setPostOffices([]); setStep(0); setManualPin(false);
//   };

//   const validate = s => {
//     const f = formdata;
//     if (s === 0 && !f?.Visit_Date) { toast.error('Visit date is required'); return false; }
//     if (s === 1) {
//       if (!f?.State_Name) { toast.error('Please select a State'); return false; }
//       if (!f?.District_Name) { toast.error('Please enter a District'); return false; }
//       if (!f?.Pincode) { toast.error('Please select a Pincode'); return false; }
//       if (!f?.Complete_Address?.trim()) { toast.error('Complete address is required'); return false; }
//     }
//     if (s === 2) {
//       if (!f?.Bunk_Name?.trim()) { toast.error('Petrol bunk name required'); return false; }
//       if (!f?.Oil_Company) { toast.error('Select an oil company'); return false; }
//       if (!f?.Dealer_Name?.trim()) { toast.error('Dealer name required'); return false; }
//       if (!f?.Dealer_Contact?.trim()) { toast.error('Dealer contact number is required'); return false; }
//       if (!/^[0-9]{10}$/.test(f.Dealer_Contact.trim())) { toast.error('Enter a valid 10-digit mobile number'); return false; }
//     }
//     if (s === 3) {
//       if (!f?.Visit_Notes?.trim()) { toast.error('Visit notes required'); return false; }
//       if (!formdata?._id && !imgFile) { toast.error('Upload a visit photo'); return false; }
//     }
//     return true;
//   };

//   const next = () => { if (validate(step)) setStep(s => s + 1); };
//   const prev = () => setStep(s => s - 1);
//   const submit = e => {
//     e.preventDefault(); if (!validate(3)) return;
//     const d = { ...formdata }; if (imgFile) d.Visit_Image = imgFile;
//     if (d._id) handleupdate(e, d); else handlesave(e, d);
//   };

//   if (!visible) return null;
//   const isEdit = !!formdata?._id;

//   // ── Steps ──────────────────────────────────────────────────────────────────
//   const renderStep = () => {
//     switch (step) {

//       // Step 0 ─ Visit Info
//       case 0: return (
//         <div className="space-y-4">
//           <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-4 sm:p-5 space-y-4">
//             <p className="text-sm font-bold text-blue-700 flex items-center gap-2">
//               <Calendar className="w-4 h-4" /> Visit Information
//             </p>
//             {/* Mobile: stacked, Desktop: side-by-side */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <Field label="Visit Date" required>
//                 <Input icon={Calendar} type="date" name="Visit_Date"
//                   value={fmtDate(formdata?.Visit_Date)} onChange={handlechange} />
//               </Field>
//               <Field label="Employee Name" required hint="Auto-filled from your profile">
//                 <Input icon={User} type="text" name="Employee_Name"
//                   value={formdata?.Employee_Name || me} disabled />
//               </Field>
//             </div>
//           </div>

//           <div className="rounded-2xl bg-white border border-gray-100 p-4 sm:p-5">
//             <Field label="Status" required>
//               <ChipGroup options={STATUSES} value={formdata?.Status}
//                 onChange={v => setFormdata(p => ({ ...p, Status: v }))} color="blue" />
//             </Field>
//           </div>
//         </div>
//       );

//       // Step 1 ─ Location
//       case 1: return (
//         <div className="space-y-4">
//           {/* Tip banner */}
//           <div className="flex gap-2 bg-amber-50 border border-amber-200 rounded-2xl p-3">
//             <MapPin className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
//             <p className="text-xs text-amber-700 font-medium leading-relaxed">
//               Select <strong>State → District → Pincode</strong>.
//               Type your district name and all pincodes load automatically.
//             </p>
//           </div>

//           {/* Country + State */}
//           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//             <Field label="Country">
//               <div className="flex items-center gap-2 px-4 py-3 border border-gray-200 rounded-2xl bg-gray-50">
//                 <span className="text-lg">🇮🇳</span>
//                 <span className="text-sm font-semibold text-gray-700">India</span>
//               </div>
//             </Field>
//             <Field label="State" required>
//               <StateSelector
//                 value={formdata?.State_Name || ''}
//                 onChange={name => onState({ id: name, name })}
//               />
//             </Field>
//           </div>

//           {/* District search */}
//           <Field label="District / City" required
//             hint={district
//               ? poLoading ? 'Loading pincodes…' : `${postOffices.length} post offices loaded`
//               : 'Type to search district'}>
//             <DistrictSearch value={district} onSelect={onDistrict} stateName={formdata?.State_Name || ''} />
//           </Field>

//           {/* Pincode section */}
//           {(district || poLoading) && (
//             <div className="space-y-2">
//               <div className="flex items-center justify-between">
//                 <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">
//                   Pincode <span className="text-red-500">*</span>
//                 </label>
//                 <button type="button" onClick={() => setManualPin(v => !v)}
//                   className="text-xs font-bold text-blue-600 hover:text-blue-800 active:opacity-70 transition-all">
//                   {manualPin ? '← Back to list' : "Can't find? Enter manually"}
//                 </button>
//               </div>

//               {poLoading ? (
//                 <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-2xl p-4">
//                   <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
//                   <div>
//                     <p className="text-sm font-bold text-blue-700">Loading pincodes for {district}…</p>
//                     <p className="text-xs text-blue-400">Querying all sub-areas</p>
//                   </div>
//                 </div>
//               ) : manualPin ? (
//                 <ManualPin value={formdata?.Pincode} onChange={onManualPin} />
//               ) : (
//                 <AreaPicker postOffices={postOffices} value={formdata?.Pincode || ''} onChange={onArea} />
//               )}
//             </div>
//           )}

//           {/* Selected location badges */}
//           {(formdata?.State_Name || formdata?.District_Name || formdata?.Pincode) && (
//             <div className="flex flex-wrap gap-2">
//               {formdata.State_Name && (
//                 <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
//                   <MapPin className="w-3 h-3" />{formdata.State_Name}
//                 </span>
//               )}
//               {formdata.District_Name && (
//                 <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-violet-100 text-violet-700 text-xs font-bold rounded-full">
//                   🏙 {formdata.District_Name}
//                 </span>
//               )}
//               {formdata.Pincode && (
//                 <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-100 text-emerald-700 text-xs font-mono font-bold rounded-full">
//                   📮 {formdata.Pincode}
//                 </span>
//               )}
//             </div>
//           )}

//           {/* Address */}
//           <Field label="Complete Address" required>
//             <textarea
//               name="Complete_Address" rows={3}
//               value={formdata?.Complete_Address || ''} onChange={handlechange}
//               placeholder="Door no., street, landmark, area…"
//               className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm
//                 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
//                 hover:border-blue-300 transition-all resize-none placeholder:text-gray-400"
//             />
//           </Field>
//         </div>
//       );

//       // Step 2 ─ Bunk & Dealer
//       case 2: return (
//         <div className="space-y-4">
//           {/* Bunk */}
//           <div className="rounded-2xl bg-orange-50 border border-orange-100 p-4 sm:p-5 space-y-4">
//             <p className="text-sm font-bold text-orange-700 flex items-center gap-2">
//               <Fuel className="w-4 h-4" /> Petrol Bunk Details
//             </p>
//             <Field label="Petrol Bunk Name" required>
//               <Input icon={Building2} type="text" name="Bunk_Name"
//                 value={formdata?.Bunk_Name || ''} onChange={handlechange}
//                 placeholder="e.g. Indian Oil — Anna Salai" />
//             </Field>
//             <Field label="Oil Company" required>
//               <ChipGroup options={OIL_COMPANIES} value={formdata?.Oil_Company}
//                 onChange={v => setFormdata(p => ({ ...p, Oil_Company: v }))} color="orange" />
//             </Field>
//           </div>

//           {/* Dealer */}
//           <div className="rounded-2xl bg-cyan-50 border border-cyan-100 p-4 sm:p-5 space-y-4">
//             <p className="text-sm font-bold text-cyan-700 flex items-center gap-2">
//               <User className="w-4 h-4" /> Dealer Information
//             </p>
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <Field label="Dealer Name" required>
//                 <Input icon={User} type="text" name="Dealer_Name"
//                   value={formdata?.Dealer_Name || ''} onChange={handlechange}
//                   placeholder="Dealer's full name" />
//               </Field>
//               <Field label="Contact Number" required>
//                 <div className="space-y-1.5">
//                   <div className="relative">
//                     <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
//                     <input
//                       type="tel"
//                       inputMode="numeric"
//                       name="Dealer_Contact"
//                       value={formdata?.Dealer_Contact || ''}
//                       onChange={e => {
//                         // Allow only digits
//                         const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
//                         handlechange({ target: { name: 'Dealer_Contact', value: digits } });
//                       }}
//                       placeholder="10-digit mobile number"
//                       maxLength={10}
//                       className={`w-full pl-10 pr-14 py-3 border rounded-2xl text-sm
//                         focus:outline-none focus:ring-2 focus:border-transparent transition-all
//                         ${(formdata?.Dealer_Contact?.length > 0 && formdata?.Dealer_Contact?.length < 10)
//                           ? 'border-red-400 focus:ring-red-400 bg-red-50'
//                           : formdata?.Dealer_Contact?.length === 10
//                           ? 'border-emerald-400 focus:ring-emerald-400 bg-emerald-50'
//                           : 'border-gray-200 focus:ring-blue-500 hover:border-blue-300 bg-white'
//                         }`}
//                     />
//                     {/* Digit counter badge */}
//                     <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold tabular-nums ${
//                       formdata?.Dealer_Contact?.length === 10 ? 'text-emerald-600' :
//                       formdata?.Dealer_Contact?.length > 0 ? 'text-red-500' : 'text-gray-400'
//                     }`}>
//                       {formdata?.Dealer_Contact?.length || 0}/10
//                     </span>
//                   </div>
//                   {/* Inline feedback */}
//                   {formdata?.Dealer_Contact?.length > 0 && formdata?.Dealer_Contact?.length < 10 && (
//                     <p className="flex items-center gap-1 text-xs text-red-500 font-semibold">
//                       <span>⚠</span> {10 - (formdata?.Dealer_Contact?.length || 0)} more digit{10 - formdata.Dealer_Contact.length !== 1 ? 's' : ''} needed
//                     </p>
//                   )}
//                   {formdata?.Dealer_Contact?.length === 10 && (
//                     <p className="flex items-center gap-1 text-xs text-emerald-600 font-semibold">
//                       <span>✅</span> Valid mobile number
//                     </p>
//                   )}
//                 </div>
//               </Field>
//             </div>
//           </div>
//         </div>
//       );

//       // Step 3 ─ Photo & Notes
//       case 3: return (
//         <div className="space-y-4">
//           <Field label="Visit Notes" required>
//             <div className="relative">
//               <FileText className="absolute left-3 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
//               <textarea
//                 name="Visit_Notes" rows={4}
//                 value={formdata?.Visit_Notes || ''} onChange={handlechange}
//                 placeholder="Describe observations, discussions, key outcomes…"
//                 className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-2xl text-sm
//                   focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none
//                   hover:border-blue-300 transition-all placeholder:text-gray-400"
//               />
//             </div>
//           </Field>

//           <div>
//             <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">
//               Visit Photo <span className="text-red-500">*</span>
//             </label>

//             {imgPreview ? (
//               <div className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-gray-50">
//                 <img src={imgPreview} alt="Visit" className="w-full object-contain" style={{ maxHeight: 220 }} />
//                 {/* Mobile: visible remove button. Desktop: hover */}
//                 <button
//                   type="button"
//                   onClick={() => { setImgPreview(null); setImgFile(null); }}
//                   className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-2 rounded-xl
//                     flex items-center gap-1 text-xs font-bold shadow-lg active:scale-95 transition-all"
//                 >
//                   <X className="w-3.5 h-3.5" /> Remove
//                 </button>
//               </div>
//             ) : (
//               <label className="cursor-pointer block">
//                 <div className="border-2 border-dashed border-blue-300 rounded-2xl
//                   bg-gradient-to-br from-blue-50 to-sky-50
//                   hover:from-blue-100 hover:to-sky-100 active:from-blue-100 active:to-sky-100
//                   transition-all flex flex-col items-center gap-3 py-10 px-4">
//                   <div className="w-16 h-16 rounded-2xl bg-white shadow-md flex items-center justify-center">
//                     <Camera className="w-8 h-8 text-blue-400" />
//                   </div>
//                   <div className="text-center">
//                     <p className="text-sm font-bold text-blue-700">Tap to upload photo</p>
//                     <p className="text-xs text-gray-400 mt-0.5">PNG or JPG, max 5MB</p>
//                   </div>
//                   <div className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-200 active:scale-95 transition-transform">
//                     <Upload className="w-4 h-4" /> Choose Photo
//                   </div>
//                 </div>
//                 <input type="file" accept="image/*" capture="environment" onChange={onImg} className="hidden" />
//               </label>
//             )}
//           </div>
//         </div>
//       );

//       default: return null;
//     }
//   };

//   return (
//     /* Overlay */
//     <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
//       style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>

//       {/*
//         Mobile  → bottom sheet: slides up from bottom, rounded top corners, full width
//         Desktop → centered modal: max-w-2xl, fully rounded
//       */}
//       <div className={`
//         bg-white flex flex-col w-full
//         rounded-t-3xl sm:rounded-3xl
//         sm:max-w-2xl
//         shadow-2xl
//         max-h-[92vh] sm:max-h-[90vh]
//         transition-all duration-300
//       `}>

//         {/* Mobile drag handle */}
//         <div className="flex sm:hidden justify-center pt-3 pb-1 flex-shrink-0">
//           <div className="w-10 h-1 rounded-full bg-gray-300" />
//         </div>

//         {/* Header */}
//         <div className="flex items-center justify-between px-4 sm:px-6 pt-3 sm:pt-5 pb-3 flex-shrink-0">
//           <div className="flex items-center gap-3">
//             <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500
//               flex items-center justify-center shadow-lg shadow-blue-200 flex-shrink-0">
//               <Fuel className="w-5 h-5 text-white" />
//             </div>
//             <div>
//               <h3 className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight">
//                 {isEdit ? 'Edit Field Visit' : 'New Field Visit'}
//               </h3>
//               <p className="text-xs text-gray-400">Petrol bunk dealer visit report</p>
//             </div>
//           </div>
//           <button onClick={close}
//             className="w-9 h-9 flex items-center justify-center rounded-xl
//               hover:bg-gray-100 active:bg-gray-200 transition-colors">
//             <X className="w-5 h-5 text-gray-500" />
//           </button>
//         </div>

//         {/* Step indicator */}
//         <StepBar current={step} />

//         {/* Scrollable body */}
//         <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-4 overscroll-contain">
//           {renderStep()}
//         </div>

//         {/* Footer nav */}
//         <div className="flex gap-3 px-4 sm:px-6 py-4 border-t border-gray-100 bg-white flex-shrink-0
//           rounded-b-none sm:rounded-b-3xl">
//           {step > 0 && (
//             <button type="button" onClick={prev} disabled={loading}
//               className="flex items-center gap-1.5 px-4 sm:px-5 py-3 border border-gray-200 rounded-2xl
//                 text-sm font-bold text-gray-600 hover:bg-gray-50 active:bg-gray-100 transition-all
//                 disabled:opacity-50">
//               <ChevronLeft className="w-4 h-4" /> Back
//             </button>
//           )}

//           {step < STEPS.length - 1 ? (
//             <button type="button" onClick={next}
//               className="flex-1 flex items-center justify-center gap-1.5 py-3 px-5
//                 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-2xl
//                 text-sm font-extrabold shadow-lg shadow-blue-200
//                 hover:from-blue-700 hover:to-cyan-700 active:scale-[0.98] transition-all">
//               Next <ChevronRight className="w-4 h-4" />
//             </button>
//           ) : (
//             <button type="button" onClick={submit} disabled={loading}
//               className="flex-1 flex items-center justify-center gap-2 py-3 px-5
//                 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl
//                 text-sm font-extrabold shadow-lg shadow-emerald-200
//                 hover:from-emerald-600 hover:to-teal-600 active:scale-[0.98] transition-all
//                 disabled:opacity-50 disabled:cursor-not-allowed">
//               {loading ? (
//                 <>
//                   <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
//                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
//                   </svg>
//                   {isEdit ? 'Updating…' : 'Submitting…'}
//                 </>
//               ) : (
//                 <><Check className="w-4 h-4" />{isEdit ? 'Update Visit' : 'Submit Report'}</>
//               )}
//             </button>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }