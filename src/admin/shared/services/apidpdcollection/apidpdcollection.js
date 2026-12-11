// import axios from "axios";
// import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";
// import { gettoken } from "../../../../shared/services/Token/token";

// export const getalldpdcollection = async(params) => {
//   var res = await axios.get(`${apiendpoint()}/dpd-collection/apigetalldpdcollection`, {
//     params: params, 
//     headers: {"Authorization": `Bearer ${gettoken()}`}
//   });
//   return res.data;
// }

// export const getFilterOptions = async(data) => {
//   var res = await axios.post(`${apiendpoint()}/dpd-collection/getfilteroptions`, {
//     field: data
//   }, {
//     headers: {"Authorization": `Bearer ${gettoken()}`}
//   });
//   return res.data;
// }

// export const savedpdcollection = async (data) => {
//   try {
//     console.log('API - Saving DPD Collection:', data);
//     console.log('API - Entries count:', data.Entries?.length);
    
//     // Send as JSON, not form-data
//     const res = await axios.post(
//       `${apiendpoint()}/dpd-collection/apisavedpdcollection`,
//       data,  // Send data directly as JSON
//       { 
//         headers: {
//           "Content-Type": "application/json",  // Changed from multipart/form-data
//           "Authorization": `Bearer ${gettoken()}`
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error("Error saving dpdcollection:", error);
//     throw error;
//   }
// };

// export const updatedpdcollection = async (formdata) => {
//   try {
//     const res = await axios.put(
//       `${apiendpoint()}/dpd-collection/apiupdatedpdcollection`,
//       formdata,
//       {
//         params: { _id: formdata?._id },
//         headers: {
//           "Content-Type": "application/json",  // Changed from multipart/form-data
//           "Authorization": `Bearer ${gettoken()}`
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error("Error updating dpd collection:", error);
//     throw error;
//   }
// };

// export const deletedpdcollection = async(id) => {
//   var res = await axios.delete(`${apiendpoint()}/dpd-collection/apideletedpdcollection`, {
//     params: {_id: id}, 
//     headers: {"Authorization": `Bearer ${gettoken()}`}
//   });
//   return res.data;
// }


// export const deleteDpdEntry = async (collectionId, entryIndex) => {
//   var res = await axios.delete(`${apiendpoint()}/dpd-collection/apideletedpdentry`, {
//     data: {
//       collectionId: collectionId,
//       entryIndex: entryIndex
//     },
//     headers: {
//       "Authorization": `Bearer ${gettoken()}`
//     }
//   });
//   return res.data;
// };

// // export const getEmployeeDpdDetails = async (employeeId,selectedDate) => {
// //   try {
// //     const response = await axios.get(`${apiendpoint()}/dpd-collection/employee/${employeeId}/${selectedDate}`, {
// //     headers: {"Authorization": `Bearer ${gettoken()}`}
// //     });
// //     return response.data;
// //   } catch (error) {
// //     console.error('Error fetching employee DPD details:', error);
// //     throw error;
// //   }
// // };

// export const getEmployeeDpdDetails = async (employeeId, { selectedDate } = {}) => {
//   try {
//     const params = new URLSearchParams();
//     if (selectedDate) params.append('selectedDate', selectedDate);

//     const response = await axios.get(
//       `${apiendpoint()}/dpd-collection/employee/${employeeId}${params.toString() ? '?' + params.toString() : ''}`,
//       { headers: { "Authorization": `Bearer ${gettoken()}` } }
//     );

//     return response.data;
//   } catch (error) {
//     console.error('Error fetching employee DPD details:', error);
//     throw error;
//   }
// };




// // For Admin
// export const getAdminDpdCollections = async (params) => {
//   try {
//     const res = await axios.get(
//       `${apiendpoint()}/dpd-collection/apigetadmindpdcollections`,
//       {
//         params: params,
//         headers: {
//           "Content-Type": "application/json",
//           "Authorization": `Bearer ${gettoken()}`
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error("Error fetching admin DPD collections:", error);
//     throw error;
//   }
// };

// // For Salesperson
// export const getSalespersonDpdCollections = async (params) => {
//   try {
//     const res = await axios.get(
//       `${apiendpoint()}/dpd-collection/apigetsalespersondpdcollections`,
//       {
//         params: params,
//         headers: {
//           "Content-Type": "application/json",
//           "Authorization": `Bearer ${gettoken()}`
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error("Error fetching salesperson DPD collections:", error);
//     throw error;
//   }
// };


import axios from "axios";
import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";
import { gettoken } from "../../../../shared/services/Token/token";

export const getalldpdcollection = async(params) => {
  var res = await axios.get(`${apiendpoint()}/dpd-collection/apigetalldpdcollection`, {
    params: params, 
    headers: {"Authorization": `Bearer ${gettoken()}`}
  });
  return res.data;
}

export const getFilterOptions = async(data) => {
  var res = await axios.post(`${apiendpoint()}/dpd-collection/getfilteroptions`, {
    field: data
  }, {
    headers: {"Authorization": `Bearer ${gettoken()}`}
  });
  return res.data;
}

export const savedpdcollection = async (data) => {
  try {
    console.log('API - Saving DPD Collection:', data);
    console.log('API - Entries count:', data.Entries?.length);
    
    // Send as JSON, not form-data
    const res = await axios.post(
      `${apiendpoint()}/dpd-collection/apisavedpdcollection`,
      data,  // Send data directly as JSON
      { 
        headers: {
          "Content-Type": "application/json",  // Changed from multipart/form-data
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error saving dpdcollection:", error);
    throw error;
  }
};

export const updatedpdcollection = async (formdata) => {
  try {
    const res = await axios.put(
      `${apiendpoint()}/dpd-collection/apiupdatedpdcollection`,
      formdata,
      {
        params: { _id: formdata?._id },
        headers: {
          "Content-Type": "application/json",  // Changed from multipart/form-data
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error updating dpd collection:", error);
    throw error;
  }
};

export const deletedpdcollection = async(id) => {
  var res = await axios.delete(`${apiendpoint()}/dpd-collection/apideletedpdcollection`, {
    params: {_id: id}, 
    headers: {"Authorization": `Bearer ${gettoken()}`}
  });
  return res.data;
}


export const deleteDpdEntry = async (collectionId, entryIndex) => {
  var res = await axios.delete(`${apiendpoint()}/dpd-collection/apideletedpdentry`, {
    data: {
      collectionId: collectionId,
      entryIndex: entryIndex
    },
    headers: {
      "Authorization": `Bearer ${gettoken()}`
    }
  });
  return res.data;
};

export const getEmployeeDpdDetails = async (employeeId, { selectedDate } = {}) => {
  try {
    const params = new URLSearchParams();
    if (selectedDate) params.append('selectedDate', selectedDate);

    const response = await axios.get(
      `${apiendpoint()}/dpd-collection/employee/${employeeId}${params.toString() ? '?' + params.toString() : ''}`,
      { headers: { "Authorization": `Bearer ${gettoken()}` } }
    );

    return response.data;
  } catch (error) {
    console.error('Error fetching employee DPD details:', error);
    throw error;
  }
};




// For Admin
export const getAdminDpdCollections = async (params) => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/dpd-collection/apigetadmindpdcollections`,
      {
        params: params,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error fetching admin DPD collections:", error);
    throw error;
  }
};

// For Admin: DPD collections across a date range (used only by export — no pagination)
export const getAdminDpdCollectionsRange = async (params) => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/dpd-collection/apigetadmindpdcollectionsrange`,
      {
        params: params,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error fetching admin DPD collections range:", error);
    throw error;
  }
};

// For Salesperson
export const getSalespersonDpdCollections = async (params) => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/dpd-collection/apigetsalespersondpdcollections`,
      {
        params: params,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error fetching salesperson DPD collections:", error);
    throw error;
  }
};