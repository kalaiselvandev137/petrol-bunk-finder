// import Ourprocess from "../shared/components/Aboutpage/Ourprocess";

import Herosection from "../shared/components/Aboutpage/Herosection";
import React from 'react'
import Ourteam from "../shared/components/Aboutpage/Ourteam";
import Whychoose from "../shared/components/Aboutpage/Whychoose";
import Calltoaction from "../shared/components/Aboutpage/Calltoaction";
export default function AboutPage() {
    return(
        <>
        <Herosection/>
        <Whychoose/>    
        <Ourteam/>
        <Calltoaction/>
        </>
    )
}