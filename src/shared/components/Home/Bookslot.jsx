// import { Link } from "react-router-dom";
import { HashLink } from "react-router-hash-link";

export default function Bookslot() {
  return (
    <div
      id="Book"
      className="flex xl:justify-center overflow-hidden scroll-mt-20  "
    >
      <div className=" w-full 2xl:w-[1910px] ">
        <div className=" 2xl:w-[1990px]   bg-[url(/Images/Bookslot/bg-overlay.jpg)] bg-center  bg-cover bg-no-repeat  ">
          <div className="relative flex flex-col lg:flex-row sm:px:14 md:px-20 lg:pr-20 xl:pr-30 xl:gap-70 gap-15 py-10   ">
            <div className="space-y-2   ">
              <div className="max-w-[auto] h-1"></div>
              <div className="flex items-center gap-0  text-[#ffffff] 2xl:ml-40  ">
                <div className="block sm:block md:block lg:block xl:hidden 2xl:hidden">
                  {" "}
                  <img
                    src="/Images/Bookslot/lable.png"
                    alt="Hammer"
                    className="h-10 w -10"
                  />
                </div>
                <span className=" text-[1.5rem] block sm:block md:block lg:block xl:hidden 2xl:hidden pl-2 2xl:ml-1 leading-[1.1] md:text-[28px] lg:-pt-8 font-medium tracking-wide ">
                  Book Your Slot ₹ 3000
                </span>
              </div>
              {/* <h2 className="text-[1.8rem]  pl-2 2xl:ml-40 leading-[1.1] md:text-[28px] font-semibold text-[#ffffff] block sm:block md:block lg:block xl:hidden 2xl:hidden">
                  Schedule Your {""}
                  <span className="text-[#3aadde] lg:mt-4">Appointment </span>
                  <br />
                  <span className="text-bold text-black ">₹999</span>
                </h2> */}
            </div>
            <div className="max-w-[auto] ml-0 xl:ml-25  2xl:ml-50 bottom-10 absolute  xl:block hidden">
              <img
                src="/Images/Bookslot/book-your-appointment.png"
                alt=""
                className=""
              />
            </div>
            <div className="flex relative xl:ml-90 ">
              <div className=" bg-white relative z-20 lg:max-w-[800px]  w-full shadow-lg ">
                <form className="w-full h-full p-8  mb-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                    <div>
                      <label className="block text-sm text-gray-700 mb-1">
                        First Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className="w-full bg-transparent border-0 border-b border-gray-300 
                     focus:border-gray-600 focus:ring-0 py-2 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-gray-700 mb-1">
                        Last Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className="w-full bg-transparent border-0 border-b border-gray-300 
                    focus:border-gray-600 focus:ring-0 py-2 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-gray-700 mb-1">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        className="w-full bg-transparent border-0 border-b border-gray-300 
                focus:border-gray-600 focus:ring-0 py-2 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-gray-700 mb-1">
                        Phone No <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        className="w-full bg-transparent border-0 border-b border-gray-300 
                     focus:border-gray-600 focus:ring-0 py-2 outline-none"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm text-gray-700 mb-1">
                        Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className="w-full bg-transparent border-0 border-b border-gray-300 
                     focus:border-gray-600 focus:ring-0 py-2 outline-none"
                      />
                    </div>
                  </div>
                  <div className="w-full mt-5">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                      <div className="w-full">
                        <label className="block text-sm text-gray-700 mb-1">
                          City <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          className="w-full bg-transparent border-0 border-b border-gray-300 
        focus:border-gray-600 focus:ring-0 py-2 outline-none"
                        />
                      </div>
                      <div className="w-full">
                        <label className="block text-sm text-gray-700 mb-1">
                          State <span className="text-red-500">*</span>
                        </label>

                        <select
                          className="w-full bg-transparent border-0 border-b border-gray-300 
      focus:border-gray-600 focus:ring-0 py-2 outline-none"
                        >
                          <option value="">Select State</option>

                          {/* Indian States */}
                          <option>Tamil Nadu</option>
                          <option>Andhra Pradesh</option>
                          <option>Arunachal Pradesh</option>
                          <option>Assam</option>
                          <option>Bihar</option>
                          <option>Chhattisgarh</option>
                          <option>Goa</option>
                          <option>Gujarat</option>
                          <option>Haryana</option>
                          <option>Himachal Pradesh</option>
                          <option>Jharkhand</option>
                          <option>Karnataka</option>
                          <option>Kerala</option>
                          <option>Madhya Pradesh</option>
                          <option>Maharashtra</option>
                          <option>Manipur</option>
                          <option>Meghalaya</option>
                          <option>Mizoram</option>
                          <option>Nagaland</option>
                          <option>Odisha</option>
                          <option>Punjab</option>
                          <option>Rajasthan</option>
                          <option>Sikkim</option>
                          <option>Telangana</option>
                          <option>Tripura</option>
                          <option>Uttar Pradesh</option>
                          <option>Uttarakhand</option>
                          <option>West Bengal</option>
                          <option>Delhi</option>
                          <option>Puducherry</option>
                          <option>Jammu & Kashmir</option>
                          <option>Ladakh</option>
                          <option>Daman & Diu</option>
                          <option>Dadra & Nagar Haveli</option>
                          <option>Chandigarh</option>
                          <option>Andaman & Nicobar Islands</option>
                          <option>Lakshadweep</option>
                        </select>
                      </div>

                      <div className="w-full">
                        <label className="block text-sm text-gray-700 mb-1">
                          Zipcode <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          className="w-full bg-transparent border-0 border-b border-gray-300 
        focus:border-gray-600 focus:ring-0 py-2 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <HashLink
                    to="/booking"
                    className="mt-8 inline-flex items-center gap-2 bg-[#3aadde] w-[150px] h-[45px] sm:w-[170px] sm:h-[50px]
                text-white px-6 py-3 rounded-lg justify-center shadow hover:opacity-90 focus:outline-none"
                  >
                    Book Now
                    <i class="fi fi-ss-arrow-right pt-1"></i>
                  </HashLink>
                </form>
              </div>
              <div
                className="absolute -right-5 -top-4  w-[234px] lg:h-[550px] h-[105%]  
             bg-gradient-to-r from-[#299AD2] to-[#263579]
             "
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
