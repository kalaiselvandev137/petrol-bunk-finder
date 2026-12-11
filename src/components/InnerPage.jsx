import Services from "../shared/components/Inner/Services";
import HeroSection from "../shared/components/Inner/HeroSection";
import AboutService from "../shared/components/Inner/AboutService";
import CalltoAction from "../shared/components/Inner/CalltoAction";

export default function InnerPage(){
    return(
        <>
        <HeroSection/>
        <AboutService/>
        <Services/>
        <CalltoAction/>
        </>
    );
}