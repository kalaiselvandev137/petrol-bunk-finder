import axios from "axios";
import apiurl from "../../../../shared/services/apiendpoint/apiendpoint";
import { gettoken } from "../../../../shared/services/Token/token";

export const getalldealers = async(params)=>{
   var res=await axios.get(`${apiurl()}/dealers/apigetalldealers`,{params:params, headers: {"Authorization" : `Bearer ${gettoken()}`}});
   return res.data;
}

// All dealers with coordinates, no paging (used by the Google fuel map)
export const getalldealersformap = async (params) => {
   var res=await axios.get(`${apiurl()}/dealers/apigetalldealersformap`,{params:params, headers: {"Authorization" : `Bearer ${gettoken()}`}});
   return res.data;
}
