"use client";

import { useState } from "react";
import Link from "next/link";

export function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="navbar navbar-expand-lg fixed-top custom-nav">
      <div className="container">
        <Link className="navbar-brand logo" href="/">
          <img
            src="/assets/Antlers_logo.png"
            alt="Antlers Logo"
            style={{
              height: "60px",
              width: "auto",
              display: "inline-block",
              verticalAlign: "middle",
              marginRight: "12px",
            }}
          />
          <span
            style={{
              verticalAlign: "middle",
              fontWeight: 700,
              letterSpacing: "1px",
            }}
          >
            ANTLERS
          </span>
        </Link>

        <button
          className="navbar-toggler landing-nav-toggle"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <i className="mdi mdi-menu"></i>
        </button>

        <ul
          className={`navbar-nav ms-auto landing-nav-menu ${menuOpen ? "open" : ""}`}
        >
          <li className="nav-item active">
            <Link
              href="/home"
              className="nav-link"
              onClick={() => setMenuOpen(false)}
            >
              Home
            </Link>
          </li>
          <li className="nav-item">
            <a
              href="mailto:dadialanavjotsingh@gmail.com"
              className="nav-link"
              onClick={() => setMenuOpen(false)}
            >
              Contact
            </a>
          </li>
        </ul>
      </div>
    </nav>
  );
}
