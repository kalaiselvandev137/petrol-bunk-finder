// // Backend URL comes from the frontend .env (VITE_API_URL).
// // Falls back to localhost for development.
// export default function apiendpoint() {
//   return import.meta.env.VITE_API_URL || "http://localhost:5000";
// }




export default function apiendpoint() {
  // var url = "http://13.233.167.35:5000";
  var url = "https://api.fuelpay.in";
  // var url="http://localhost:5000";
  // var url = "http://192.168.1.16:5000";

  return url;
}
