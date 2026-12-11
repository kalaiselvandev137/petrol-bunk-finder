import { Navigate } from "react-router-dom";
import { isLoggedIn, getuserdetails } from "../../services/Token/token";

// v2.0: any logged-in user may enter; what they see is decided by their
// role's permissions (see RequirePermission). allowedRoles still works if passed.
const Protected = ({ children, allowedRoles }) => {
  if (!isLoggedIn() || !getuserdetails()) {
    return <Navigate to="/" replace />;
  }
  if (allowedRoles?.length) {
    const u = getuserdetails();
    const ok = allowedRoles.includes(u?.Role) || allowedRoles.includes(u?.RoleKey);
    if (!ok) return <Navigate to="/" replace />;
  }
  return children;
};

export default Protected;
