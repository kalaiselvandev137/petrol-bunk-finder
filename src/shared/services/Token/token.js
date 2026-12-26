const tokenkey="Petromoney";
const gettoken=()=>{
    const token=localStorage.getItem(tokenkey);
    return token;
}
// Every session ends at 12 AM India time: a token issued on an earlier day is stale.
const istDay=(ms)=>new Date(ms+5.5*3600*1000).toISOString().slice(0,10);
const isStale=()=>{
  try{
    const {iat}=JSON.parse(window.atob(gettoken().split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
    return istDay(iat*1000)<istDay(Date.now());
  }catch{
    return false;
  }
}
const isLoggedIn=()=>{
  if(gettoken()&&isStale()) removetoken();
  return gettoken()?true:false;
}
const settoken=(token)=>{
  return localStorage.setItem(tokenkey,token);
}
const getuserdetails = () => {
    var token = gettoken();
   
    if (gettoken() != null) {
        try{
          var userData = JSON.parse(window.atob(token.split(".")[1]));
          return userData;
       } catch (error) {
        console.error('Error decoding token:', error);
        return null;
      }
    } else {
      return null;
    }
  };
const removetoken=()=>{
   return localStorage.removeItem(tokenkey);
}
export {isStale,gettoken,isLoggedIn,settoken,getuserdetails,removetoken};