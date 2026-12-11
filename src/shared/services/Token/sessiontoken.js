export const getSessionToken = () => {
return localStorage.getItem('customerSessionToken');
};


export const setSessionToken = (token) => {
  localStorage.setItem('customerSessionToken', token);
};


export const clearSession = () => {
  localStorage.removeItem('customerSessionToken');
};
