import axios from "axios";
import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";
import { gettoken } from "../../../../shared/services/Token/token";

// Save or update booking (draft or complete)
export const apiSaveBooking = async (bookingData) => {
  try {
    const res = await axios.post(
      `${apiendpoint()}/bookings/apisavebooking`,bookingData,{ headers: { "Authorization": `Bearer ${gettoken()}`,"Content-Type": "application/json"} 
      }
    );
    return res.data;
  } catch (error) {
    console.error('API Save Booking Error:', error);
    throw error.response?.data || { message: error.message };
  }
};

export const updateBooking = async (bookingId, updateData) => {
  try {
    const res = await axios.put(`${apiendpoint()}/bookings/apiupdatebooking/${bookingId}`,updateData,{ headers: {  "Authorization": `Bearer ${gettoken()}`, "Content-Type": "application/json" }  });
    return res.data;
  } catch (error) {
    console.error('API Update Booking Error:', error);
    throw error.response?.data || { message: error.message };
  }
};

export const getAllBookings = async (params = {}) => {
  try {
    const res = await axios.get(`${apiendpoint()}/bookings/apigetadminallbookings`, { params: params, headers: { "Authorization": `Bearer ${gettoken()}` } });
    return res.data;
  } catch (error) {
    console.error('API Get All Bookings Error:', error);
    throw error.response?.data || { message: error.message };
  }
};


export const getBookingStats = async () => {
    try {
        const res = await axios.get(`${apiendpoint()}/bookings/apigetbookingstats`, { headers: { "Authorization": `Bearer ${gettoken()}` } });
        return res.data;
    } catch (error) {
        console.error('API Get Booking Stats Error:', error);
        throw error.response?.data || { message: error.message };
    }
};
