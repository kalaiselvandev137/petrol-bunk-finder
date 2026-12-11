import React from "react";
import { BrowserRouter,  Route, Routes } from "react-router-dom";
import Main from "../core/Main";
import LoginPage from "../components/LoginPage";
import Protected from "../shared/components/AuthGuard/Protected";
import AdminRouter from "../admin/adminrouter/AdminRouter";
import ClientPortal from "../admin/v2/work/ClientPortal";



import ScrollToTop from "./ScrolltoTop";


export default function AppRouter() {
  return (
    <>
      <BrowserRouter>
        <ScrollToTop />

        <Routes>
          <Route element={<Main />}>
            <Route path="/" element={<LoginPage />} />

            {/* <Route path="/" element={<HomePage />} /> */}


           
          </Route>
          {/* v2.6: client portal (separate read-only login) */}
          <Route path="/client" element={<ClientPortal />} />
          <Route
            path="/dashboard/*"
            element={
              <Protected>
                <AdminRouter />
              </Protected>
            }
          />
        </Routes>
      </BrowserRouter>
    </>
  );
}
