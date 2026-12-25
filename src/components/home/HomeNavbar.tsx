"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/features/authentication/context/AuthContext";

interface HomeNavbarProps {
  isVisible?: boolean;
}

export function HomeNavbar({ isVisible = true }: HomeNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkTheme, setDarkTheme] = useState(false);
  const pathname = usePathname();
  const {
    user,
    isAuthenticated,
    isAuthenticating,
    isSigningOut,
    triggerGoogleSignIn,
    signOut,
  } = useAuth();

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleToggleTheme = () => {
    const next = !darkTheme;
    setDarkTheme(next);
    document.body.classList.toggle("dark-theme", next);
  };

  const handleLogin = () => {
    closeMobileMenu();
    void triggerGoogleSignIn(pathname || "/home");
  };

  const handleLogout = () => {
    closeMobileMenu();
    void signOut();
  };

  const isActivePath = (href: string) => pathname === href;

  return (
    <nav
      className={`home-nav ${isVisible ? "visible" : "hidden"} ${mobileMenuOpen ? "menu-open" : ""}`}
    >
      <div className="home-nav-inner">
        <Link href="/home" className="home-nav-brand" aria-label="Antlers Home">
          ANTLERS
        </Link>

        <div className="home-nav-links home-nav-links-desktop">
          <Link
            href="/home"
            className={`home-nav-link ${isActivePath("/home") ? "active" : ""}`}
          >
            <i className="fas fa-home"></i>
            <span>Home</span>
          </Link>
          <a
            href="https://blog.antlers.click/"
            target="_blank"
            rel="noopener noreferrer"
            className="home-nav-link"
          >
            <i className="fas fa-blog"></i>
            <span>Blog</span>
          </a>
          <Link href="/home#available-items" className="home-nav-link">
            <i className="fas fa-list"></i>
            <span>What We Offer</span>
          </Link>
          <Link href="/home#hero" className="home-nav-link">
            <i className="fas fa-info-circle"></i>
            <span>How It Works</span>
          </Link>
          <Link href="/home#available-items" className="home-nav-link">
            <i className="fas fa-users"></i>
            <span>Community</span>
          </Link>
          <Link
            href={isAuthenticated ? "/dashboard?intent=borrow" : "/home#available-items"}
            className="home-nav-link"
          >
            <i className="fas fa-box-open"></i>
            <span>Borrow</span>
          </Link>
          <Link href="/dashboard?intent=lend" className="home-nav-link">
            <i className="fas fa-handshake"></i>
            <span>Lend</span>
          </Link>
          <Link href="/dashboard?intent=swap" className="home-nav-link">
            <i className="fas fa-gamepad"></i>
            <span>Games</span>
          </Link>

          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className={`home-nav-link ${isActivePath("/dashboard") ? "active" : ""}`}
            >
              <i className="fas fa-gauge-high"></i>
              <span>Dashboard</span>
            </Link>
          ) : null}

          {isAuthenticated && user ? (
            <>
              <Link
                href="/dashboard"
                className="home-nav-user"
                title={user.email || user.displayName}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="home-nav-user-avatar"
                  />
                ) : (
                  <span className="home-nav-user-initial">
                    {(user.displayName || "U").charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="home-nav-user-name">{user.displayName}</span>
              </Link>
              <button
                type="button"
                className="home-nav-auth-btn"
                disabled={isSigningOut}
                onClick={handleLogout}
              >
                {isSigningOut ? "Signing out..." : "Logout"}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="home-nav-auth-btn login"
              disabled={isAuthenticating}
              onClick={handleLogin}
            >
              <i className="fas fa-sign-in-alt"></i>
              <span>{isAuthenticating ? "Signing in..." : "Login"}</span>
            </button>
          )}

          <button
            type="button"
            className="home-nav-settings"
            aria-label="Settings"
            onClick={handleToggleTheme}
          >
            <i className={`fas ${darkTheme ? "fa-moon" : "fa-sun"}`}></i>
            <i className="fas fa-cog"></i>
          </button>
        </div>

        <button
          type="button"
          className="home-nav-menu-toggle"
          aria-label="Open menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((current) => !current)}
        >
          <i className={`fas ${mobileMenuOpen ? "fa-xmark" : "fa-bars"}`}></i>
        </button>
      </div>

      <div className="home-nav-mobile-menu">
        <Link
          href="/home"
          onClick={closeMobileMenu}
          className={`home-nav-link ${isActivePath("/home") ? "active" : ""}`}
        >
          <i className="fas fa-home"></i>
          <span>Home</span>
        </Link>
        <a
          href="https://blog.antlers.click/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={closeMobileMenu}
          className="home-nav-link"
        >
          <i className="fas fa-blog"></i>
          <span>Blog</span>
        </a>
        <Link
          href="/home#available-items"
          onClick={closeMobileMenu}
          className="home-nav-link"
        >
          <i className="fas fa-list"></i>
          <span>What We Offer</span>
        </Link>
        <Link
          href="/home#hero"
          onClick={closeMobileMenu}
          className="home-nav-link"
        >
          <i className="fas fa-info-circle"></i>
          <span>How It Works</span>
        </Link>
        <Link
          href="/home#available-items"
          onClick={closeMobileMenu}
          className="home-nav-link"
        >
          <i className="fas fa-users"></i>
          <span>Community</span>
        </Link>
        <Link
          href={isAuthenticated ? "/dashboard?intent=borrow" : "/home#available-items"}
          onClick={closeMobileMenu}
          className="home-nav-link"
        >
          <i className="fas fa-box-open"></i>
          <span>Borrow</span>
        </Link>
        <Link
          href="/dashboard?intent=lend"
          onClick={closeMobileMenu}
          className="home-nav-link"
        >
          <i className="fas fa-handshake"></i>
          <span>Lend</span>
        </Link>
        <Link
          href="/dashboard?intent=swap"
          onClick={closeMobileMenu}
          className="home-nav-link"
        >
          <i className="fas fa-gamepad"></i>
          <span>Games</span>
        </Link>

        {isAuthenticated ? (
          <Link
            href="/dashboard"
            onClick={closeMobileMenu}
            className={`home-nav-link ${isActivePath("/dashboard") ? "active" : ""}`}
          >
            <i className="fas fa-gauge-high"></i>
            <span>Dashboard</span>
          </Link>
        ) : null}

        {isAuthenticated && user ? (
          <>
            <Link
              href="/dashboard"
              onClick={closeMobileMenu}
              className="home-nav-user"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="home-nav-user-avatar"
                />
              ) : (
                <span className="home-nav-user-initial">
                  {(user.displayName || "U").charAt(0).toUpperCase()}
                </span>
              )}
              <span className="home-nav-user-name">{user.displayName}</span>
            </Link>
            <button
              type="button"
              className="home-nav-auth-btn mobile-auth"
              disabled={isSigningOut}
              onClick={handleLogout}
            >
              <i className="fas fa-sign-out-alt"></i>
              <span>{isSigningOut ? "Signing out..." : "Logout"}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            className="home-nav-auth-btn login mobile-auth"
            disabled={isAuthenticating}
            onClick={handleLogin}
          >
            <i className="fas fa-sign-in-alt"></i>
            <span>{isAuthenticating ? "Signing in..." : "Login"}</span>
          </button>
        )}
      </div>
    </nav>
  );
}
