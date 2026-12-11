

export default function Footer() {
  return (
    <footer className="relative text-[white] bg-black ">
      <div className="relative z-20">
        <div>
          <div className="h-px w-full bg-gray-300"></div>

          {/* <div className="relative z-30 bg-[#ffffff] max-w-7xl text-gray-800 rounded-b-lg mx-auto px-4 sm:px-8 overflow-hidden">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="bg-[ #3aadde] px-4 sm:px-6 py-6 sm:py-8 md:py-6 rounded-b-lg"> */}
                {/* <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full gap-4"> */}
                  {/* Make text wrap & avoid container stretching */}
                  {/* <p className="text-[black] text-8xl  font-semibold break-words">
                    Book Now
                  </p> */}

                  {/* CTA Button */}
                  {/* <button className="px-10 py-3 text-white rounded-lg bg-[#004f87] font-medium whitespace-nowrap">
                    Book Appointment
                  </button> */}
                {/* </div> */}
              {/* </div>
            </div>
          </div> */}

          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-black/70 z-10" />
          <div className="relative z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24 grid grid-cols-1 md:grid-cols-12 lg:grid-cols-12 gap-8">
            <div className="md:col-span-4">
              <div className="flex items-center space-x-1 -mt-8 mb-6 ml-5">
                <a
                  className="sm:order-1 -ml-6 md:flex items-center "
                  href="/"
                >
                  <img
                    src="/Images/Footer/bridge-to-resolve-logo-white-varient.svg"
                    alt="Bridge To Resolve"
                    className="h-20 w-auto"
                  />
                </a>
              </div>

              <p className="text-sm text-gray-200/90 leading-relaxed mb-8 ml-3  max-w-[420px]">
                At Our Bridge to Resolve, we help individuals and organizations
                settle disputes peacefully through certified mediators — saving
                time, cost, and stress.
              </p>

              <div className="flex gap-3 ml-2 items-center">
                <button
                  aria-label="instagram"
                  className="w-10 h-10 rounded-full border border-white/30 flex items-center justify-center bg-transparent cursor-pointer"
                >
                  <img src="/Images/Footer/instagram.png" alt="" />
                </button>
                <button
                  aria-label="facebook"
                  className="w-10 h-10 rounded-full border border-white/30 flex items-center justify-center  cursor-pointer"
                >
                  <img src="/Images/Footer/facebook.png" alt="" />
                </button>
                <button
                  aria-label="youtube"
                  className="w-10 h-10 rounded-full border border-white/30 flex items-center justify-center  cursor-pointer"
                >
                  <img src="/Images/Footer/whatsapp.png" alt="" />
                </button>
              </div>
            </div>

            <div className="md:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-8 ">
              <div>
                <h4 className="flex items-center gap-3 text-lg font-semibold mb-4">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2L12 22" stroke="#3aadde" strokeWidth="1.4" />
                  </svg>
                  Quick Links
                </h4>
                <ul className="text-sm space-y-3 px-8 text-gray-200">
                  <li>
                    <a href="/">Home</a>
                  </li>
                  <li>
                    <a href="/AboutPage">About Us</a>
                  </li>
                  <li>
                    <a href="/OurservicePage">Our Services</a>
                  </li>
                  <li>
                    <a href="/ContactPage">Contact Us</a>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="flex items-center gap-3 text-lg font-semibold mb-4">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2L12 22" stroke="#3aadde" strokeWidth="1.4" />
                  </svg>
                  Our Services
                </h4>
                <ul className="text-sm space-y-3 px-8 text-gray-200">
                  <li>
                    <a href="/first">Matrimonial Disputes</a>{" "}
                  </li>
                  <li>
                    <a href=""> Property Disputes</a>
                  </li>
                  <li>
                    <a href=""> Labor Disputes</a>
                  </li>
                  <li>
                    <a href=""> Corporate Disputes</a>
                  </li>
                  <li>
                    <a href=""> POSH</a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="md:col-span-3 flex items-start md:justify-end">
              <div className="w-full overflow-x-hidden">
                <div>
                  <h4 className="flex items-center gap-3 text-lg font-semibold mb-4">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 2L12 22"
                        stroke="#3aadde"
                        strokeWidth="1.4"
                      />
                    </svg>
                    Useful Links
                  </h4>
                  <ul className="text-sm space-y-3 px-8 text-gray-200">
                    <li>
                      <a href="/privacy">Privacy Policy</a>{" "}
                    </li>
                    <li>
                      <a href="/terms"> Terms and Conditions</a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <div className="relative -mt-10 z-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div className="border-t border-white/20" />
              <div className="py-4 text-center text-sm text-gray-200">
                Copyright &copy; 2025 All rights reserved. Developed by{" "}
                <a
                  href="https://www.madrodigital.com/"
                  className="text-[#3aadde]"
                >
                  Madro Digital
                </a>
              </div>
            </div>
          </div>

          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed right-4 xl:right-15 bottom-4 sm:bottom-6 w-12 h-12 rounded-full bg-white flex items-center justify-center text-gray-800 shadow-lg z-50 ring-4 ring-[#3aadde]/60"
            aria-label="scroll to top"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M6 15l6-6 6 6" stroke="#3aadde" strokeWidth="1.6" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  );
}

