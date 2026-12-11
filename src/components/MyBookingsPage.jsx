// import React, { useState, useEffect, useCallback } from 'react';
// import { apiResendOTP, apiSendOTP, apiVerifyOTP, apiGetMyBookings, hasActiveSession } from '../shared/services/apibooking/apibooking';
// import { clearSession } from '../shared/services/Token/sessiontoken';
// import PageHeader from '../shared/components/mybookings/PageHeader';
// import EmailStep from '../shared/components/mybookings/EmailStep';
// import OTPStep from '../shared/components/mybookings/OTPStep';
// import BookingsListView from '../shared/components/mybookings/BookingsListView';
// import BookingDetailModal from '../shared/components/mybookings/BookingDetailModal';
// import LoadingScreen from '../shared/components/mybookings/LoadingScreen';
// import { InvoiceModal } from '../shared/components/mybookings/InvoiceModal';

// export default function MyBookingsPage() {
//   const [step, setStep] = useState('email');
//   const [email, setEmail] = useState('');
//   const [otp, setOtp] = useState('');
//   const [bookings, setBookings] = useState([]);
//   const [customer, setCustomer] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const [success, setSuccess] = useState('');
//   const [selectedBooking, setSelectedBooking] = useState(null);
//   const [resendLoading, setResendLoading] = useState(false);
//   const [showInvoice, setShowInvoice] = useState(null);
//   let isMounted = true;

//   const loadBookingsFromSession = useCallback(async () => {
//     if (hasActiveSession()) {
//       setLoading(true);
//       try {
//         const result = await apiGetMyBookings();
//         setBookings(result.bookings || []);
//         setCustomer(result.customer);
//         setEmail(result.customer?.email || '');
//         setStep('bookings');
//       } catch (err) {
//         console.error('Failed to load bookings:', err);
//         clearSession();
//         setStep('email');
//       } finally {
//         setLoading(false);
//       }
//     }
//   }, []);

//   useEffect(() => {
//     if (isMounted) {
//       loadBookingsFromSession();
//     }
    
//     return () => {
//       isMounted = false;
//     };
//   }, [loadBookingsFromSession]);

//   const handleSendOTP = async () => {
//     // if (!email || !email.includes('..')) {
//     //   setError('Please enter a valid email address');
//     //   return;
//     // }

//     setError('');
//     setSuccess('');
//     setLoading(true);

//     try {
//       const result = await apiSendOTP(email);
//       setSuccess(result.message || 'OTP sent to your email!');
//       setStep('otp');
//     } catch (err) {
//       setError(err.message || 'Failed to send OTP');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleVerifyOTP = async () => {
//     if (otp.length !== 6) {
//       setError('Please enter a valid 6-digit OTP');
//       return;
//     }

//     setError('');
//     setLoading(true);

//     try {
//       const result = await apiVerifyOTP(email, otp);
//       setBookings(result.bookings || []);
//       setCustomer(result.customer);
//       setSuccess('Email verified successfully!');
//       setStep('bookings');
//     } catch (err) {
//       setError(err.message || 'Invalid OTP');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleResendOTP = async () => {
//     setResendLoading(true);
//     setError('');

//     try {
//       await apiResendOTP(email);
//       setSuccess('New OTP sent to your email!');
//       setOtp('');
//     } catch (err) {
//       setError(err.message || 'Failed to resend OTP');
//     } finally {
//       setResendLoading(false);
//     }
//   };

//   const handleDownloadInvoice = (booking) => {
//   setShowInvoice(booking);
// };

//   const handleLogout = () => {
//     clearSession();
//     setStep('email');
//     setEmail('');
//     setOtp('');
//     setBookings([]);
//     setCustomer(null);
//     setError('');
//     setSuccess('');
//     setSelectedBooking(null);
//   };

//   if (loading && step === 'email' && hasActiveSession()) {
//     return <LoadingScreen />;
//   }

//   return (
//     <div className="min-h-screen bg-gray-50 py-12 px-4">
//       <div className="max-w-6xl mx-auto">
//         <PageHeader />

//         {step === 'email' && (
//           <EmailStep
//             email={email}
//             setEmail={setEmail}
//             loading={loading}
//             error={error}
//             success={success}
//             setError={setError}
//             onSendOTP={handleSendOTP}
//           />
//         )}

//         {step === 'otp' && (
//           <OTPStep
//             email={email}
//             otp={otp}
//             setOtp={setOtp}
//             loading={loading}
//             error={error}
//             success={success}
//             setError={setError}
//             resendLoading={resendLoading}
//             onVerifyOTP={handleVerifyOTP}
//             onResendOTP={handleResendOTP}
//             onLogout={handleLogout}
//           />
//         )}

//         {step === 'bookings' && (
//           <BookingsListView
//             email={email}
//             bookings={bookings}
//             onLogout={handleLogout}
//             onSelectBooking={setSelectedBooking}
//             handleDownloadInvoice={handleDownloadInvoice}
//           />
//         )}

//         {selectedBooking && (
//           <BookingDetailModal
//             booking={selectedBooking}
//             onClose={() => setSelectedBooking(null)}
//           />
//         )}
// {showInvoice && (
//   <InvoiceModal 
//     booking={showInvoice} 
//     customer={customer}
//     onClose={() => setShowInvoice(null)} 
//   />
// )}
        
//       </div>
//     </div>
//   );
// }


import React, { useState, useEffect, useCallback } from 'react';
import { apiResendOTP, apiSendOTP, apiVerifyOTP, apiGetMyBookings, hasActiveSession } from '../shared/services/apibooking/apibooking';
import { clearSession } from '../shared/services/Token/sessiontoken';
import PageHeader from '../shared/components/mybookings/PageHeader';
import EmailStep from '../shared/components/mybookings/EmailStep';
import OTPStep from '../shared/components/mybookings/OTPStep';
import BookingsListView from '../shared/components/mybookings/BookingsListView';
import BookingDetailModal from '../shared/components/mybookings/BookingDetailModal';
import LoadingScreen from '../shared/components/mybookings/LoadingScreen';
import { InvoiceModal } from '../shared/components/mybookings/InvoiceModal';

export default function MyBookingsPage() {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [bookings, setBookings] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [showInvoice, setShowInvoice] = useState(null);
  let isMounted = true;

  const loadBookingsFromSession = useCallback(async () => {
    if (hasActiveSession()) {
      setLoading(true);
      try {
        const result = await apiGetMyBookings();
        setBookings(result.bookings || []);
        setCustomer(result.customer);
        setEmail(result.customer?.email || '');
        setStep('bookings');
      } catch (err) {
        console.error('Failed to load bookings:', err);
        clearSession();
        setStep('email');
      } finally {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      loadBookingsFromSession();
    }
    
    return () => {
      isMounted = false;
    };
  }, [loadBookingsFromSession]);

  const handleSendOTP = async () => {
    // if (!email || !email.includes('..')) {
    //   setError('Please enter a valid email address');
    //   return;
    // }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const result = await apiSendOTP(email);
      if (result.message === 'No bookings found for this email') {
        setError('No bookings found for this email. Please check your email address or contact support.');
        setLoading(false);
        return;
      }
      
      if (result.message === 'Email is required' || result.message === 'Failed to send OTP') {
        setError(result.message);
        setLoading(false);
        return;
      }
      if (result.message === 'OTP sent successfully') {
        setSuccess(result.message + (result.bookingsCount ? ` (${result.bookingsCount} booking${result.bookingsCount > 1 ? 's' : ''} found)` : ''));
        setStep('otp');
      } else {
        setError(result.message || 'Failed to send OTP');
      }
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const result = await apiVerifyOTP(email, otp);
      if (result.message === 'Invalid OTP. Please try again.' || 
          result.message === 'Invalid OTP format. Must be 6 digits.' ||
          result.message === 'OTP has expired. Please request a new one.' ||
          result.message === 'Verification record not found' ||
          result.message === 'Email and OTP required' ||
          result.message === 'Verification failed') {
        setError(result.message);
        setLoading(false);
        return;
      }
      if (result.message === 'Verified successfully' && result.sessionToken) {
        setBookings(result.bookings || []);
        setCustomer(result.customer);
        setSuccess('Email verified successfully!');
        setStep('bookings');
      } else {
        setError(result.message || 'Verification failed. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResendLoading(true);
    setError('');

    try {
      const result = await apiResendOTP(email);
      if (result.message === 'No bookings found for this email') {
        setError('No bookings found for this email. Please go back and verify your email address.');
        setResendLoading(false);
        return;
      }
      
      if (result.message === 'OTP sent successfully') {
        setSuccess('New OTP sent to your email!');
        setOtp('');
      } else {
        setError(result.message || 'Failed to resend OTP');
      }
    } catch (err) {
      setError(err.message || 'Failed to resend OTP');
    } finally {
      setResendLoading(false);
    }
  };

  const handleDownloadInvoice = (booking) => {
    setShowInvoice(booking);
  };

  const handleLogout = () => {
    clearSession();
    setStep('email');
    setEmail('');
    setOtp('');
    setBookings([]);
    setCustomer(null);
    setError('');
    setSuccess('');
    setSelectedBooking(null);
  };

  if (loading && step === 'email' && hasActiveSession()) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <PageHeader />

        {step === 'email' && (
          <EmailStep
            email={email}
            setEmail={setEmail}
            loading={loading}
            error={error}
            success={success}
            setError={setError}
            onSendOTP={handleSendOTP}
          />
        )}

        {step === 'otp' && (
          <OTPStep
            email={email}
            otp={otp}
            setOtp={setOtp}
            loading={loading}
            error={error}
            success={success}
            setError={setError}
            resendLoading={resendLoading}
            onVerifyOTP={handleVerifyOTP}
            onResendOTP={handleResendOTP}
            onLogout={handleLogout}
          />
        )}

        {step === 'bookings' && (
          <BookingsListView
            email={email}
            bookings={bookings}
            onLogout={handleLogout}
            onSelectBooking={setSelectedBooking}
            handleDownloadInvoice={handleDownloadInvoice}
          />
        )}

        {selectedBooking && (
          <BookingDetailModal
            booking={selectedBooking}
            onClose={() => setSelectedBooking(null)}
          />
        )}

        {showInvoice && (
          <InvoiceModal 
            booking={showInvoice} 
            customer={customer}
            onClose={() => setShowInvoice(null)} 
          />
        )}
        
      </div>
    </div>
  );
}