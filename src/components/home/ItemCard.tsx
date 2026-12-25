"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/features/authentication/context/AuthContext";
import type { Item } from "@/types/item";

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  return (
    <div
      className="fade-in"
      data-category={item.category.toLowerCase()}
      data-depth="0.12"
    >
      <div className="card h-100 border-0 shadow-sm item-card glass-card position-relative">
        <div className="card-img-wrapper position-relative">
          {item.image ? (
            <>
              <button
                type="button"
                className="w-100 h-100 border-0 p-0 bg-transparent d-block"
                onClick={() => setPreviewOpen(true)}
                aria-label={`Preview ${item.name}`}
              >
                <img
                  src={item.image}
                  className="card-img-top"
                  alt={item.name}
                  style={{ cursor: "pointer" }}
                />
              </button>
              <div className="position-absolute top-0 end-0 m-2">
                <span className="badge rounded-pill bg-accent px-3 py-2 shadow-sm">
                  <i className="fas fa-tag me-1"></i>
                  {item.category}
                </span>
              </div>
              <div
                className="img-overlay position-absolute bottom-0 start-0 w-100 p-2 d-flex justify-content-between align-items-end"
                style={{
                  background:
                    "linear-gradient(0deg, rgba(0,0,0,0.5) 80%, transparent 100%)",
                }}
              >
                <span className="badge bg-light text-dark me-2">
                  {item.type}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="text-white border-0 bg-transparent p-0"
                  aria-label={`Zoom ${item.name}`}
                >
                  <i className="fas fa-search-plus fa-lg"></i>
                </button>
              </div>
            </>
          ) : (
            <div className="no-image-placeholder d-flex align-items-center justify-content-center">
              <i className="fas fa-image text-muted fa-3x"></i>
            </div>
          )}
        </div>

        <div className="card-body p-4">
          <h5 className="card-title fw-bold mb-2">
            <Link
              href={isAuthenticated ? "/dashboard?intent=borrow" : "#available-items"}
              className="text-decoration-none text-dark"
            >
              {item.name}
            </Link>
          </h5>
          <p className="card-text text-muted mb-2" style={{ minHeight: "2.5em" }}>
            {item.description
              ? `${item.description}${item.description.length > 80 ? "..." : ""}`
              : "No description available"}
          </p>
          <div className="d-flex align-items-center mb-2 text-muted">
            <div className="icon-circle me-2">
              <i className="fas fa-map-marker-alt"></i>
            </div>
            <span>{item.location}</span>
          </div>
          <div className="d-flex align-items-center mb-3">
            <img
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(item.owner?.username ?? "User")}&background=E8745B&color=fff&rounded=true&size=32`}
              className="rounded-circle me-2"
              alt="Owner"
              style={{ width: "32px", height: "32px" }}
            />
            <span className="small text-muted">
              {item.owner?.username ?? "User"}
            </span>
          </div>

          {isAuthenticated ? (
            <Link
              href="/dashboard?intent=borrow"
              className="btn btn-primary w-100 rounded-pill"
            >
              <i className="fas fa-hand-holding-usd me-2"></i>Borrow Now
            </Link>
          ) : (
            <div className="login-prompt p-3 rounded bg-soft-accent border text-center">
              <i className="fas fa-info-circle text-primary me-2"></i>
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn("/dashboard?intent=borrow")}
                className="border-0 bg-transparent p-0 text-primary text-decoration-none fw-semibold"
              >
                Login
              </button>{" "}
              to borrow
            </div>
          )}
        </div>

        {item.image && previewOpen ? (
          <div
            className="modal fade show d-block"
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            style={{ backgroundColor: "rgba(0, 0, 0, 0.65)", zIndex: 1055 }}
            onClick={() => setPreviewOpen(false)}
          >
            <div
              className="modal-dialog modal-dialog-centered modal-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <div className="modal-header border-0">
                  <h5 className="modal-title">{item.name}</h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setPreviewOpen(false)}
                  ></button>
                </div>
                <div className="modal-body p-0 text-center">
                  <img
                    src={item.image}
                    className="img-fluid"
                    alt={item.name}
                    style={{ maxHeight: "80vh", width: "auto" }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
