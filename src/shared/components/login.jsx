// // import React, { useState } from 'react';
// // import { Scale, Lock, Mail, Building2 } from 'lucide-react';

// // export default function Login({ handleSubmit, handleChange, formData }) {
// //   return (
// //     <div className="min-h-screen  flex items-center justify-center p-4">
// //       <div className="w-full max-w-md">
// //         {/* Logo Section */}
// //         <div className="text-center mb-8">
// //           {/* Company Logo Container */}
// //           <div className="mb-6">
// //             <div className="w-40 h-40 mx-auto bg-white rounded-2xl shadow-2xl flex items-center justify-center border-4 border-amber-500 transform hover:scale-105 transition-transform duration-300">
// //               <div className="text-center">
// //                 <img src="/logo.png" alt="" />

// //               </div>
// //             </div>
// //           </div>
          
// //           {/* Company Name and Tagline */}
// //           <h1 className="text-4xl font-bold text-black mb-3 tracking-tight">
// //             Employee Portal
// //           </h1>
// //           <p className="text-black text-base font-medium">
// //             Track Your Work, Elevate Your Performance
// //           </p>
// //         </div>

// //         {/* Login Card */}
// //         <div className="bg-white rounded-3xl shadow-2xl p-10 border-2 border-indigo-100">
// //           <div className="mb-6 text-center">
// //             <h2 className="text-2xl font-bold text-slate-800">Welcome Back</h2>
// //             <p className="text-slate-500 text-sm mt-1">Sign in to access your dashboard</p>
// //           </div>

// //           <div className="space-y-5">
// //             {/* Email Field */}
// //             <div>
// //               <label 
// //                 htmlFor="Email" 
// //                 className="block text-sm font-bold text-slate-700 mb-2"
// //               >
// //                 Email Address
// //               </label>
// //               <div className="relative">
// //                 <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
// //                   <Mail className="h-5 w-5 text-indigo-400" />
// //                 </div>
// //                 <input
// //                   type="email"
// //                   id="Email"
// //                   name="Email"
// //                   value={formData.Email}
// //                   onChange={handleChange}
// //                   className="block w-full pl-12 pr-4 py-3.5 border-2 border-slate-300 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all duration-200"
// //                   placeholder="employee@petromoney.com"
// //                 />
// //               </div>
// //             </div>

// //             {/* Password Field */}
// //             <div>
// //               <label 
// //                 htmlFor="Password" 
// //                 className="block text-sm font-bold text-slate-700 mb-2"
// //               >
// //                 Password
// //               </label>
// //               <div className="relative">
// //                 <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
// //                   <Lock className="h-5 w-5 text-indigo-400" />
// //                 </div>
// //                 <input
// //                   type="password"
// //                   id="Password"
// //                   name="Password"
// //                   value={formData.Password}
// //                   onChange={handleChange}
// //                   className="block w-full pl-12 pr-4 py-3.5 border-2 border-slate-300 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all duration-200"
// //                   placeholder="Enter your secure password"
// //                 />
// //               </div>
// //             </div>

// //             {/* Remember Me and Forgot Password */}
// //             <div className="flex items-center justify-between pt-2">
// //               {/* <div className="flex items-center">
// //                 <input
// //                   id="remember"
// //                   name="remember"
// //                   type="checkbox"
// //                   className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-400 rounded cursor-pointer"
// //                 />
// //                 <label htmlFor="remember" className="ml-2 block text-sm font-medium text-slate-600 cursor-pointer">
// //                   Keep me signed in
// //                 </label>
// //               </div> */}
// //               {/* <div className="text-sm">
// //                 <button 
// //                   type="button"
// //                   className="font-semibold text-indigo-600 hover:text-indigo-800 transition-colors duration-200"
// //                 >
// //                   Forgot Password?
// //                 </button>
// //               </div> */}
// //             </div>

// //             {/* Submit Button */}
// //             <button
// //               type="button"
// //               onClick={handleSubmit}
// //               className="w-full flex justify-center py-4 px-4 border-0 rounded-xl shadow-lg text-base font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-4 focus:ring-indigo-300 transition-all duration-200 "
// //             >
// //               Sign In to Dashboard
// //             </button>
// //           </div>

// //           {/* Divider */}
// //           <div className="mt-8 relative">
// //             <div className="absolute inset-0 flex items-center">
// //               <div className="w-full border-t border-slate-300"></div>
// //             </div>
// //             <div className="relative flex justify-center text-sm">
// //               <span className="px-4 bg-white text-slate-500 font-medium">Need Help?</span>
// //             </div>
// //           </div>

// //           {/* Footer Links */}
// //           <div className="mt-6 text-center space-y-2">
// //             <button 
// //               type="button"
// //               className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors duration-200"
// //             >
// //               📞 Contact IT Support
// //             </button>
// //             <p className="text-xs text-slate-400">
// //               Available Monday - Friday, 9:00 AM - 6:00 PM
// //             </p>
// //           </div>
// //         </div>

// //         {/* Bottom Text */}
// //         <div className="mt-8 text-center">
// //           <p className="text-sm text-indigo-200">
// //             © {new Date().getFullYear()} Petromoney Corporation. All rights reserved.
// //           </p>
// //           <p className="text-xs text-indigo-300 mt-2">
// //             Secure • Reliable • Professional
// //           </p>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // }


// import React, { useState } from 'react';
// import { Mail, Lock, Shield, ChevronRight } from 'lucide-react';

// export default function Login({ handleSubmit, handleChange, formData }) {
//   const [focusedField, setFocusedField] = useState('');

//   return (
//     <div className="min-h-screen bg-slate-50 flex">
//       {/* Left Side - Branding Panel */}
//       <div className="hidden lg:flex lg:w-1/2 bg-slate-900 p-12 flex-col justify-between relative overflow-hidden">
//         {/* Decorative Elements */}
//         <div className="absolute top-0 right-0 w-96 h-96 bg-orange-900 rounded-full opacity-10 -mr-48 -mt-48"></div>
//         <div className="absolute bottom-0 left-0 w-80 h-80 bg-green-900 rounded-full opacity-10 -ml-40 -mb-40"></div>
        
//         <div className="relative z-10">
//           <div className="flex items-center space-x-3 mb-16">
//             <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center p-2">
//               <img src="/logo.png" alt="Petromoney" className="w-full h-full object-contain" />
//             </div>
//             <div>
//               <h1 className="text-2xl font-bold text-white">Petromoney</h1>
//               <p className="text-sm text-slate-400">Innovations Pvt Ltd</p>
//             </div>
//           </div>
          
//           <div className="space-y-8">
//             <h2 className="text-4xl font-bold text-white leading-tight">
//               Streamline Your<br />Work Management
//             </h2>
//             <p className="text-lg text-slate-300 leading-relaxed max-w-md">
//               Access your employee dashboard to track tasks, monitor performance, and collaborate with your team effectively.
//             </p>
//           </div>
//         </div>

//         <div className="relative z-10">
//           <div className="border-t border-slate-700 pt-6">
//             <p className="text-sm text-slate-400">
//               Trusted by professionals worldwide
//             </p>
//             <div className="flex items-center space-x-6 mt-4">
//               <div className="text-center">
//                 <p className="text-2xl font-bold text-white">5,000+</p>
//                 <p className="text-xs text-slate-400">Active Users</p>
//               </div>
//               <div className="w-px h-12 bg-slate-700"></div>
//               <div className="text-center">
//                 <p className="text-2xl font-bold text-white">99.9%</p>
//                 <p className="text-xs text-slate-400">Uptime</p>
//               </div>
//               <div className="w-px h-12 bg-slate-700"></div>
//               <div className="text-center">
//                 <p className="text-2xl font-bold text-white">24/7</p>
//                 <p className="text-xs text-slate-400">Support</p>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Right Side - Login Form */}
//       <div className="flex-1 flex items-center justify-center p-8">
//         <div className="w-full max-w-md">
//           {/* Mobile Logo */}
//           <div className="lg:hidden flex items-center justify-center space-x-3 mb-12">
//             <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center p-2 shadow-lg">
//               <img src="/logo.png" alt="Petromoney" className="w-full h-full object-contain" />
//             </div>
//             <div>
//               <h1 className="text-2xl font-bold text-slate-900">Petromoney</h1>
//               <p className="text-sm text-slate-600">Innovations Pvt Ltd</p>
//             </div>
//           </div>

//           {/* Login Card */}
//           <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-10">
//             <div className="mb-8">
//               <h2 className="text-3xl font-bold text-slate-900 mb-2">Sign In</h2>
//               <p className="text-slate-600">Enter your credentials to access your account</p>
//             </div>

//             <div className="space-y-6">
//               {/* Email Field */}
//               <div>
//                 <label 
//                   htmlFor="Email" 
//                   className="block text-sm font-semibold text-slate-700 mb-2"
//                 >
//                   Email Address
//                 </label>
//                 <div className="relative">
//                   <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
//                     <Mail className={`h-5 w-5 transition-colors ${focusedField === 'email' ? 'text-orange-600' : 'text-slate-400'}`} />
//                   </div>
//                   <input
//                     type="email"
//                     id="Email"
//                     name="Email"
//                     value={formData.Email}
//                     onChange={handleChange}
//                     onFocus={() => setFocusedField('email')}
//                     onBlur={() => setFocusedField('')}
//                     className="block w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition-all duration-200"
//                     placeholder="employee@petromoney.com"
//                   />
//                 </div>
//               </div>

//               {/* Password Field */}
//               <div>
//                 <div className="flex items-center justify-between mb-2">
//                   <label 
//                     htmlFor="Password" 
//                     className="block text-sm font-semibold text-slate-700"
//                   >
//                     Password
//                   </label>
//                   <button 
//                     type="button"
//                     className="text-sm font-medium text-orange-600 hover:text-orange-700 transition-colors"
//                   >
//                     Forgot?
//                   </button>
//                 </div>
//                 <div className="relative">
//                   <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
//                     <Lock className={`h-5 w-5 transition-colors ${focusedField === 'password' ? 'text-orange-600' : 'text-slate-400'}`} />
//                   </div>
//                   <input
//                     type="password"
//                     id="Password"
//                     name="Password"
//                     value={formData.Password}
//                     onChange={handleChange}
//                     onFocus={() => setFocusedField('password')}
//                     onBlur={() => setFocusedField('')}
//                     className="block w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition-all duration-200"
//                     placeholder="Enter your password"
//                   />
//                 </div>
//               </div>

//               {/* Remember Me */}
//               <div className="flex items-center">
//                 <input
//                   id="remember"
//                   name="remember"
//                   type="checkbox"
//                   className="h-4 w-4 text-orange-600 focus:ring-2 focus:ring-orange-500 border-slate-300 rounded"
//                 />
//                 <label htmlFor="remember" className="ml-2 block text-sm text-slate-700">
//                   Keep me signed in for 30 days
//                 </label>
//               </div>

//               {/* Submit Button */}
//               <button
//                 type="button"
//                 onClick={handleSubmit}
//                 className="w-full group flex items-center justify-center py-4 px-6 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl focus:outline-none focus:ring-4 focus:ring-orange-200 transition-all duration-200 shadow-lg shadow-orange-600/20"
//               >
//                 <span>Sign In to Dashboard</span>
//                 <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
//               </button>
//             </div>

//             {/* Help Section */}
//             <div className="mt-8 pt-6 border-t border-slate-200">
//               <p className="text-sm text-slate-600 text-center">
//                 Need assistance? 
//                 <button className="ml-1 font-semibold text-orange-600 hover:text-orange-700 transition-colors">
//                   Contact IT Support
//                 </button>
//               </p>
//             </div>
//           </div>

//           {/* Footer */}
//           <div className="mt-8 text-center">
//             <p className="text-sm text-slate-500">
//               © {new Date().getFullYear()} Petromoney Corporation. All rights reserved.
//             </p>
//             <div className="flex items-center justify-center space-x-4 mt-3 text-xs text-slate-400">
//               <span>Privacy Policy</span>
//               <span>•</span>
//               <span>Terms of Service</span>
//               <span>•</span>
//               <span>Security</span>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

{/* Footer */}
       import React, { useState } from 'react';
import { Mail, Lock, Shield, ChevronRight } from 'lucide-react';
import ForgotPasswordModal from './ForgotPasswordModal';

export default function Login({ handleSubmit, handleChange, formData }) {
  const [focusedField, setFocusedField] = useState('');
  const [showForgot, setShowForgot] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Left Side - Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 p-12 flex-col justify-between relative overflow-hidden">
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-900 rounded-full opacity-10 -mr-48 -mt-48"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-green-900 rounded-full opacity-10 -ml-40 -mb-40"></div>
        
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-16">
            <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center p-2">
              <img src="/logo.png" alt="Petromoney" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Petromoney Innovations</h1>
              <p className="text-sm text-slate-400">Pvt Ltd</p>
            </div>
          </div>
          
          <div className="space-y-8">
            <h2 className="text-4xl font-bold text-white leading-tight">
              Streamline Your<br />Work Management
            </h2>
            <p className="text-lg text-slate-300 leading-relaxed max-w-md">
              Access your employee dashboard to track tasks, monitor performance, and collaborate with your team effectively.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          {/* <div className="space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <p className="text-slate-300 text-sm">Real-time task tracking and updates</p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <p className="text-slate-300 text-sm">Comprehensive performance analytics</p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <p className="text-slate-300 text-sm">Seamless team collaboration tools</p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <p className="text-slate-300 text-sm">Automated reporting and insights</p>
            </div>
          </div> */}
          
          <div className="pt-6 border-t border-slate-700">
            <p className="text-xs text-slate-500 italic">
              "Petromoney Innovations has transformed how we manage our workforce and drive productivity across all departments."
            </p>
            <p className="text-sm text-slate-400 mt-2 font-medium">— Operations Team</p>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-3 mb-12">
            <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center p-2 shadow-lg">
              <img src="/logo.png" alt="Petromoney" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Petromoney</h1>
              <p className="text-sm text-slate-600">Innovations Pvt Ltd</p>
            </div>
          </div>

          {/* Login Card */}
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-10">
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Sign In</h2>
              <p className="text-slate-600">Enter your credentials to access your account</p>
            </div>

            <div className="space-y-6">
              {/* Email Field */}
              <div>
                <label 
                  htmlFor="Email" 
                  className="block text-sm font-semibold text-slate-700 mb-2"
                >
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className={`h-5 w-5 transition-colors ${focusedField === 'email' ? 'text-orange-600' : 'text-slate-400'}`} />
                  </div>
                  <input
                    type="email"
                    id="Email"
                    name="Email"
                    value={formData.Email}
                    onChange={handleChange}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField('')}
                    className="block w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition-all duration-200"
                    placeholder="employee@petromoney.com"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label 
                    htmlFor="Password" 
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <button 
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="text-sm font-medium text-orange-600 hover:text-orange-700 transition-colors"
                  >
                    Forgot?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className={`h-5 w-5 transition-colors ${focusedField === 'password' ? 'text-orange-600' : 'text-slate-400'}`} />
                  </div>
                  <input
                    type="password"
                    id="Password"
                    name="Password"
                    value={formData.Password}
                    onChange={handleChange}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField('')}
                    className="block w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white transition-all duration-200"
                    placeholder="Enter your password"
                  />
                </div>
              </div>

              {/* Remember Me */}
              {/* <div className="flex items-center">
                <input
                  id="remember"
                  name="remember"
                  type="checkbox"
                  className="h-4 w-4 text-orange-600 focus:ring-2 focus:ring-orange-500 border-slate-300 rounded"
                />
                <label htmlFor="remember" className="ml-2 block text-sm text-slate-700">
                  Keep me signed in for 30 days
                </label>
              </div> */}

              {/* Submit Button */}
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full group flex items-center justify-center py-4 px-6 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl focus:outline-none focus:ring-4 focus:ring-orange-200 transition-all duration-200 shadow-lg shadow-orange-600/20"
              >
                <span>Sign In to Dashboard</span>
                <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* Help Section */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <p className="text-sm text-slate-600 text-center">
                Need assistance? 
                <button className="ml-1 font-semibold text-orange-600 hover:text-orange-700 transition-colors">
                  Contact IT Support
                </button>
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className="text-sm text-slate-500">
              © {new Date().getFullYear()} Petromoney Corporation. All rights reserved.
            </p>
            <div className="flex items-center justify-center space-x-4 mt-3 text-xs text-slate-400">
              <span>Privacy Policy</span>
              <span>•</span>
              <span>Terms of Service</span>
              <span>•</span>
              <span>Security</span>
            </div>
          </div>
        </div>
      </div>
      <ForgotPasswordModal open={showForgot} onClose={() => setShowForgot(false)} defaultEmail={formData?.Email || ''} />
    </div>
  );
}