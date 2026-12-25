"use client";

const categories = [
  { key: "all", label: "All", icon: "fas fa-th-large" },
  { key: "jewellery", label: "Jewellery", icon: "fas fa-gem" },
  { key: "stationery", label: "Stationery", icon: "fas fa-pencil-alt" },
  {
    key: "sports_equipment",
    label: "Sports Equipment",
    icon: "fas fa-football-ball",
  },
  { key: "event_props", label: "Event Props", icon: "fas fa-theater-masks" },
  { key: "tools", label: "Tools", icon: "fas fa-tools" },
  {
    key: "musical_instruments",
    label: "Musical Instruments",
    icon: "fas fa-music",
  },
  { key: "others", label: "Others", icon: "fas fa-star" },
];

interface CategoryFilterProps {
  activeCategory: string;
  onChange: (category: string) => void;
}

export function CategoryFilter({
  activeCategory,
  onChange,
}: CategoryFilterProps) {
  return (
    <div className="mb-5 fade-in">
      <div className="filter-container category-filter-grid">
        {categories.map((category) => (
          <button
            key={category.key}
            className={`filter-btn ${activeCategory === category.key ? "active" : ""}`}
            data-category={category.key}
            onClick={() => onChange(category.key)}
            type="button"
          >
            <i className={`${category.icon} me-2`}></i>
            {category.label}
          </button>
        ))}
      </div>
    </div>
  );
}
