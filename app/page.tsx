"use client";

import Header from "@/components/Header";
import Hero from "@/components/Hero";
import NegotiationSection from "@/components/NegotiationSection";
import Footer from "@/components/Footer";
import { WalletProvider } from "@/lib/WalletContext";

export default function Home() {
  return (
    <WalletProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <Header />
        <main>
          <Hero />
          <NegotiationSection />
        </main>
        <Footer />
      </div>
    </WalletProvider>
  );
}

