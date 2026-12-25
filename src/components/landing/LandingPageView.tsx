"use client";

import { useEffect } from "react";
import Link from "next/link";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { TypedText } from "@/components/landing/TypedText";
import "@/styles/landing-page.css";

const TYPED_STRINGS = [
  "Borrowing items.",
  "Lending items.",
  "Donating items.",
];

export function LandingPageView() {
  useEffect(() => {
    document.body.classList.add("landing-no-scroll");
    return () => document.body.classList.remove("landing-no-scroll");
  }, []);

  return (
    <>
      <LandingNavbar />

      <section className="home-bg section h-100vh" id="home">
        <div className="bg-overlay"></div>
        <div className="container z-index">
          <div className="row justify-content-center">
            <div className="col-lg-12">
              <div className="text-white text-center landing-hero-content">
                <h4>Antlers - Community Sharing Platform</h4>
                <h1 className="header_title mb-0 mt-3">
                  A Platform for{" "}
                  <span
                    className="element fw-bold"
                    data-elements="Borrowing items.,Lending items.,Donating items."
                  >
                    <TypedText
                      strings={TYPED_STRINGS}
                      typeSpeed={100}
                      backDelay={3000}
                      loop
                    />
                  </span>
                </h1>
                <ul className="social_home list-unstyled text-center pt-4">
                  <li className="list-inline-item">
                    <a
                      href="https://blog.antlers.click/"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Antlers Blog"
                    >
                      <i className="mdi mdi-newspaper"></i>
                    </a>
                  </li>
                  <li className="list-inline-item">
                    <a href="#" aria-label="WhatsApp">
                      <i className="mdi mdi-whatsapp"></i>
                    </a>
                  </li>
                  <li className="list-inline-item">
                    <a href="#" aria-label="Instagram">
                      <i className="mdi mdi-instagram"></i>
                    </a>
                  </li>
                </ul>

                <div className="header_btn">
                  <Link
                    href="/home"
                    className="btn btn-outline-custom btn-rounded mt-4"
                  >
                    Where Everything Begins. Click here to Start!
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="scroll_down">
          <Link href="/home" className="scroll" aria-label="Explore Antlers">
            <span className="scroll-box">
              <span className="scroll-dot"></span>
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
