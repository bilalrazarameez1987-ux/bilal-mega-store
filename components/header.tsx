"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/store-provider";
import { CartIcon, MenuIcon, CloseIcon } from "@/components/icons";
import { PakistanClock } from "@/components/pakistan-clock";

const links = [
  { href: "/", label: "Home" },
  { href: "/#categories", label: "Categories" },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact" },
];

export function Header() {
  const { itemCount, openCart } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">B</span>
          <span className="brand-text">
            <strong>Bilal Mega Store</strong>
            <small>Watches, rings &amp; more</small>
          </span>
        </Link>

        <PakistanClock className="header-clock" />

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
      </div>
    </header>
  );
}
