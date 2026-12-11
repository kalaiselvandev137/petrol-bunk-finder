import axios from "axios";
import apiurl from "../../../../shared/services/apiendpoint/apiendpoint";
import { gettoken } from "../../../../shared/services/Token/token";

export const getallborrowers = async(params)=>{
   var res=await axios.get(`${apiurl()}/borrowers/apigetallborrowers`,{params:params, headers: {"Authorization" : `Bearer ${gettoken()}`}});
   return res.data;
}

export const getFilterOptions = async(data)=>{
   var res=await axios.post(`${apiurl()}/borrowers/getfilteroptions`,{field:data},{headers: {"Authorization" : `Bearer ${gettoken()}`}});
   return res.data;
}

export const saveborrowers = async (formData) => {
  try {
      const res = await axios.post(`${apiurl()}/borrowers/apisaveborrower`,formData, { headers: {"Content-Type": "multipart/form-data","Authorization": `Bearer ${gettoken()}`}});
      return res.data;
  } catch (error) {
      console.error("Error saving borrower:", error);
      throw error;
  }
};

export const updateborrowers = async (formdata) => {
  try {
    const res = await axios.put(`${apiurl()}/borrowers/apiupdateborrower`,formdata,{params: { _id: formdata?._id },headers: {"Content-Type": "multipart/form-data","Authorization" : `Bearer ${gettoken()}`}});
    return res.data;
  } catch (error) {
      console.error("Error updating borrower:", error);
      throw error;
  }
};

export const deleteborrowers=async(id)=>{
   var res=await axios.delete(`${apiurl()}/borrowers/apideleteborrower`,{params:{_id:id}, headers: {"Authorization" : `Bearer ${gettoken()}`}});
   return res.data;
}

// Bulk upload API
export const bulkUploadBorrowers = async (file) => {
  try {
    const formData = new FormData();
    formData.append('excelFile', file);
    
    const res = await axios.post(
      `${apiurl()}/borrowers/apibulkuploadborrowers`,
      formData,
      { 
        headers: {
          "Content-Type": "multipart/form-data",
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error bulk uploading borrowers:", error);
    throw error;
  }
};