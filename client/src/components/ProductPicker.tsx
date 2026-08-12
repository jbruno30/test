import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { Product } from "../types";

export default function ProductPicker({
  placeholder = "Search catalog by SKU or name…",
  onSelect,
}: {
  placeholder?: string;
  onSelect: (product: Product) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const handle = setTimeout(() => {
      api.searchCatalog(query.trim()).then(({ products }) => setResults(products));
    }, 200);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div className="product-picker" ref={wrapRef}>
      <input
        placeholder={placeholder}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {open && results.length > 0 && (
        <div className="product-picker-results">
          {results.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                onSelect(p);
                setQuery("");
                setResults([]);
                setOpen(false);
              }}
            >
              <strong>{p.sku}</strong> — {p.name} (${p.unitPrice.toFixed(2)}/{p.uom})
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
