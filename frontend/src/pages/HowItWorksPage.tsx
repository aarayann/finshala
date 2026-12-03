// Public "How it works" page (also a section of the landing page).
import { useRef } from "react";
import Navbar from "@/components/Navbar";
import { useScrollAnimations } from "@/hooks/useScrollAnimations";
import Footer from "@/components/Footer";
import { HowItWorks, ProfileTimeline } from "@/components/landing/HowItWorks";

export default function HowItWorksPage() {
  const root = useRef<HTMLDivElement>(null);
  useScrollAnimations(root);
  return (
    <div ref={root} className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
        <HowItWorks />
        <ProfileTimeline />
      </main>
      <Footer />
    </div>
  );
}
