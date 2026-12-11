// import React, { useState, useEffect } from 'react';
// import { Camera, Mail, Phone, User, Lock, Shield, Edit2, Save, X, Loader, Eye, EyeOff } from 'lucide-react';
// import { getProfile, updateProfile } from '../shared/services/apiemployee/apiemployee';
// import apiendpoint from '../../shared/services/apiendpoint/apiendpoint';
import { useAccess } from '../../shared/context/AccessContext';
import AccountProfile from '../v2/settings/ProfileCard';

// export default function MyProfilePage() {
//   const [isEditing, setIsEditing] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [profileData, setProfileData] = useState(null);
//   const [editData, setEditData] = useState(null);
//   const [error, setError] = useState(null);

//   useEffect(() => {
//     fetchProfile();
//   }, []);

//   const fetchProfile = async () => {
//     try {
//       setLoading(true);
//       setError(null);
//       const data = await getProfile();
//       setProfileData(data);
//       setEditData(data);
//     } catch (err) {
//       setError('Failed to load profile data');
//       console.error('Error fetching profile:', err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleEdit = () => {
//     setIsEditing(true);
//     setEditData({ ...profileData });
//   };

//   const handleCancel = () => {
//     setIsEditing(false);
//     setEditData({ ...profileData });
//     setError(null);
//   };

//   const handleSave = async () => {
//     try {
//       setSaving(true);
//       setError(null);

//       const formData = new FormData();
//       formData.append('First_Name', editData.First_Name);
//       formData.append('Last_Name', editData.Last_Name);
//       formData.append('Mobilenumber', editData.Mobilenumber);
//       formData.append('Password', editData.Password);

//       if (editData.imageFile) {
//         formData.append('Image', editData.imageFile);
//       }

//       const updatedData = await updateProfile(formData);
//       setProfileData(updatedData);
//       setEditData(updatedData);
//       setIsEditing(false);
//     } catch (err) {
//       setError('Failed to update profile');
//       console.error('Error updating profile:', err);
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleChange = (e) => {
//     setEditData({
//       ...editData,
//       [e.target.name]: e.target.value
//     });
//   };

//   const handleImageUpload = (e) => {
//     const file = e.target.files[0];
//     if (file) {
//       const reader = new FileReader();
//       reader.onloadend = () => {
//         setEditData({
//           ...editData,
//           Image: reader.result,
//           imageFile: file
//         });
//       };
//       reader.readAsDataURL(file);
//     }
//   };

//   const getImageUrl = (imageData) => {
//     if (!imageData) return '/api/placeholder/150/150';
//     if (typeof imageData === 'string' && imageData.startsWith('data:')) return imageData;
//     if (Array.isArray(imageData) && imageData.length > 0) {
//       return `${apiendpoint()}/${imageData[0]}`;
//     }
//     return '/api/placeholder/150/150';
//   };

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-white flex items-center justify-center">
//         <div className="text-center">
//           <Loader className="w-12 h-12 text-orange-600 animate-spin mx-auto mb-4" />
//           <p className="text-slate-600">Loading profile...</p>
//         </div>
//       </div>
//     );
//   }

//   if (!profileData) {
//     return (
//       <div className="min-h-screen bg-white flex items-center justify-center">
//         <div className="text-center">
//           <p className="text-red-600 mb-4">Failed to load profile</p>
//           <button 
//             onClick={fetchProfile}
//             className="px-6 py-2.5 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors"
//           >
//             Retry
//           </button>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-white">
//       <div className="border-b border-slate-200 bg-white">
//         <div className="max-w-7xl mx-auto px-6 py-8">
//           <div className="flex items-center justify-between">
//             <div>
//               <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
//               <p className="text-slate-600 mt-2">Manage your personal information</p>
//             </div>
//             <div className="flex gap-3">
//               {!isEditing ? (
//                 <button
//                   onClick={handleEdit}
//                   className="px-6 py-2.5 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors flex items-center gap-2"
//                 >
//                   <Edit2 className="w-4 h-4" />
//                   Edit Profile
//                 </button>
//               ) : (
//                 <>
//                   <button
//                     onClick={handleCancel}
//                     disabled={saving}
//                     className="px-6 py-2.5 bg-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-300 transition-colors flex items-center gap-2 disabled:opacity-50"
//                   >
//                     <X className="w-4 h-4" />
//                     Cancel
//                   </button>
//                   <button
//                     onClick={handleSave}
//                     disabled={saving}
//                     className="px-6 py-2.5 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
//                   >
//                     {saving ? (
//                       <Loader className="w-4 h-4 animate-spin" />
//                     ) : (
//                       <Save className="w-4 h-4" />
//                     )}
//                     {saving ? 'Saving...' : 'Save Changes'}
//                   </button>
//                 </>
//               )}
//             </div>
//           </div>
//           {error && (
//             <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
//               {error}
//             </div>
//           )}
//         </div>
//       </div>

//       <div className="max-w-7xl mx-auto px-6 py-8">
//         <div className="pb-8 border-b border-slate-200">
//           <div className="flex items-start gap-8">
//             <div className="relative flex-shrink-0">
//               <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-slate-200">
//                 <img 
//                   src={getImageUrl(isEditing ? editData.Image : profileData.Image)} 
//                   alt="Profile" 
//                   className="w-full h-full object-cover"
//                 />
//               </div>
//               {isEditing && (
//                 <label className="absolute bottom-2 right-2 w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-orange-700 transition-colors shadow-lg">
//                   <Camera className="w-5 h-5 text-white" />
//                   <input 
//                     type="file" 
//                     className="hidden" 
//                     accept="image/*"
//                     onChange={handleImageUpload}
//                   />
//                 </label>
//               )}
//             </div>
//             <div className="flex-1 pt-4">
//               <div className="flex items-center gap-3 mb-2">
//                 <h2 className="text-2xl font-bold text-slate-900">
//                   {profileData.First_Name} {profileData.Last_Name}
//                 </h2>
//                 <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
//                   profileData.Status === 'Active' 
//                     ? 'bg-green-100 text-green-700' 
//                     : 'bg-slate-100 text-slate-700'
//                 }`}>
//                   {profileData.Status}
//                 </span>
//               </div>
//               <p className="text-slate-600 mb-1">{profileData.Email}</p>
//               <p className="text-slate-500 text-sm">{profileData.Role === 'Sales_Man' ? 'Sales Man' : profileData.Role}</p>
//             </div>
//           </div>
//         </div>

//         <div className="py-8 border-b border-slate-200">
//           <h3 className="text-lg font-bold text-slate-900 mb-6">Personal Information</h3>
          
//           <div className="space-y-6">
//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 First Name
//               </label>
//               {isEditing ? (
//                 <input
//                   type="text"
//                   name="First_Name"
//                   value={editData.First_Name}
//                   onChange={handleChange}
//                   className="md:col-span-2 px-4 py-3 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 />
//               ) : (
//                 <div className="md:col-span-2 text-slate-900">{profileData.First_Name}</div>
//               )}
//             </div>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 Last Name
//               </label>
//               {isEditing ? (
//                 <input
//                   type="text"
//                   name="Last_Name"
//                   value={editData.Last_Name}
//                   onChange={handleChange}
//                   className="md:col-span-2 px-4 py-3 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 />
//               ) : (
//                 <div className="md:col-span-2 text-slate-900">{profileData.Last_Name}</div>
//               )}
//             </div>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 Email Address
//               </label>
//               <div className="md:col-span-2 flex items-center gap-2">
//                 <Mail className="w-5 h-5 text-slate-400" />
//                 <span className="text-slate-900">{profileData.Email}</span>
//               </div>
//             </div>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 Mobile Number
//               </label>
//               {isEditing ? (
//                 <input
//                   type="tel"
//                   name="Mobilenumber"
//                   value={editData.Mobilenumber}
//                   onChange={handleChange}
//                   className="md:col-span-2 px-4 py-3 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 />
//               ) : (
//                 <div className="md:col-span-2 text-slate-900">{profileData.Mobilenumber}</div>
//               )}
//             </div>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 Password
//               </label>
//               {isEditing ? (
//                 <input
//                   type="text"
//                   name="Password"
//                   value={editData.Password}
//                   onChange={handleChange}
//                   className="md:col-span-2 px-4 py-3 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 />
//               ) : (
//                 <div className="md:col-span-2 text-slate-900">{profileData.Password}</div>
//               )}
//             </div>
//           </div>
//         </div>

//         <div className="py-8 border-b border-slate-200">
//           <h3 className="text-lg font-bold text-slate-900 mb-6">Account Information</h3>
          
//           <div className="space-y-6">
//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 Role
//               </label>
//               <div className="md:col-span-2 flex items-center gap-2 text-slate-900">
//                 <Shield className="w-5 h-5 text-orange-600" />
//                 {profileData.Role === 'Sales_Man' ? 'Sales Man' : profileData.Role}
//               </div>
//             </div>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 Account Status
//               </label>
//               <div className="md:col-span-2 flex items-center gap-2">
//                 <div className={`w-2.5 h-2.5 rounded-full ${
//                   profileData.Status === 'Active' ? 'bg-green-500' : 'bg-slate-400'
//                 } animate-pulse`}></div>
//                 <span className="text-slate-900">{profileData.Status}</span>
//               </div>
//             </div>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
//               <label className="text-sm font-semibold text-slate-700">
//                 Member Since
//               </label>
//               <div className="md:col-span-2 text-slate-900">
//                 {new Date(profileData.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


import React, { useState, useEffect } from 'react';
import { Camera, Mail, Phone, User, Lock, Shield, Edit2, Save, X, Loader, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { getProfile, updateProfile } from '../shared/services/apiemployee/apiemployee';
import apiendpoint from '../../shared/services/apiendpoint/apiendpoint';

export default function MyProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [editData, setEditData] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { user: me } = useAccess();
  const isAdminAccount = me?.Source === 'admin'; // admin / super admin logins have no employee record

  useEffect(() => {
    if (!isAdminAccount) fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getProfile();
      setProfileData(data);
      setEditData(data);
    } catch (err) {
      setError('Failed to load profile data');
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditData({ ...profileData });
    setSuccessMessage('');
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData({ ...profileData });
    setError(null);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      const formData = new FormData();
      formData.append('First_Name', editData.First_Name);
      formData.append('Last_Name', editData.Last_Name);
      formData.append('Mobilenumber', editData.Mobilenumber);
      formData.append('Password', editData.Password);

      if (editData.imageFile) {
        formData.append('Image', editData.imageFile);
      }

      const updatedData = await updateProfile(formData);
      setProfileData(updatedData);
      setEditData(updatedData);
      setIsEditing(false);
      setSuccessMessage('Profile updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError('Failed to update profile');
      console.error('Error updating profile:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    setEditData({
      ...editData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditData({
          ...editData,
          Image: reader.result,
          imageFile: file
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const getImageUrl = (imageData) => {
    if (!imageData) return '/api/placeholder/150/150';
    if (typeof imageData === 'string' && imageData.startsWith('data:')) return imageData;
    if (Array.isArray(imageData) && imageData.length > 0) {
      return `${apiendpoint()}/${imageData[0]}`;
    }
    return '/api/placeholder/150/150';
  };

  if (isAdminAccount) return <AccountProfile />;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader className="w-12 h-12 text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="text-center bg-white p-8 rounded-2xl shadow-lg">
          <p className="text-red-600 mb-4 font-medium">Failed to load profile</p>
          <button 
            onClick={fetchProfile}
            className="px-6 py-3 bg-orange-600 text-white rounded-xl font-semibold hover:bg-orange-700 transition-all shadow-md hover:shadow-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">My Profile</h1>
              <p className="text-slate-600 mt-1 text-sm sm:text-base">Manage your personal information</p>
            </div>
            <div className="flex gap-3">
              {!isEditing ? (
                <button
                  onClick={handleEdit}
                  className="w-full sm:w-auto px-6 py-2.5 bg-orange-600 text-white rounded-xl font-semibold hover:bg-orange-700 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={handleCancel}
                    disabled={saving}
                    className="flex-1 sm:flex-none px-6 py-2.5 bg-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-300 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    <span className="hidden sm:inline">Cancel</span>
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 sm:flex-none px-6 py-2.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <Loader className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>{saving ? 'Saving...' : 'Save'}</span>
                  </button>
                </>
              )}
            </div>
          </div>
          
          {/* Success Message */}
          {successMessage && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span>{successMessage}</span>
            </div>
          )}
          
          {/* Error Message */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 mb-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Profile Image */}
            <div className="relative flex-shrink-0">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-orange-100 shadow-lg">
                <img 
                  src={getImageUrl(isEditing ? editData.Image : profileData.Image)} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              </div>
              {isEditing && (
                <label className="absolute bottom-0 right-0 w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-orange-700 transition-all shadow-lg hover:scale-110">
                  <Camera className="w-5 h-5 text-white" />
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </label>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row items-center sm:items-center gap-3 mb-3">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  {profileData.First_Name} {profileData.Last_Name}
                </h2>
                <span className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                  profileData.Status === 'Active' 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-slate-100 text-slate-700'
                }`}>
                  {profileData.Status}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-4 text-slate-600">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span className="text-sm sm:text-base">{profileData.Email}</span>
                </div>
                <div className="hidden sm:block w-1 h-1 bg-slate-400 rounded-full"></div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-orange-600" />
                  <span className="text-sm sm:text-base">{profileData.Role === 'Sales_Man' ? 'Sales Man' : profileData.Role}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Personal Information Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 mb-6">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <User className="w-5 h-5 text-orange-600" />
            Personal Information
          </h3>
          
          <div className="space-y-5">
            {/* First Name */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                First Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  name="First_Name"
                  value={editData.First_Name}
                  onChange={handleChange}
                  className="sm:col-span-2 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                />
              ) : (
                <div className="sm:col-span-2 text-slate-900 font-medium">{profileData.First_Name}</div>
              )}
            </div>

            {/* Last Name */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                Last Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  name="Last_Name"
                  value={editData.Last_Name}
                  onChange={handleChange}
                  className="sm:col-span-2 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                />
              ) : (
                <div className="sm:col-span-2 text-slate-900 font-medium">{profileData.Last_Name}</div>
              )}
            </div>

            {/* Email */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                Email Address
              </label>
              <div className="sm:col-span-2 flex items-center gap-2 px-4 py-3 bg-slate-50 rounded-xl border border-slate-200">
                <Mail className="w-5 h-5 text-slate-400" />
                <span className="text-slate-900 font-medium">{profileData.Email}</span>
              </div>
            </div>

            {/* Mobile Number */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                Mobile Number
              </label>
              {isEditing ? (
                <div className="sm:col-span-2 flex items-center gap-2">
                  <Phone className="w-5 h-5 text-slate-400 absolute ml-3" />
                  <input
                    type="tel"
                    name="Mobilenumber"
                    value={editData.Mobilenumber}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                  />
                </div>
              ) : (
                <div className="sm:col-span-2 flex items-center gap-2 px-4 py-3 bg-slate-50 rounded-xl border border-slate-200">
                  <Phone className="w-5 h-5 text-slate-400" />
                  <span className="text-slate-900 font-medium">{profileData.Mobilenumber}</span>
                </div>
              )}
            </div>

            {/* Password */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                Password
              </label>
              {/* v2.5: passwords are changed securely on the Security page */}
              <div className="sm:col-span-2 flex items-center justify-between gap-2 px-4 py-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="flex items-center gap-2"><Lock className="w-5 h-5 text-slate-400" /><span className="text-slate-900 font-medium">••••••••</span></span>
                <a href="/dashboard/security" className="text-sm font-medium text-indigo-600 hover:underline">Change password</a>
              </div>
            </div>
          </div>
        </div>

        {/* Account Information Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Shield className="w-5 h-5 text-orange-600" />
            Account Information
          </h3>
          
          <div className="space-y-5">
            {/* Role */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                Role
              </label>
              <div className="sm:col-span-2 flex items-center gap-2 px-4 py-3 bg-orange-50 rounded-xl border border-orange-100">
                <Shield className="w-5 h-5 text-orange-600" />
                <span className="text-slate-900 font-medium">{profileData.Role === 'Sales_Man' ? 'Sales Man' : profileData.Role}</span>
              </div>
            </div>

            {/* Account Status */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                Account Status
              </label>
              <div className="sm:col-span-2 flex items-center gap-3 px-4 py-3 bg-green-50 rounded-xl border border-green-100">
                <div className={`w-3 h-3 rounded-full ${
                  profileData.Status === 'Active' ? 'bg-green-500' : 'bg-slate-400'
                } animate-pulse shadow-lg`}></div>
                <span className="text-slate-900 font-medium">{profileData.Status}</span>
              </div>
            </div>

            {/* Member Since */}
            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-2 sm:gap-4 sm:items-center">
              <label className="text-sm font-semibold text-slate-700">
                Member Since
              </label>
              <div className="sm:col-span-2 text-slate-900 font-medium px-4 py-3 bg-slate-50 rounded-xl border border-slate-200">
                {new Date(profileData.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}