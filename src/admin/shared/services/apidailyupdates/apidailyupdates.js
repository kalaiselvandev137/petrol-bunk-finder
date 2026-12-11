  import axios from "axios";
  import apiurl from "../../../../shared/services/apiendpoint/apiendpoint";
  import { gettoken } from "../../../../shared/services/Token/token";

  export const getalldailyupdates = async(params)=>{
    var res=await axios.get(`${apiurl()}/dailyupdates/apigetalldailyupdates`,{params:params, headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  export const getFilterOptions = async(data)=>{
    var res=await axios.post(`${apiurl()}/dailyupdates/getfilteroptions`,{field:data},{headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  export const savedailyupdates = async (formData) => {
    try {
        const res = await axios.post(`${apiurl()}/dailyupdates/apisavedailyupdate`,formData, { headers: {"Content-Type": "multipart/form-data","Authorization": `Bearer ${gettoken()}`}});
        return res.data;
    } catch (error) {
        console.error("Error saving dailyupdates:", error);
        throw error;
    }
  };

  export const updatedailyupdates = async (formdata) => {
    // console.log('Apiformdata:',formdata)
    try {
      const res = await axios.put(`${apiurl()}/dailyupdates/apiupdatedailyupdate`,formdata,{params: { _id: formdata?._id },headers: {"Content-Type": "multipart/form-data","Authorization" : `Bearer ${gettoken()}`}});
  return res.data;

  } catch (error) {
      console.error("Error saving Location:", error);
      throw error;
  }
  };
  
  export const deletedailyupdates=async(id)=>{
    var res=await axios.delete(`${apiurl()}/dailyupdates/apideletedailyupdate`,{params:{_id:id}, headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  // export const searchcategory = async(datas)=>{
  //    var res=await axios.post(`${apiurl()}/dailyupdates/apisearchcategory`,datas,{ headers: {"Authorization" : `Bearer ${gettoken()}`}});
  //    return res.data;
  // }
