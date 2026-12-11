import React, { useEffect, useRef, useState } from 'react';
import FieldMap from '../Maps/FieldMap';
import { Upload, Trash2, RefreshCw, MapPin, Navigation2, Filter, X, Target, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { 
  getAllRouteMaps, 
  getFilteredRouteMaps,
  getStates,
  getCitiesForState,
  bulkUploadRouteMaps, 
  deleteAllRouteMaps 
} from '../../services/apiroutemaps/apiroutemaps';

export default function RouteMapView() {
  const [locations, setLocations] = useState([]);
  const [filteredLocations, setFilteredLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  
  // Filter states
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  
  const [stops, setStops] = useState([]);
  const fileInputRef = useRef(null);

  // initial load
  useEffect(() => {
    loadLocations();
    loadStates();
  }, []);

  const loadStates = async () => {
    try {
      const result = await getStates();
      if (result.success && result.data) {
        setStates(result.data);
        console.log(`Loaded ${result.data.length} states from backend`);
      }
    } catch (error) {
      console.error('Error loading states:', error);
    }
  };

  // Load cities when state changes
  useEffect(() => {
    const loadCities = async () => {
      if (selectedState) {
        try {
          const result = await getCitiesForState(selectedState);
          if (result.success && result.data) {
            setCities(result.data);
            console.log(`Loaded ${result.data.length} cities for ${selectedState}`);
          }
        } catch (error) {
          console.error('Error loading cities:', error);
        }
      } else {
        setCities([]);
        setSelectedCity('');
      }
    };
    
    loadCities();
  }, [selectedState]);

  // Apply filters - fetch from backend
  useEffect(() => {
    const applyFilters = async () => {
      if (selectedState || selectedCity) {
        setLoading(true);
        try {
          const result = await getFilteredRouteMaps(selectedState, selectedCity);
          if (result.success && result.data) {
            console.log(`Backend filtered: ${result.data.length} locations`);
            setFilteredLocations(result.data);
            
            // If we have current location, optimize route
            if (currentLocation) {
              const optimized = optimizeRoute(currentLocation, result.data);
              displayMarkers(optimized);
            } else {
              displayMarkers(result.data);
            }
          }
        } catch (error) {
          console.error('Error applying filters:', error);
          toast.error('Error filtering locations');
        }
        setLoading(false);
      } else {
        // No filters - show all locations
        setFilteredLocations(locations);
        displayMarkers(locations);
      }
    };
    
    applyFilters();
  }, [selectedState, selectedCity, currentLocation]);

  const loadLocations = async () => {
    setLoading(true);
    try {
      const result = await getAllRouteMaps();
      if (result.success && result.data) {
        console.log(`Loaded ${result.data.length} locations from backend`);
        setLocations(result.data);
        setFilteredLocations(result.data);
        displayMarkers(result.data);
      }
    } catch (error) {
      console.error('Error loading locations:', error);
      toast.error('Error loading locations');
    }
    setLoading(false);
  };

  // Get current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setGettingLocation(true);
    toast.loading('Getting your location...', { id: 'location' });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        // the map shows the blue "you are here" dot from this and re-orders the stops (effect below)
        setCurrentLocation({ lat: latitude, lng: longitude, accuracy });
        toast.success('Location found! Apply filters to see optimized route.', { id: 'location' });
        setGettingLocation(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        toast.error('Could not get your location. Please enable location services.', { id: 'location' });
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Optimize route using nearest neighbor algorithm
  const optimizeRoute = (start, locationsToVisit) => {
    if (!start || locationsToVisit.length === 0) return locationsToVisit;

    const optimized = [];
    const remaining = [...locationsToVisit];
    let currentPos = start;

    while (remaining.length > 0) {
      let nearest = null;
      let nearestDistance = Infinity;
      let nearestIndex = -1;

      remaining.forEach((location, index) => {
        const [lng, lat] = location.Location.coordinates;
        if (lat === 0 && lng === 0) return;
        
        const distance = calculateDistance(currentPos.lat, currentPos.lng, lat, lng);
        
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = location;
          nearestIndex = index;
        }
      });

      if (nearest) {
        optimized.push({
          ...nearest,
          distanceFromPrevious: nearestDistance
        });
        const [lng, lat] = nearest.Location.coordinates;
        currentPos = { lat, lng };
        remaining.splice(nearestIndex, 1);
      } else {
        break;
      }
    }

    console.log(`Route optimized: ${optimized.length} locations in order`);
    return optimized;
  };

  // Open all filtered locations in Google Maps
  const openInGoogleMaps = () => {
    if (filteredLocations.length === 0) {
      toast.error('No locations to navigate to');
      return;
    }

    // Build Google Maps URL with multiple waypoints
    let url = 'https://www.google.com/maps/dir/?api=1';
    
    // Add origin (current location or first location)
    if (currentLocation) {
      url += `&origin=${currentLocation.lat},${currentLocation.lng}`;
    } else {
      const [lng, lat] = filteredLocations[0].Location.coordinates;
      url += `&origin=${lat},${lng}`;
    }
    
    // Add destination (last location)
    const lastLocation = filteredLocations[filteredLocations.length - 1];
    const [lastLng, lastLat] = lastLocation.Location.coordinates;
    url += `&destination=${lastLat},${lastLng}`;
    
    // Add waypoints (middle locations, max 9 for Google Maps free tier)
    if (filteredLocations.length > 2) {
      const waypoints = [];
      const middleLocations = currentLocation 
        ? filteredLocations.slice(0, Math.min(9, filteredLocations.length - 1))
        : filteredLocations.slice(1, Math.min(10, filteredLocations.length - 1));
      
      middleLocations.forEach(loc => {
        const [lng, lat] = loc.Location.coordinates;
        if (lat !== 0 && lng !== 0) {
          waypoints.push(`${lat},${lng}`);
        }
      });
      
      if (waypoints.length > 0) {
        url += `&waypoints=${waypoints.join('|')}`;
      }
    }
    
    url += '&travelmode=driving';
    
    console.log('Opening Google Maps with route:', url);
    window.open(url, '_blank');
    toast.success(`Opening route with ${filteredLocations.length} locations in Google Maps`);
  };

  // hands the (already ordered) locations to the map as numbered stops
  const displayMarkers = (data) => {
    const out = [];
    data.forEach((location, index) => {
      const [lng, lat] = location.Location?.coordinates || [];
      const latNum = parseFloat(lat);
      const lngNum = parseFloat(lng);
      if (!Number.isFinite(latNum) || !Number.isFinite(lngNum) || latNum === 0 || lngNum === 0) return;
      if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) return;

      const city = location.City || location.Current_Address_Locality || '';
      const state = location.State || location.Current_Address_State || '';
      const address = location.Address || location.Current_Address_Line || '';
      out.push({
        id: location._id ?? index,
        lat: latNum,
        lng: lngNum,
        title: location.Business_Name,
        subtitle: [address, [city, state].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
        phone: location.Primary_Mobile,
        distanceFromPrevious: location.distanceFromPrevious,
      });
    });
    setStops(out);
  };

  const clearFilters = () => {
    setSelectedState('');
    setSelectedCity('');
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];

      if (!validTypes.includes(file.type)) {
        toast.error('Please upload a valid Excel file (.xlsx or .xls)');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    setLoading(true);
    const uploadToast = toast.loading('Uploading and geocoding addresses...');
    
    try {
      const result = await bulkUploadRouteMaps(selectedFile);

      if (result.success) {
        toast.success(
          `✓ Uploaded ${result.insertedCount} locations! ${result.geocodedCount} geocoded successfully.`,
          { id: uploadToast, duration: 5000 }
        );
        setShowUploadModal(false);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        loadLocations();
        loadStates();
      } else {
        toast.error(result.message || 'Upload failed', { id: uploadToast });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Error uploading file', { id: uploadToast });
    }
    setLoading(false);
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('⚠️ Are you sure you want to delete ALL locations? This cannot be undone.')) return;

    setLoading(true);
    try {
      const result = await deleteAllRouteMaps();
      if (result.success) {
        toast.success('All locations deleted');
        setLocations([]);
        setFilteredLocations([]);
        displayMarkers([]);
        loadStates();
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Error deleting locations');
    }
    setLoading(false);
  };

  const downloadTemplate = () => {
    const headers = ['Business Name', 'Primary Mobile', 'State', 'City', 'Address'];
    const sampleRow = ['ABC Traders', '9876543210', 'Tamil Nadu', 'Chennai', '123 Main Street, Anna Nagar'];
    const csvContent = headers.join(',') + '\n' + sampleRow.join(',');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'route_maps_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Template downloaded');
  };

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white p-5 shadow-xl">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MapPin className="w-7 h-7" />
          Route Maps Navigator
        </h1>
        <p className="text-sm opacity-95 mt-1">Plan your route with optimized customer visits</p>
      </div>

      {/* Controls */}
      <div className="bg-white border-b shadow-sm p-4 space-y-3">
        {/* Primary Controls */}
        <div className="flex gap-3 items-center flex-wrap">
          <button
            onClick={() => setShowUploadModal(true)}
            disabled={loading}
            className="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:shadow-lg disabled:cursor-not-allowed"
          >
            <Upload className="w-4 h-4" />
            Upload Excel
          </button>

          <button
            onClick={loadLocations}
            disabled={loading}
            className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:shadow-lg disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={getCurrentLocation}
            disabled={gettingLocation}
            className="bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:shadow-lg disabled:cursor-not-allowed"
          >
            <Target className={`w-4 h-4 ${gettingLocation ? 'animate-pulse' : ''}`} />
            {currentLocation ? 'Update Location' : 'Get My Location'}
          </button>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="bg-purple-500 hover:bg-purple-600 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:shadow-lg"
          >
            <Filter className="w-4 h-4" />
            Filters {(selectedState || selectedCity) && '✓'}
          </button>

          {filteredLocations.length > 0 && (selectedState || selectedCity) && (
            <button
              onClick={openInGoogleMaps}
              className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:shadow-lg"
            >
              <ExternalLink className="w-4 h-4" />
              View Route in Google Maps
            </button>
          )}

          <button
            onClick={handleDeleteAll}
            disabled={loading || locations.length === 0}
            className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:shadow-lg disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            Clear All
          </button>

          <div className="ml-auto flex items-center gap-3 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 px-4 py-2 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="font-semibold text-gray-700">
                {filteredLocations.length}/{locations.length} Locations
              </span>
            </div>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-sm font-semibold text-gray-700 mb-2">State</label>
                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">All States</option>
                  {states.map(state => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>

              <div className="flex-1 min-w-[200px]">
                <label className="block text-sm font-semibold text-gray-700 mb-2">City</label>
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  disabled={!selectedState}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-100"
                >
                  <option value="">All Cities</option>
                  {cities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>

              {(selectedState || selectedCity) && (
                <button
                  onClick={clearFilters}
                  className="bg-white hover:bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-semibold flex items-center gap-2 border border-gray-300 transition-all mt-6"
                >
                  <X className="w-4 h-4" />
                  Clear
                </button>
              )}
            </div>

            {currentLocation && (selectedState || selectedCity) && filteredLocations.length > 0 && (
              <div className="mt-4 bg-green-100 border border-green-300 rounded-lg p-3">
                <div className="flex items-center gap-2 text-green-800 font-semibold">
                  <Navigation2 className="w-5 h-5" />
                  <span>Route optimized from your current location!</span>
                </div>
                <p className="text-sm text-green-700 mt-1">
                  Click "View Route in Google Maps" to navigate all {filteredLocations.length} locations in order.
                </p>
              </div>
            )}

            {!currentLocation && (selectedState || selectedCity) && filteredLocations.length > 0 && (
              <div className="mt-4 bg-blue-100 border border-blue-300 rounded-lg p-3">
                <div className="flex items-center gap-2 text-blue-800 font-semibold">
                  <ExternalLink className="w-5 h-5" />
                  <span>Ready to navigate {filteredLocations.length} locations!</span>
                </div>
                <p className="text-sm text-blue-700 mt-1">
                  Click "View Route in Google Maps" to open the complete route, or "Get My Location" for optimized ordering.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Map Container */}
      <div className="flex-1 relative bg-gray-100">
        <div className="absolute inset-0" style={{ zIndex: 1 }}>
          <FieldMap stops={stops} origin={currentLocation} />
        </div>
        
        {loading && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10">
            <div className="bg-white rounded-xl p-6 shadow-2xl">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600 mx-auto mb-4"></div>
              <div className="text-center font-semibold text-gray-700">Loading...</div>
            </div>
          </div>
        )}

        {!loading && filteredLocations.length === 0 && locations.length > 0 && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <div className="bg-white rounded-xl p-8 shadow-xl text-center max-w-md">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Matching Locations</h3>
              <p className="text-gray-600 mb-4">Try adjusting your filters to see results</p>
              <button
                onClick={clearFilters}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold pointer-events-auto"
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}

        {!loading && locations.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <div className="bg-white rounded-xl p-8 shadow-xl text-center max-w-md">
              <div className="text-6xl mb-4">📍</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Locations Yet</h3>
              <p className="text-gray-600 mb-4">Upload your Excel file to see locations on the map</p>
              <button
                onClick={() => setShowUploadModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold pointer-events-auto"
              >
                Upload Excel File
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h2 className="text-2xl font-bold mb-4 text-gray-900">Upload Location Data</h2>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 text-sm">
              <div className="font-semibold text-blue-900 mb-2">ℹ️ Template & Requirements</div>
              <div className="text-blue-800 mb-2">
                <span className="underline cursor-pointer font-semibold" onClick={downloadTemplate}>
                  Download template here
                </span>
              </div>
              <div className="text-blue-700 text-xs space-y-1">
                <div>• Required: Business Name, Primary Mobile, State, City, Address</div>
                <div>• Addresses will be auto-geocoded (takes ~2 sec per location)</div>
              </div>
            </div>

            <div className="border-2 border-dashed border-gray-300 rounded-xl p-10 text-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
              />

              {selectedFile ? (
                <div>
                  <div className="text-5xl mb-3">✓</div>
                  <div className="font-bold text-gray-900">{selectedFile.name}</div>
                  <div className="text-sm text-green-600 mt-2 font-semibold">Ready to upload</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {(selectedFile.size / 1024).toFixed(2)} KB
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-5xl mb-3">📁</div>
                  <div className="font-bold text-gray-900 mb-1">Click to upload</div>
                  <div className="text-sm text-gray-500">or drag and drop</div>
                  <div className="text-xs text-gray-400 mt-2">Excel files only (.xlsx, .xls) • Max 10MB</div>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedFile(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                disabled={loading}
                className="flex-1 px-4 py-3 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 rounded-lg font-semibold transition-all disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={!selectedFile || loading}
                className="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white rounded-lg font-semibold transition-all disabled:cursor-not-allowed"
              >
                {loading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}