"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CategoryFilter } from "@/components/home/CategoryFilter";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { ItemCard } from "@/components/home/ItemCard";
import { demoItems } from "@/data/demo-items";
import { useAuth } from "@/features/authentication/context/AuthContext";
import "@/styles/home-page.css";

export function HomePageView() {
  const { isAuthenticated } = useAuth();
  const [activeCategory, setActiveCategory] = useState("all");
  const [isNavbarVisible, setIsNavbarVisible] = useState(true);

  const items = useMemo(() => {
    if (activeCategory === "all") return demoItems;
    return demoItems.filter(
      (item) => item.category.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [activeCategory]);

  useEffect(() => {
    const clickListeners: Array<{ el: Element; handler: EventListener }> = [];
    let lastScrollY = window.scrollY;
    let hideTimeoutId: number | undefined;

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      const handler: EventListener = (e) => {
        const targetId = (anchor as HTMLAnchorElement).getAttribute("href");
        if (!targetId || targetId === "#") return;
        const targetElement = document.querySelector(targetId);
        if (!targetElement) return;
        e.preventDefault();

        window.scrollTo({
          top: (targetElement as HTMLElement).offsetTop - 80,
          behavior: "smooth",
        });
      };
      anchor.addEventListener("click", handler);
      clickListeners.push({ el: anchor, handler });
    });

    const mouseMoveHandler = (e: MouseEvent) => {
      if (window.innerWidth <= 768) return;
      const mouseX = e.clientX / window.innerWidth - 0.5;
      const mouseY = e.clientY / window.innerHeight - 0.5;

      document.querySelectorAll(".coffee-bean").forEach((bean, index) => {
        const depth = 0.05 + index * 0.02;
        const rotateBase = index % 2 === 0 ? 45 : 55;
        (bean as HTMLElement).style.transform =
          `translateX(${mouseX * 50 * depth}px) translateY(${mouseY * 50 * depth}px) rotate(${rotateBase + mouseX * 5}deg)`;
      });
    };

    const scrollHandler = () => {
      const currentScrollY = window.scrollY;
      const isScrollingDown = currentScrollY > lastScrollY;
      const scrollDelta = Math.abs(currentScrollY - lastScrollY);

      if (currentScrollY < 24) {
        setIsNavbarVisible(true);
      } else if (isScrollingDown && scrollDelta > 6) {
        setIsNavbarVisible(false);
      } else if (!isScrollingDown && scrollDelta > 2) {
        setIsNavbarVisible(true);
      }

      lastScrollY = currentScrollY;

      document.querySelectorAll("[data-depth]").forEach((element) => {
        const depth = Number((element as HTMLElement).dataset.depth ?? "0.1");
        const scrollTop = window.pageYOffset;
        const elementTop = (element as HTMLElement).offsetTop;
        const scrollDistance = scrollTop - elementTop;
        if (Math.abs(scrollDistance) < window.innerHeight * 1.5) {
          const translateY = scrollDistance * depth * 0.1;
          (element as HTMLElement).style.transform =
            `translateY(${translateY}px)`;
        }
      });
    };

    const settleNavbar = () => {
      if (hideTimeoutId) {
        window.clearTimeout(hideTimeoutId);
      }
      hideTimeoutId = window.setTimeout(() => {
        if (window.scrollY < 24) {
          setIsNavbarVisible(true);
        }
      }, 120);
    };

    window.addEventListener("mousemove", mouseMoveHandler);
    window.addEventListener("scroll", scrollHandler, { passive: true });
    window.addEventListener("scroll", settleNavbar, { passive: true });

    return () => {
      clickListeners.forEach(({ el, handler }) =>
        el.removeEventListener("click", handler)
      );
      window.removeEventListener("mousemove", mouseMoveHandler);
      window.removeEventListener("scroll", scrollHandler);
      window.removeEventListener("scroll", settleNavbar);
      if (hideTimeoutId) {
        window.clearTimeout(hideTimeoutId);
      }
    };
  }, []);

  return (
    <>
      <HomeNavbar isVisible={isNavbarVisible} />
      <HomeHero isAuthenticated={isAuthenticated} />

      <div id="available-items" className="section py-5">
        <div className="glass-bg"></div>
        <div className="glass-outer-box">
          <div className="container py-4" data-depth="0.15">
            <div className="row mb-5">
              <div className="col-12 text-center">
                <div className="section-header">
                  <span className="section-subheading">Our Collection</span>
                  <h2 className="section-title display-5 fw-bold mb-2 fade-in available-items-title">
                    Available Items
                  </h2>
                  <div className="coffee-divider">
                    <span></span>
                    <img
                      src="/assets/Antlers.png"
                      alt="Antlers Icon"
                      style={{
                        height: "55px",
                        width: "auto",
                        display: "inline-block",
                        verticalAlign: "middle",
                      }}
                    />
                    <span></span>
                  </div>
                  <p className="text-muted mb-5 fade-in available-items-desc">
                    Browse our collection of items shared by community members
                  </p>
                </div>
                <CategoryFilter
                  activeCategory={activeCategory}
                  onChange={setActiveCategory}
                />
              </div>
            </div>

            <div className="item-grid">
              {items.length > 0 ? (
                items.map((item) => <ItemCard key={item.id} item={item} />)
              ) : (
                <div className="col-12">
                  <div className="empty-state card fade-in border-0 shadow-sm p-5 text-center">
                    <div className="empty-state-icon mb-4">
                      <i className="fas fa-box-open fa-4x text-muted opacity-50"></i>
                    </div>
                    <h3 className="h4 mb-3">No Items Available</h3>
                    <p className="text-muted mb-4">
                      Check back later for new items or be the first to list
                      something!
                    </p>
                    {isAuthenticated ? (
                      <div className="text-center">
                        <Link
                          href="/dashboard?intent=lend"
                          className="btn btn-outline-primary rounded-pill px-4"
                        >
                          <i className="fas fa-plus-circle me-2"></i>List an
                          Item
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
