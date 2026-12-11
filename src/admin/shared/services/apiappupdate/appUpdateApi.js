import axios from 'axios';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';
import { gettoken } from '../../../../shared/services/Token/token';

// Get all app versions
export const getAllAppVersions = async () => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/app/apilistversions`,
      {
        headers: {
          Authorization: `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('API Get App Versions Error:', error);
    throw error.response?.data || { message: error.message };
  }
};

// Publish new APK version
export const publishAppVersion = async (formData, onUploadProgress) => {
  try {
    const res = await axios.post(
      `${apiendpoint()}/app/apipublishversion`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${gettoken()}`
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round(
              (progressEvent.loaded / progressEvent.total) * 100
            );
            onUploadProgress?.(progress);
          }
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('API Publish App Version Error:', error);
    throw error.response?.data || { message: error.message };
  }
};

// Update version settings
export const updateAppVersion = async (id, data) => {
  try {
    const res = await axios.put(
      `${apiendpoint()}/app/apiupdateversion/${id}`,
      data,
      {
        headers: {
          Authorization: `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('API Update App Version Error:', error);
    throw error.response?.data || { message: error.message };
  }
};

// Delete app version
export const deleteAppVersion = async (id) => {
  try {
    const res = await axios.delete(
      `${apiendpoint()}/app/apideleteversion/${id}`,
      {
        headers: {
          Authorization: `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('API Delete App Version Error:', error);
    throw error.response?.data || { message: error.message };
  }
};