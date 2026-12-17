import Link from "next/link";
import { GENERAL_MESSAGE, whatsappUrl } from "@/lib/whatsapp";

const columns = [
  {
    title: "Shop",
    links: [
      { label: "Watches", href: "/watches" },
      { label: "Rings", href: "/rings" },
      { label: "Headphones", href: "/headphones" },
      { label: "Clothes", href: "/clothes" },
      { label: "Shoes", href: "/shoes" },
      { label: "Attar & Perfume", href: "/attar-perfume" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Our story", href: "/#about" },
      { label: "Contact", href: "/#contact" },
      { label: "Customer care", href: "/#contact" },
      { label: "Admin panel", href: "/admin" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">B</span>
            <span className="brand-text">
              <strong>Bilal Mega Store</strong>
              <small>Watches, rings &amp; more</small>
            </span>
          </div>
          <p>Your one-stop shop for watches, rings, headphones, clothes, and shoes across Pakistan.</p>
          <a
            href={whatsappUrl(GENERAL_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-whatsapp"
          >
            +92 334 332 1074
          </a>
        </div>

        {columns.map((column) => (
          <nav className="footer-column" key={column.title} aria-label={column.title}>
            <h3>{column.title}</h3>
            {column.links.map((link) => (
              <Link key={link.label} href={link.href}>{link.label}</Link>
            ))}
          </nav>
        ))}

        <div className="footer-column">
          <h3>Visit us</h3>
          <p>Pakistan-wide delivery</p>
          <p>Orders &amp; support via WhatsApp</p>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© 2026 Bilal Mega Store. All rights reserved.</p>
        <p>Made for every moment.</p>
      </div>
    </footer>
  );
}
