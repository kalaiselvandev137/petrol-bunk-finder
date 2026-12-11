import { ClipboardClock, MousePointerClick } from "lucide-react";
import React from "react";

import { HashLink } from "react-router-hash-link";

export default function HeroSection() {
  return (
    <section
      className=" 
       min-h-[calc(100vh-10px)]
       pt-20  2xl:pt-20     
        text-white
        bg-cover bg-center
        bg-[url(/Images/HeroImages/bg.jpg)]
      "
    >
      <div
        className="

          mx-auto 
          w-full max-w-7xl 
          px-4 sm:px-6 lg:px-4
          pt-10 sm:pt-16 lg:pt-12 
          pb-10 sm:pb-12 lg:pb-10
          flex flex-col justify-between
        "
      >
        <div className="max-w-4xl mt-10">
          <h1
            className="
               text-white 
               text-[1.7rem] sm:text-4xl md:text-5xl
               lg:text-7xl xl:text-7xl 2xl:text-7xl
             "
          >
            Resolve Disputes with <br /> Certified Mediation Experts
          </h1>
          {/* <h1
            className="
              font-semibold 
              leading-tight
              text-3xl sm:text-4xl md:text-5xl lg:text-6xl
            "
          >    
            Resolve Disputes with
            <br className="hidden sm:block" /> Certified Mediation
            <br className="hidden md:block" /> Experts
          </h1> */}

          <p className="mt-5 2xl:mt-10 text-md sm:text-base md:text-lg xl:text-xl text-gray-200 max-w-xl">
            Mediation is rapidly emerging in India as an effective ADR method,
            restoring social harmony and gaining prominence under the Mediation
            Act 2023 for faster, peaceful dispute resolution.
          </p>

          <div className="mt-7">
            <HashLink
             to = "#Book"
              className="
              bg-[#39addd] text-white
              inline-flex items-center justify-center
               px-7 py-3 rounded-lg hover:opacity-90
              w-[170px] h-[49px] sm:w-[170px] sm:h-[50px] flex flex-row gap-2
            "
            >
              Book Now
              <MousePointerClick className="h-7 w-7" />
            </HashLink>
          </div>
        </div>
        <div
          className="
            mt-15 sm:mt-8 lg:mt-26
            border-t border-white/20
            pt-2 sm:pt-8
          "
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
            <div className="flex items-start gap-3">
              <div className="">
                <i class="fa-solid fa-calendar-check text-[#3aadde] text-xl "></i>
              </div>
              <div>
                <p className="text-md font-semibold sm:text-[20px]">
                  Book Your Mediation Appointment
                </p>
                <p className="mt-1 text-sm sm:text-[16px] text-gray-200/80">
                  Schedule a session at your convenience with certified
                  mediators.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div>
                <i class="fa-solid fa-user-graduate text-[#3aadde] text-xl"></i>
              </div>
              <div>
                <p className="text-md font-semibold sm:text-[20px]">
                  Get Expert Legal Guidance
                </p>
                <p className="mt-1 text-sm sm:text-[16px] text-gray-200/80">
                  Understand your options clearly before taking any legal step.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div>
                <i class="fa-solid fa-shield-halved text-[#3aadde] text-xl"></i>
              </div>
              <div>
                <p className="text-md font-semibold sm:text-[20px]">
                  Trusted ADR Service Provider
                </p>
                <p className="mt-1 text-sm sm:text-[16px] text-gray-200/80">
                  Neutral, confidential, and compliant with ADR regulations.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

