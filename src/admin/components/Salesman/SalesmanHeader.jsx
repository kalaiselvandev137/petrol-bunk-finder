import { getuserdetails, removetoken } from "../../../shared/services/Token/token";
import { useNavigate } from "react-router-dom";

export default function SalesmanHeader() {
  const navigate = useNavigate();

  // Get Name from token
  const userName = getuserdetails()?.Name || "Sales Man";

  // Logout
  const logout = () => {
    removetoken();
    navigate("/");
  };

  return (
    <header className="flex justify-between items-center ">
      <h1 className="text-xl text-black font-bold">Welcome, {userName}</h1>

      <button
        onClick={logout}
        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
      >
        Logout
      </button>
    </header>
  );
}
