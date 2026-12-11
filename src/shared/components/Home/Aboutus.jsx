import React from "react";
// import { Link } from "react-router-dom";
import { HashLink } from "react-router-hash-link";

export default function Aboutus() {
  return (
    <div className="sm:pb-10 md:pb-8 lg:py-8 xl:py-10 2xl:py-14 overflow-x-hidden bg-[#D9D9D97A]">
      <div
        className="
          mx-auto w-full max-w-[1600px] h-auto
          px-4 sm:px-6 lg:px-8
          overflow-hidden
        "
      >
        <div className="w-full flex flex-col xl:flex-row xl:items-stretch xl:justify-between xl:gap-x-12">
          <div className="relative z-10 w-full  sm:mt-4 md:mt-6 lg:mt-2 2xl:mt-0">
            <img
              src="/Images/Aboutus/home-page-about-section.png"
              alt="still-life-with-scales-justice"
              className="w-full object-cover hidden sm:block rounded-md"
            />
          </div>

          <div
            className="
              mt-6 lg:mt-8 xl:mt-0 2xl:mt-0
              w-full lg:w-[100%]
              bg-white
              p-2 sm:p-6 
              box-border
            "
          >
            <div className="w-full border-2 rounded-md border-[#39addd] h-full">
              <div className="pt-[16px] pl-[12px] flex items-center">
                <i className="fa-solid fa-users text-xl text-[#3aadde]"></i>
                <h3 className="inline pl-[6px] font-medium">About Us</h3>
              </div>

              <div className="px-[16px] pb-[1px] mt-2">
                <h2 className="text-[24px] sm:text-[32px] lg:text-[35px] leading-tight font-semibold text-black">
                  Your Trusted Mediation &amp;
                  <span className="bg-gradient-to-r from-[#39addd] to-[#39addd] bg-clip-text text-transparent">
                    {" "}
                    Legal{" "}
                  </span>
                  <br className="hidden sm:block" />
                  <span className="bg-gradient-to-r from-[#39addd] to-[#39addd] bg-clip-text text-transparent">
                    Resolution Experts
                  </span>
                </h2>

                <p className="mt-2 text-[14px] sm:text-[15px] leading-7 text-black/80 max-w-full text-justify">
                  At Bridge To Resolve, we create a collaborative environment
                  where every voice is heard and respected. Our professional
                  mediation services facilitate open and effective dialogue,
                  helping parties reach mutually acceptable agreements without
                  the stress of litigation. By promoting cooperation and clear
                  communication, we guide individuals and businesses toward
                  practical, cost-effective resolutions. Our goal is to reduce
                  time, expenses, and conflict, allowing organizations to stay
                  focused on their core operations while maintaining strong,
                  positive relationships through peaceful dispute resolution.
                </p>

                <div className="mt-5">
                  <p className="text-[15px] font-semibold text-black/90">
                    Highlights:
                  </p>

                  <div className="mt-3 grid gap-3 sm:gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                        <i class="fi fi-sr-hands-together text-[#3aadde] text-2xl pt-2"></i>
                      </span>
                      <p className="text-black/85 text-sm sm:text-[15px]">
                        <span className="font-medium">
                          Collaborative & Mediation Environment
                        </span>
                      </p>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                        <i class="fi fi-ss-investment text-[#3aadde] text-2xl "></i>
                      </span>
                      <p className="text-black/85 text-sm sm:text-[15px]">
                        <span className="font-medium">
                          Cost-Effective Dispute Resolution
                        </span>
                      </p>
                    </div>

                    <div className="flex items-start gap-3 sm:col-span-2">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                        <i class="fi fi-sr-hr-person text-[#3aadde] text-2xl  "></i>
                      </span>
                      <p className="text-black/85 text-sm sm:text-[15px]">
                        <span className="font-medium">
                          Business Relationship Support
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <HashLink
                  to="#Book"
                  className="
                    bg-[#39addd] text-white
                    inline-flex items-center justify-center
                    mt-4 px-7 py-3 mb-4 rounded-lg
                    hover:opacity-90 transition-all
                    w-[150px] h-[45px] sm:w-[170px] sm:h-[50px]
                  "
                >
                  Book Now
                </HashLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
