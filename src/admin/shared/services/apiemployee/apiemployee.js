  import axios from "axios";
  import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";
  import { gettoken } from "../../../../shared/services/Token/token";

  export const getallemployees = async(params)=>{
    var res=await axios.get(`${apiendpoint()}/employees/apigetallemployees`,{params:params, headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  export const getFilterOptions = async(data)=>{
    var res=await axios.post(`${apiendpoint()}/employees/getfilteroptions`,{field:data},{headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }





  export const saveemployees = async (formData) => {
    try {
        const res = await axios.post(`${apiendpoint()}/employees/apisaveemployee`,formData, { headers: {"Content-Type": "multipart/form-data","Authorization": `Bearer ${gettoken()}`}});
        return res.data;
    } catch (error) {
        console.error("Error saving ingredient:", error);
        throw error;
    }
  };



  export const updateemployees = async (formdata) => {
    // console.log('Apiformdata:',formdata)
    try {
      const res = await axios.put(`${apiendpoint()}/employees/apiupdateemployee`,formdata,{params: { _id: formdata?._id },headers: {"Content-Type": "multipart/form-data","Authorization" : `Bearer ${gettoken()}`}});
  return res.data;

  } catch (error) {
      console.error("Error saving Location:", error);
      throw error;
  }
  };
  


  export const deleteemployees=async(id)=>{
    var res=await axios.delete(`${apiendpoint()}/employees/apideleteemployee`,{params:{_id:id}, headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }

  // export const searchcategory = async(datas)=>{
  //    var res=await axios.post(`${apiendpoint()}/employees/apisearchcategory`,datas,{ headers: {"Authorization" : `Bearer ${gettoken()}`}});
  //    return res.data;
  // }


    export const getemployees = async()=>{
    var res=await axios.get(`${apiendpoint()}/employees/apigetemployee`,{ headers: {"Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  }



  // New: Get current user profile
export const getProfile = async()=>{
  try {
    const res = await axios.get(`${apiendpoint()}/employees/apigetprofile`, { 
      headers: {"Authorization" : `Bearer ${gettoken()}`}
    });
    return res.data;
  } catch (error) {
    console.error("Error fetching profile:", error);
    throw error;
  }
}

// New: Update current user profile
export const updateProfile = async (formData) => {
  try {
    const res = await axios.put(`${apiendpoint()}/employees/apiupdateprofile`, formData, { 
      headers: {
        "Content-Type": "multipart/form-data",
        "Authorization": `Bearer ${gettoken()}`
      }
    });
    return res.data;
  } catch (error) {
    console.error("Error updating profile:", error);
    throw error;
  }
}