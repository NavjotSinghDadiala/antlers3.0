"use client";

import Link from "next/link";

export function HomeHero({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section className="hero-section" id="hero">
      <div className="hero-shapes" aria-hidden="true">
        <div className="coffee-bean coffee-bean-1"></div>
        <div className="coffee-bean coffee-bean-2"></div>
        <div className="coffee-bean coffee-bean-3"></div>
        <div className="coffee-bean coffee-bean-4"></div>
      </div>

      <div className="hero-content">
        <h1 className="display-1 text-white mb-4 animate-pop-in">
          Discover <span className="text-accent">Antlers</span>
        </h1>
        <p className="lead text-white mb-5 animate-pop-in">
          The community driven sharing platform
        </p>

        <div className="d-flex justify-content-center flex-wrap gap-3">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="btn btn-primary btn-lg rounded-pill px-4 py-2 shadow-sm"
            >
              <i className="fas fa-columns me-2"></i>Go to Dashboard
            </Link>
          ) : null}

          <a
            href="#available-items"
            className="btn btn-outline-light btn-lg rounded-pill px-4 py-2"
          >
            <i className="fas fa-info-circle me-2"></i>What We Offer
          </a>
          <a
            href="#available-items"
            className="btn btn-outline-light btn-lg rounded-pill px-4 py-2"
          >
            <i className="fas fa-question-circle me-2"></i>How It Works
          </a>
        </div>
      </div>

      <div className="hero-scroll-indicator">
        <a href="#available-items" className="text-white">
          <div className="scroll-icon">
            <i className="fas fa-chevron-down"></i>
          </div>
          <span>Explore Items</span>
        </a>
      </div>
    </section>
  );
}
