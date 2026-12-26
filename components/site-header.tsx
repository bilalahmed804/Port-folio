import { mailto, profile } from "@/lib/portfolio";
import styles from "./site-header.module.css";

const links = [
  { label: "Work", href: "#work" },
  { label: "Stack", href: "#stack" },
  { label: "Experience", href: "#experience" },
  { label: "Contact", href: "#contact" },
];

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <a className={styles.skip} href="#work">Skip to the work</a>
      <nav className={`shell ${styles.bar}`} aria-label="Main">
        <a className={styles.brand} href="#top" aria-label={`${profile.name}, back to top`}>
          <span className={styles.mark}>{profile.initials}</span>
          <span className={styles.name}>{profile.name}</span>
        </a>
        {links.map((link) => (
          <a key={link.href} className={styles.link} href={link.href}>{link.label}</a>
        ))}
        <a className={`button ${styles.email}`} href={mailto}>Email me</a>
      </nav>
    </header>
  );
}
