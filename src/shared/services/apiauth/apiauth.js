import axios from "axios";
import apiendpoint from "../apiendpoint/apiendpoint";


export const apilogin = async (datas) => {
    try {
        const { data } = await axios.post(`${apiendpoint()}/auth/apilogin`, datas);
        return data;
    } catch (err) {
        console.error('Login API Error:', err?.response?.data || err.message);
        throw err?.response?.data || { error: 'Network error' };
    }
};