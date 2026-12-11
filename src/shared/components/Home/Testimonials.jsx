import React, { useEffect, useMemo, useState } from "react";
const FALLBACK = [
  {
    id: "1",
    image: "/Images/testimonials/priyasharma2.jpg",
    quote:
      "After months of emotional stress and miscommunication, mediation helped us find common ground without going through lengthy court battles. I now truly believe mediation is the best path to resolution.",
    name: "Priya Sharma",
  },
  {
    id: "2",
    image: "/Images/testimonials/priyasharma.jpg",
    quote:
      "As an HR professional, I was looking for a fair way to handle a workplace harassment case. The mediation team’s expertise ensured both parties were heard respectfully, and the issue was resolved with legal compliance and empathy.",
    name: "Priya Sharma",
  },
  {
    id: "3",
    image: "/Images/testimonials/priyasharma2.jpg",
    quote:
      "After months of emotional stress and miscommunication, mediation helped us find common ground without going through lengthy court battles. I now truly believe mediation is the best path to resolution.",
    name: "Priya Sharma",
  },
  {
    id: "4",
    image: "/Images/testimonials/priyasharma.jpg",
    quote:
      "As an HR professional, I was looking for a fair way to handle a workplace harassment case. The mediation team’s expertise ensured both parties were heard respectfully, and the issue was resolved with legal compliance and empathy.",
    name: "Priya Sharma",
  },
];

/** Validate incoming API items */
function isValidItem(item) {
  return (
    item &&
    typeof item === "object" &&
    typeof item.image === "string" &&
    typeof item.quote === "string" &&
    typeof item.name === "string"
  );
}

export default function Testimonials() {
  const [items, setItems] = useState(FALLBACK);
  const [start, setStart] = useState(0); // first visible index
  const [pairKey, setPairKey] = useState(0); // for re-triggering animation
  const [direction, setDirection] = useState("next"); // "next" | "prev"

  useEffect(() => {
    let isMounted = true;
    const ac = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/testimonials", { signal: ac.signal });
        if (!res.ok) throw new Error("Failed to fetch testimonials");
        const data = await res.json();
        const arr = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : [];
        const cleaned = arr
          .filter(isValidItem)
          .map((t, i) => ({
            id: t.id ?? String(i + 1),
            image: t.image,
            quote: t.quote,
            name: t.name,
          }));
        if (isMounted && cleaned.length > 0) setItems(cleaned);
      } catch {
     
      }
    })();

    return () => {
      isMounted = false;
      ac.abort();
    };
  }, []);

 
  const visible = useMemo(() => {
    const n = items.length;
    if (n === 0) return [];
    if (n === 1) return [items[0], items[0]];
    return [items[start % n], items[(start + 1) % n]];
  }, [items, start]);


  const step = 1;

  const handlePrev = () => {
    setDirection("prev");
    const n = items.length || 1;
    setStart((s) => (s - step + n) % n);
    setPairKey((k) => k + 1);
  };

  const handleNext = () => {
    setDirection("next");
    const n = items.length || 1;
    setStart((s) => (s + step) % n);
    setPairKey((k) => k + 1);
  };

  const canNavigate = items.length >= 2;

  return (
    <section className="w-full bg-white">
      <div className="mx-auto max-w-[1800px] px-4 sm:px-6 lg:px-20 py-10 lg:py-20">
      
        <div className="relative z-0 flex items-center justify-between gap-4 ml-20">
          <div className="flex items-center gap-3 text-[18px] font-medium text-neutral-800">
            <img src="/Images/testimonials/hammer.svg" alt="" />
            <span className="tracking-tight">Client Testimonials</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              aria-label="Previous"
              onClick={handlePrev}
              disabled={!canNavigate}
              className="
                z-10 h-10 w-10 sm:h-12 sm:w-12 rounded-full border border-neutral-300
                flex items-center justify-center transition
                hover:bg-[#C7954A] hover:border-[#C7954A] hover:text-white
                disabled:opacity-50 disabled:cursor-not-allowed
                focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#C7954A]
              "
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 sm:h-6 sm:w-6"
                aria-hidden="true"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              aria-label="Next"
              onClick={handleNext}
              disabled={!canNavigate}
              className="
                z-10 h-10 w-10 sm:h-12 sm:w-12 rounded-full border border-neutral-300
                flex items-center justify-center transition
                hover:bg-[#C7954A] hover:border-[#C7954A] hover:text-white
                disabled:opacity-50 disabled:cursor-not-allowed
                focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#C7954A]
              "
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 sm:h-6 sm:w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>

     
        <h2 className="mt-6 ml-20 text-[32px] sm:text-[32px] lg:text-[40px] leading-tight font-medium tracking-tight text-neutral-900">
          Stories of Successful Resolutions <span className="text-neutral-900">–</span>{" "}
          <span className="text-[#C7954A]">Real</span> <br />
          <span className="text-neutral-900">Experiences, Real Trust</span>
        </h2>

       
        <div
          key={`pair-${pairKey}`}
          className={`
            mt-8 sm:mt-10 lg:mt-12 ml-0 lg:ml-20
            grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10
            will-change-transform
            ${direction === "next" ? "animate-slideLeft" : "animate-slideRight"}
          `}
        >
          {visible.map((item, i) => {
           
            const positionKey = (start + i) % Math.max(1, items.length);
            return (
              <article
                key={`pos-${positionKey}`}
                className="
                  grid grid-cols-1 sm:grid-cols-5 border border-[#C7954A]
                  w-full lg:w-[726px] h-auto lg:h-[332px] overflow-hidden
                  transition-transform duration-300 hover:-translate-y-1
                "
              >
                
                <div className="relative sm:col-span-2 h-56 sm:h-auto">
                  <img
                    src={item.image}
                    alt="Testimonial illustration"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <span className="absolute top-2 left-2 rounded bg-black/70 text-white text-xs px-2 py-0.5">
                    #{positionKey + 1}
                  </span>
                </div>

               
                <div className="sm:col-span-3 p-5 sm:p-6 lg:p-8 overflow-hidden">
                  <div className="text-[#C7954A] text-3xl sm:text-4xl">“</div>
                  <p className="mt-3 text-[15px] sm:text-[16px] leading-7 sm:leading-8 text-neutral-700">
                    {item.quote}
                  </p>
                  <p className="mt-5 sm:mt-6 font-medium text-neutral-900 text-base sm:text-lg">
                    ~ {item.name}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>

   
      <style>{`
        @keyframes slideLeft {
          from { opacity: 0; transform: translateX(60px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideRight {
          from { opacity: 0; transform: translateX(-60px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        .animate-slideLeft { animation: slideLeft 400ms ease-out both; }
        .animate-slideRight { animation: slideRight 400ms ease-out both; }

        /* Respect reduced motion */
        @media (prefers-reduced-motion: reduce) {
          .animate-slideLeft, .animate-slideRight { animation: none !important; }
        }
      `}</style>
    </section>
  );
}
