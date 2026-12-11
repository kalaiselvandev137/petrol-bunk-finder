  import axios from "axios";
  import apiurl from "../../../../shared/services/apiendpoint/apiendpoint";
  import { gettoken } from "../../../../shared/services/Token/token";

 export const getsalesmanstatsandborrowers = async () => {
  return (await axios.get(`${apiurl()}/salesman/apigetstatsandborrowers`,{ headers: { "Authorization": `Bearer ${gettoken()}` } } )).data;
};
