import axios from "axios";
import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint"
import { gettoken } from "../../../../shared/services/Token/token";

// Get all route maps for map view (no filters)
export const getAllRouteMaps = async () => {
  const res = await axios.get(`${apiendpoint()}/route-maps/apigetroutemapsformapview`, {
    headers: { "Authorization": `Bearer ${gettoken()}` }
  });
  return res.data;
};

// NEW: Get filtered route maps for map view (with state/city filters)
export const getFilteredRouteMaps = async (state, city) => {
  try {
    const params = {};
    if (state) params.state = state;
    if (city) params.city = city;
    
    const res = await axios.get(`${apiendpoint()}/route-maps/apigetfilteredroutemapsformapview`, {
      params: params,
      headers: { "Authorization": `Bearer ${gettoken()}` }
    });
    return res.data;
  } catch (error) {
    console.error("Error fetching filtered route maps:", error);
    return { success: false, data: [], count: 0 };
  }
};

// NEW: Get unique states
export const getStates = async () => {
  try {
    const res = await axios.get(`${apiendpoint()}/route-maps/apigetuniquestates`, {
      headers: { "Authorization": `Bearer ${gettoken()}` }
    });
    return res.data;
  } catch (error) {
    console.error("Error fetching states:", error);
    return { success: false, data: [] };
  }
};

// NEW: Get cities for a state
export const getCitiesForState = async (state) => {
  try {
    const res = await axios.get(`${apiendpoint()}/route-maps/apigetuniquecitiesforstate`, {
      params: { state },
      headers: { "Authorization": `Bearer ${gettoken()}` }
    });
    return res.data;
  } catch (error) {
    console.error("Error fetching cities:", error);
    return { success: false, data: [] };
  }
};

// Get all route maps with pagination (for table view)
export const getallapiroutemaps = async (params) => {
  const res = await axios.get(`${apiendpoint()}/route-maps/apigetallapiroutemaps`, {
    params: params,
    headers: { "Authorization": `Bearer ${gettoken()}` }
  });
  return res.data;
};

// Bulk upload route maps from Excel
export const bulkUploadRouteMaps = async (file) => {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const res = await axios.post(`${apiendpoint()}/route-maps/apibulkuploadroutemaps`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        "Authorization": `Bearer ${gettoken()}`
      },
      timeout: 300000 // 5 minutes timeout for geocoding
    });
    return res.data;
  } catch (error) {
    console.error("Error bulk uploading route maps:", error);
    throw error;
  }
};

// Save single route map
export const saveroutemaps = async (formData) => {
  try {
    const res = await axios.post(`${apiendpoint()}/route-maps/apisaveroutemaps`, formData, {
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${gettoken()}`
      }
    });
    return res.data;
  } catch (error) {
    console.error("Error saving route map:", error);
    throw error;
  }
};

// Update route map
export const updateroutemaps = async (formData) => {
  try {
    const res = await axios.put(`${apiendpoint()}/route-maps/apiupdateroutemaps`, formData, {
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${gettoken()}`
      }
    });
    return res.data;
  } catch (error) {
    console.error("Error updating route map:", error);
    throw error;
  }
};

// Delete single route map
export const deleteroutemaps = async (id) => {
  try {
    const res = await axios.delete(`${apiendpoint()}/route-maps/apideleteroutemaps/${id}`, {
      headers: { "Authorization": `Bearer ${gettoken()}` }
    });
    return res.data;
  } catch (error) {
    console.error("Error deleting route map:", error);
    throw error;
  }
};

// Delete all route maps
export const deleteAllRouteMaps = async () => {
  try {
    const res = await axios.delete(`${apiendpoint()}/route-maps/apideleteallroutemaps`, {
      headers: { "Authorization": `Bearer ${gettoken()}` }
    });
    return res.data;
  } catch (error) {
    console.error("Error deleting all route maps:", error);
    return { success: false, message: error.message };
  }
};

// Retry geocoding for failed records
export const retryGeocoding = async () => {
  try {
    const res = await axios.post(`${apiendpoint()}/route-maps/apiretrygeocoding`, {}, {
      headers: { "Authorization": `Bearer ${gettoken()}` }
    });
    return res.data;
  } catch (error) {
    console.error("Error retrying geocoding:", error);
    throw error;
  }
};