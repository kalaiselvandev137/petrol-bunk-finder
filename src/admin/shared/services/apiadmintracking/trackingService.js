import { gettoken } from "../../../../shared/services/Token/token";
import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";
import axios from 'axios';


export const getalltrackingsessions = async (params) => {
  var res = await axios.get(`${apiendpoint()}/tracking/apigettrackingsessions`, {
    params: params,
    headers: { "Authorization": `Bearer ${gettoken()}` },
  });
  return res.data;
};

export const getsessionpoints = async (params) => {
  var res = await axios.get(`${apiendpoint()}/tracking/apigetsessionpoints`, {
    params: params,
    headers: { "Authorization": `Bearer ${gettoken()}` },
  });
  return res.data;
};

// Trail snapped to real roads (Google Roads API, done + cached on the server).
// { success, snapped, reason?, path: [[lat,lng]…], tail: [[lat,lng]…], distanceKm }
export const getsnappedroute = async (params) => {
  var res = await axios.get(`${apiendpoint()}/tracking/apigetsnappedroute`, {
    params: params,
    headers: { "Authorization": `Bearer ${gettoken()}` },
  });
  return res.data;
};

export const getvisitmarkers = async ({ employeeId, date }) => {
  const res = await axios.get(`${apiendpoint()}/dealervisits/apigetvisitmarkers`, {
    params: { employeeId, selectedDate: date },
    headers: { "Authorization": `Bearer ${gettoken()}` },
  });
  return res.data; // { success, date, markers, totallength }
};

export const getfieldupdatemarkers = async ({ employeeId, date }) => {
  const res = await axios.get(`${apiendpoint()}/fieldupdates/apigetfieldupdatemarkers`, {
    params: { employeeId, selectedDate: date },
    headers: { "Authorization": `Bearer ${gettoken()}` },
  });
  return res.data; // { success, date, markers, totallength, withoutLocation }
};