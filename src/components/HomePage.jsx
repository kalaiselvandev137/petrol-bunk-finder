
import Ourservice from '../shared/components/Home/Ourservice'
import Aboutus from '../shared/components/Home/Aboutus'
import Herosection from '../shared/components/Home/Herosection'
import React, { useEffect } from 'react'
// import Testimonials from '../shared/components/Home/Testimonials'
// import Ourprocess from '../shared/components/Home/Ourprocess'
import Bookslot from '../shared/components/Home/Bookslot'
import { useLocation } from 'react-router-dom'

export default function HomePage() {
const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [hash]);

  return (
   <>
   <Herosection/>
   <Aboutus/>
   <Ourservice/>
   {/* <Testimonials/> */}
   {/* <Ourprocess/> */}
   <Bookslot/>
   </>
  )
}
