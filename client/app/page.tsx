import PublicNav from '@/app/components/home/PublicNav'
import HeroSection from '@/app/components/home/HeroSection'
import SectionDivider from '@/app/components/home/SectionDivider'
import CreativityFormsSection from '@/app/components/home/CreativityFormsSection'
import FeaturedCreativesSection from '@/app/components/home/FeaturedCreativesSection'
import WhatYouCanDoSection from '@/app/components/home/WhatYouCanDoSection'
import RolesSection from '@/app/components/home/RolesSection'
import CtaBanner from '@/app/components/home/CtaBanner'
import StorySection from '@/app/components/home/StorySection'
import ContactSection from '@/app/components/home/ContactSection'
import Footer from '@/app/components/home/Footer'


export default function HomePage() {
return (
<main className="flex w-full flex-col items-center">  
    <PublicNav />
    <HeroSection />

    <SectionDivider />
    <CreativityFormsSection />

    <SectionDivider />
    <FeaturedCreativesSection />

    <SectionDivider />
    <WhatYouCanDoSection />

    <SectionDivider />
    <RolesSection />

    <CtaBanner />

    <StorySection />

    <SectionDivider />
    <ContactSection />

    <Footer />

</main>
)
}
