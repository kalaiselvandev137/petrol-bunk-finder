import axios from "axios";
import apiendpoint from "../apiendpoint/apiendpoint";
import { gettoken } from "../Token/token";
import { clearSession, getSessionToken, setSessionToken } from "../Token/sessiontoken";





export const apiSaveBooking = async (bookingData) => {
  try {
    const res = await axios.post(`${apiendpoint()}/bookings/apisavebooking`,bookingData,{ headers: { "Authorization": `Bearer ${gettoken()}`,"Content-Type": "application/json"} }
    );
    return res.data;
  } catch (error) {
    console.error('API Save Booking Error:', error);
    throw error.response?.data || { message: error.message };
  }
};


export const apiConfirmBooking = async (bookingId, paymentId) => {
  try {
    const res = await axios.post(`${apiendpoint()}/bookings/apiconfirmbooking`,{ bookingId, paymentId },{ headers: { "Authorization": `Bearer ${gettoken()}`,"Content-Type": "application/json"} });
    return res.data;
  } catch (error) {
    console.error('API Confirm Booking Error:', error);
    throw error.response?.data || { message: error.message };
  }
};

export const apiGetBookedSlots = async (date) => {
  try {
    const res = await axios.get(`${apiendpoint()}/bookings/bookedslots/${date}`,{ headers: { "Authorization": `Bearer ${gettoken()}` } });
    return res.data;
  } catch (error) {
    console.error('API Get Booked Slots Error:', error);
    throw error.response?.data || { message: error.message };
  }
};


export const apiGetBooking = async (bookingId) => {
  try {
    const res = await axios.get(`${apiendpoint()}/bookings/${bookingId}`,{ headers: { "Authorization": `Bearer ${gettoken()}`} });
    return res.data;
  } catch (error) {
    console.error('API Get Booking Error:', error);
    throw error.response?.data || { message: error.message };
  }
};


export const apiGetUserBookings = async (email) => {
  try {
    const res = await axios.get(`${apiendpoint()}/bookings/user?email=${encodeURIComponent(email)}`,{ headers: { "Authorization": `Bearer ${gettoken()}`} });
    return res.data;
  } catch (error) {
    console.error('API Get User Bookings Error:', error);
    throw error.response?.data || { message: error.message };
  }
};




export const apiSendOTP = async (email) => {
  try {
    const res = await axios.post(
      `${apiendpoint()}/bookings/send-otp`,
      { email }
    );
    return res.data;
  } catch (error) {
    throw error.response?.data || { message: error.message };
  }
};


export const apiVerifyOTP = async (email, otp) => {
  try {
    const res = await axios.post(`${apiendpoint()}/bookings/verify-otp`,{ email, otp });
    if (res.data.sessionToken) {setSessionToken(res.data.sessionToken);}
    return res.data;
  } catch (error) {
    throw error.response?.data || { message: error.message };
  }
};


export const apiResendOTP = async (email) => {
  try {
    const res = await axios.post(`${apiendpoint()}/bookings/resend-otp`,{ email });
    return res.data;
  } catch (error) {
    throw error.response?.data || { message: error.message };
  }
};


export const apiGetMyBookings = async () => {
  try {
    const token = getSessionToken();
    if (!token) {throw { message: 'Session expired. Please login again.' };}
   const res = await axios.get(`${apiendpoint()}/bookings/my-bookings`,{headers: {'Authorization': `Bearer ${token}` }});
    return res.data;
  } catch (error) {
    if (error.response?.status === 401) {clearSession();}
    throw error.response?.data || { message: error.message };
  }
};


export const hasActiveSession = () => {
  return !!getSessionToken();
};