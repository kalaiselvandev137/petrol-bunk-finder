import React from "react";

export default function OurProcess({
  markerSize = 40,
}) {
  const steps = [
    { id: 1, title: "Agree to Mediate", body: "Bridge To Resolve begins by helping parties willingly choose mediation. Both sides agree to participate respectfully, share their concerns, and work together toward a peaceful, cost-effective, and confidential resolution without litigation.", },
    { id: 2, title: "Gather Points of View", body: "Bridge To Resolve listens carefully to each party’s story, concerns, and expectations. Understanding all viewpoints helps reduce misunderstandings, builds trust, and creates the foundation needed for productive discussions and effective conflict resolution." },
    { id: 3, title: "Focus on Interests", body: "Instead of focusing on blame, Bridge To Resolve guides parties to identify their real needs, priorities, and goals. This interest-based approach encourages cooperation and supports long-term, relationship-friendly solutions." },
    { id: 4, title: "Create Win-Win Options", body: "Bridge To Resolve helps both sides generate fair, creative, and flexible ideas that benefit everyone involved. These win-win options promote collaboration, reduce tension, and increase the chances of reaching a lasting agreement." },
    { id: 5, title: "Evaluate Options", body: "Bridge To Resolve reviews all possible solutions with the parties, examining fairness, practicality, and future impact. This step ensures decisions are well-informed, balanced, and capable of preventing future disputes." },
    { id: 6, title: "Create an Agreement", body: "Bridge To Resolve finalizes the process by preparing a clear, mutually agreed-upon settlement. This written agreement outlines each party’s responsibilities and ensures a peaceful, long-term resolution that both sides can confidently follow." },
  ];

  return (
    <section
      className="relative w-full overflow-hidden bg-[#0E2436] text-white"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-center  bg-no-repeat opacity-50 mix-blend-luminosity">
          <img src="/Images/Ourprocess/Handshake.jpg" alt="" 
          className="hidden lg:block"
          />
        </div>
      </div>

      <div className="relative mx-auto max-w-[1800px] px-6 md:px-8 py-8">
        <div className="grid gap-10 md:grid-cols-2 items-start">
          <div className="max-w-[720px]">
            <div className="mb-2 inline-flex items-center gap-2 text-sm text-white">
              <img src="/Images/Ourprocess/lable.png" alt="" className="h-10 w-10"/>
              <span className="font-medium">Our Process</span>
            </div>

            <h2 id="our-process-heading" className="text-[24px] md:text-4xl font-semibold leading-tight">
              How We Help You <span className="text-[#39addd]">Resolve Disputes</span>{" "}
              <span className="text-[#39addd]">Peacefully</span>
            </h2>

            <p className="mt-4 text-sm md:text-base text-white/90 max-w-[600px] text-justify">
              We guide parties through a calm, structured mediation process — listening, building options, and arriving at agreements that preserve relationships and reduce the need for litigation.
            </p>

            <button className="mt-5 inline-flex items-center justify-center rounded-lg w-[150px] h-[45px] sm:w-[170px] sm:h-[50px] bg-[#39addd] px-5 py-2.5 text-sm font-medium text-[#0E2436] shadow-md hover:translate-y-px hover:shadow-lg">
              Read More
            </button>
            <img className="mt-15  w-auto hidden md:block ml-10 md:ml-8 lg:ml-10 xl:ml-0 2xl:ml-0 item-center rounded "
             src="/Images/Ourprocess/mediation-process.png" alt="" />
          </div>
          <div className="relative">
            <div className="relative mx-auto max-w-[900px]">
              
              <div className="hidden md:block absolute left-12 top-0 bottom-0 w-px bg-white/30" />

              <div className="flex flex-col gap-6">
                {steps.map((s) => (
                  <div key={s.id} className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6">
                   
                    <div className="hidden md:flex w-20 md:w-24 flex-shrink-0  justify-center">
                      <div
                        className="grid place-items-center rounded-full bg-white text-[#0E2436] font-semibold shadow-lg ring-2 ring-white/80"
                        style={{ width: markerSize, height: markerSize }}
                        aria-hidden="true"
                      >
                        {s.id}
                      </div>
                    </div>                   
                    <article className="group relative w-full border border-white/20 bg-white/95 p-4 md:p-6 rounded-sm shadow-[0_10px_30px_-10px_rgba(0,0,0,0.35)] hover:bg-[#39addd] hover:border-[#39addd] hover:shadow-xl  transition-all duration-300">
                      <div className="md:hidden absolute left-2 top-3">
                        <div
                          className=" hidden md:block grid place-items-center rounded-full  bg-white text-[#0E2436] font-semibold shadow-lg ring-1 ring-white/80"
                          style={{ width: markerSize * 0.9, height: markerSize * 0.9 }}
                          aria-hidden="true"
                        >
                          {s.id}
                        </div>
                      </div>

                      <header className="mb-3 flex items-center gap-3 pl-0 md:pl-1">
                        <ScaleIcon className="h-5 w-9 text-[#C7954A] group-hover:brightness-0 group-hover:invert" />
                        <h3 className="text-lg md:text-xl font-semibold text-black group-hover:text-white ">{s.title}</h3>
                      </header>

                      <p  className="text-sm text-justify md:text-base text-neutral-800 leading-6 group-hover:text-white/90">
                        {s.body}
                      </p>
                      <div className="md:hidden h-6" />
                    </article>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ScaleIcon({ className = "" }) {
  return (
    <img
      className= {className}
      src="/Images/Ourprocess/process.png "
      alt="scales of justice"
    />
  );
}
