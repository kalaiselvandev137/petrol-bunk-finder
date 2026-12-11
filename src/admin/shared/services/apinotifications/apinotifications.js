import axios from "axios";
import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";
import { gettoken } from "../../../../shared/services/Token/token";


export const getNotifications = async () => {
  try {
    const res = await axios.get(`${apiendpoint()}/notifications/apigetnotifications`,{headers: { "Authorization": `Bearer ${gettoken()}`}});
    return res.data;
  } catch (error) {
    console.error('API Get Notifications Error:', error);
    throw error.response?.data || { message: error.message };
  }
};


export const markAllAsRead = async () => {
  try {
    const res = await axios.put(`${apiendpoint()}/notifications/apimarkallasread`,{},{headers: { "Authorization": `Bearer ${gettoken()}`,"Content-Type": "application/json"}});
    return res.data;
  } catch (error) {
    console.error('API Mark All As Read Error:', error);
    throw error.response?.data || { message: error.message };
  }
};