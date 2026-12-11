  import axios from "axios";
  import apiurl from "../../../../shared/services/apiendpoint/apiendpoint";
  import { gettoken } from "../../../../shared/services/Token/token";

  export const getallfieldupdates = async(params)=>{
    var res=await axios.get(`${apiurl()}/fieldupdates/apigetallfieldupdates`,{params:params, headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  export const getFilterOptions = async(data)=>{
    var res=await axios.post(`${apiurl()}/fieldupdates/getfilteroptions`,{field:data},{headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  export const savefieldupdates = async (formData) => {
    try {
        const res = await axios.post(`${apiurl()}/fieldupdates/apisavefieldupdate`,formData, { headers: {"Content-Type": "multipart/form-data","Authorization": `Bearer ${gettoken()}`}});
        return res.data;
    } catch (error) {
        console.error("Error saving dailyupdates:", error);
        throw error;
    }
  };

  export const updatefieldupdates = async (formdata) => {
    // console.log('Apiformdata:',formdata)
    try {
      const res = await axios.put(`${apiurl()}/fieldupdates/apiupdatefieldupdate`,formdata,{params: { _id: formdata?._id },headers: {"Content-Type": "multipart/form-data","Authorization" : `Bearer ${gettoken()}`}});
  return res.data;

  } catch (error) {
      console.error("Error saving Location:", error);
      throw error;
  }
  };
  
  export const deletefieldupdates=async(id)=>{
    var res=await axios.delete(`${apiurl()}/fieldupdates/apideletefieldupdate`,{params:{_id:id}, headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  // export const searchcategory = async(datas)=>{
  //    var res=await axios.post(`${apiurl()}/dailyupdates/apisearchcategory`,datas,{ headers: {"Authorization" : `Bearer ${gettoken()}`}});
  //    return res.data;
  // }


  export const getAdminFieldupdates = async (params) => {
  var res = await axios.get(
    `${apiurl()}/fieldupdates/apigetadminfieldupdates`,
    {
      params: params,
      headers: { "Authorization": `Bearer ${gettoken()}` }
    }
  );
  return res.data;
};

// Salesperson: Get only their own field updates
export const getSalespersonFieldupdates = async (params) => {
  var res = await axios.get(
    `${apiurl()}/fieldupdates/apigetsalespersonfieldupdates`,
    {
      params: params,
      headers: { "Authorization": `Bearer ${gettoken()}` }
    }
  );
  return res.data;
};


export const getAdminFieldupdatesRange = async (params) => {
  var res = await axios.get(
    `${apiurl()}/fieldupdates/apigetadminfieldupdatesrange`,
    {
      params: params,
      headers: { "Authorization": `Bearer ${gettoken()}` }
    }
  );
  return res.data;
}