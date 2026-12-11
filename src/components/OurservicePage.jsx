import Ourservice from "../shared/components/OurServices/OurServices";
import Herosection from "../shared/components/OurServices/Herosection";
import Testimonial from "../shared/components/OurServices/Testimonial";
import BookSlot from "../shared/components/OurServices/BookSlot";

export default function OurservicePage(){
    return(
        <>
        <Herosection/>
        <Ourservice/>
        <BookSlot/>
        <Testimonial/>
        </>
    );
}