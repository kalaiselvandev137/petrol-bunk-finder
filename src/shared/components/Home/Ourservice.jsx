import React, { useEffect, useRef, useState } from "react";
// import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { HashLink } from "react-router-hash-link";

const FALLBACK = [
  {
    id: 1,
    number: "01",
    titleLine1: "Contract",
    titleLine2: "Disputes",
    description:
      "We help businesses and individuals resolve contract disputes quickly through effective mediation, ensuring clarity, compliance, and mutually beneficial solutions that restore professional relationships.",
    image: "/Images/Ourservice/contract-disputes.png",
  },
  {
    id: 2,
    number: "02",
    titleLine1: "Partnership or",
    titleLine2: "Shareholder Disputes",
    description:
      "Our mediation services address partnership and shareholder conflicts by promoting transparent communication and creating balanced resolutions that support long-term organizational stability.",
    image: "/Images/Ourservice/Partnership-or-shareholder-disputes .png",
  },
  {
    id: 3,
    number: "03",
    titleLine1: "Employment",
    titleLine2: "Disputes",
    description:
      "We resolve employment disputes through fair, confidential mediation, addressing workplace conflicts, termination issues, discrimination, and policy violations to maintain healthy employer-employee relationships.",
    image: "/Images/Ourservice/Employment-disputes.png",
  },
  {
    id: 4,
    number: "04",
    titleLine1: "Family",
    titleLine2: "Disputes",
    description:
      "We resolve family disputes through calm, confidential mediation, helping address issues around relationships, property, responsibilities, and communication to achieve fair, cooperative, and lasting solutions for everyone involved.",
    image: "/Images/Ourservice/Family-disputes.png",
  },
  {
    id: 5,
    number: "05",
    titleLine1: "Intellectual Property",
    titleLine2: "Disputes",
    description:
      "We mediate intellectual property conflicts involving trademarks, copyrights, patents, and creative ownership, ensuring swift, cost-effective, and confidential settlements that safeguard your innovative rights.",
    image: "/Images/Ourservice/Intellectual-property-disputes.png",
  },
  {
    id: 6,
    number: "06",
    titleLine1: "Real Estate",
    titleLine2: "Disputes",
    description:
      "We mediate real estate conflicts involving property boundaries, lease disputes, and ownership issues, ensuring swift, cost-effective, and confidential settlements that protect your property rights.",
    image: "/Images/Ourservice/Real-estate-disputes.png",
  },
];

export default function Ourservice() {
  const [items] = useState(FALLBACK);
  const [loading, setLoading] = useState(true);
  const [err] = useState("");
  const railRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, []);

  const scrollByAmount = (px) => {
    const rail = railRef.current;
    if (!rail) return;

    if (px) {
      rail.scrollBy({ left: px, behavior: "smooth" });
      return;
    }

    const first = rail.querySelector("[data-card]");
    const step = first ? first.offsetWidth : Math.floor(rail.clientWidth * 0.8);

    rail.scrollBy({ left: step, behavior: "smooth" });
  };

  return (
    <section className="relative bg-[#0D1934] overflow-hidden ">
      <div className="mx-auto max-w-[1700px] px-4 sm:px-6 lg:px-22 py-6 sm:py-10 md:py-10 lg:py-10 xl:py-10 2xl:py-14">
        <div className="flex items-center gap-2 mb-4">
          <img
            src="/Images/Ourservice/lable.png"
            alt="gavel"
            className="h-10 w-10  text-[#3aadde]"
          />
          <h3 className="text-gray-300 font-medium">Our Service</h3>
        </div>

        <h2 className="text-left text-white text-2xl sm:text-3xl lg:text-4xl font-semibold leading-tight">
          We're Providing Peaceful Solutions
          <br className="hidden sm:block" />
          for <span className="text-[#39addd]">Every Dispute</span>
        </h2>

        <div className="relative mt-5">
          <button
            onClick={() => scrollByAmount(-1)}
            aria-label="Scroll left"
            className="
  absolute -left-4 sm:-left-6 md:-left-7 lg:-left-10 xl:-left-21 2xl:-left-29
  top-2/3 sm:top-1/2 md:top-1/2 lg:top-1/2 xl:top-1/2 2xl:top-1/2 -translate-y-1/2
  flex items-center justify-center
  h-16 w-16 sm:h-16 sm:w-16 md:h-20 md:w-20
  bg-[#39addd] rounded-full shadow-lg z-20
  transition-all duration-200
  hover:scale-[1.05] active:scale-[0.95]
  focus:outline-none focus:ring-2 focus:ring-white/60
"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            onClick={() => scrollByAmount(1)}
            aria-label="Scroll right"
            className="
  absolute -right-4 sm:-right-6 md:-right-8 lg:-right-10 xl:-right-21  2xl:-right-29
  top-2/3 sm:top-1/2 md:top-1/2 lg:top-1/2 xl:top-1/2 2xl:top-1/2 -translate-y-1/2
  flex items-center justify-center
  h-16 w-16 sm:h-16 sm:w-16 md:h-20 md:w-20
  bg-[#39addd] rounded-full shadow-lg z-20
  transition-all duration-200
  hover:scale-[1.05] active:scale-[0.95]
  focus:outline-none focus:ring-2 focus:ring-white/60
"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
          <div
            ref={railRef}
            className="
              flex overflow-x-auto scroll-smooth
              snap-x snap-mandatory
              py-4 -mx-2
              [&::-webkit-scrollbar]:hidden
            "
            aria-label="Services carousel"
          >
            {items.map((it) => (
              <article
                key={it.id}
                data-card
                className="
                  snap-start
                  flex-shrink-0
                  w-full
                  sm:w-1/2
                  lg:w-1/3
                  2xl:w-1/4
                  px-2
                  cursor-pointer
                "
                // onClick={() => it.URL && nav(it.URL)}
              >
                <div
                  className="
                    h-full
                    bg-white text-black
                    p-5 rounded-md shadow-sm
                    transition-transform hover:-translate-y-1
                    hover:bg-[#eeeff0] hover:shadow-md
                  "
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg 2xl:text-2xl font-semibold leading-tight">
                      {loading ? (
                        <span className="inline-block h-5 w-32 animate-pulse bg-gray-200 rounded" />
                      ) : (
                        <>
                          {it.titleLine1} <br /> {it.titleLine2}
                        </>
                      )}
                    </h3>

                    <span className="text-gray-500 text-lg font-semibold flex-shrink-0">
                      {loading ? (
                        <span className="inline-block h-5 w-10 animate-pulse bg-gray-200 rounded" />
                      ) : (
                        it.number
                      )}
                    </span>
                  </div>

                  <div className="my-3 h-px w-full bg-black/10" />

                  <p className="text-md 2xl:text-md leading-6 text-black/80 min-h-[72px] text-justify">
                    {loading ? (
                      <span className="inline-block h-16 w-full animate-pulse bg-gray-200 rounded" />
                    ) : (
                      it.description
                    )}
                  </p>

                  <div className="mt-4 w-full overflow-hidden rounded-md bg-gray-100">
                    {loading ? (
                      <div className="h-full w-full animate-pulse bg-gray-200" />
                    ) : (
                      <img
                        src={it.image}
                        alt={`${it.titleLine1} ${it.titleLine2}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    )}
                  </div>

                  <HashLink
                   to={"/#Book"}
                    className="mt-4 py-3 px-4 inline-flex items-center justify-center gap-x-2
             w-full text-sm font-medium rounded-lg border border-blue-500"
                  >
                    Book Now
                  </HashLink>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
