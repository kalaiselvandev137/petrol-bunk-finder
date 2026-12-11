import axios from "axios";
import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";
import { gettoken } from "../../../../shared/services/Token/token";


export const apiSaveSettings = async (settingsData) => {
  try {
    const res = await axios.post(`${apiendpoint()}/settings/apisavesettings`,settingsData,{ headers: { "Authorization": `Bearer ${gettoken()}`,"Content-Type": "application/json"} 
      }
    );
    return res.data;
  } catch (error) {
    console.error('API Save Booking Error:', error);
    throw error.response?.data || { message: error.message };
  }
};

export const apiGetSettings = async () => {
    try {
        const res = await axios.get(`${apiendpoint()}/settings/apigetsettings`, { headers: { "Authorization": `Bearer ${gettoken()}` } });
        return res.data;
    } catch (error) {
        console.error('API Get Settings Error:', error);
        throw error.response?.data || { message: error.message };
    }
};


export const apiGetAvailableSlotsForDate = async (date) => {
    try {
    
        const res = await axios.get(`${apiendpoint()}/settings/apigetsettingslots/slots?date=${encodeURIComponent(date)}`, {  headers: { "Authorization": `Bearer ${gettoken()}` } });
        return res.data;
    } catch (error) {
        console.error('API Get Available Slots For Date Error:', error);
        throw error.response?.data || { message: error.message };
    }
};