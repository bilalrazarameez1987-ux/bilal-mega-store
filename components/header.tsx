"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useStore } from "@/components/store-provider";
import { CartIcon, MenuIcon, CloseIcon, SearchIcon } from "@/components/icons";

const links = [
  { href: "#home", label: "Home" },
  { href: "#products", label: "Shop" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

export function Header() {
  const { itemCount, openCart, search, setSearch } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="#home" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">⌚</span>
          <span className="brand-text">
            <strong>Bilal Mega Store</strong>
            <small>Timepieces &amp; more</small>
          </span>
        </Link>

        <nav className={`nav-links${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <form className="search-box" role="search" onSubmit={handleSearch}>
            <SearchIcon className="search-icon" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search watches..."
              aria-label="Search watches"
            />
          </form>

          <button
            type="button"
            className="cart-button"
            onClick={openCart}
            aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
          >
            <CartIcon className="cart-icon" />
            {itemCount > 0 && <span className="cart-count">{itemCount}</span>}
          </button>

          <button
            type="button"
            className="menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <CloseIcon className="menu-icon" /> : <MenuIcon className="menu-icon" />}
          </button>
        </div>

        <form className="mobile-search" role="search" onSubmit={handleSearch}>
          <SearchIcon className="search-icon" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search watches..."
            aria-label="Search watches"
          />
        </form>
      </div>
    </header>
  );
}
