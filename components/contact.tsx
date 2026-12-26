import { CopyEmail } from "@/components/copy-email";
import { Icon } from "@/components/icon";
import { KarachiTime } from "@/components/karachi-time";
import { Skyline } from "@/components/skyline";
import { mailto, profile } from "@/lib/portfolio";
import styles from "./contact.module.css";

const withoutScheme = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");

const channels = [
  { icon: "mail", label: "Email", value: profile.email, href: mailto },
  { icon: "phone", label: "Phone", value: profile.phoneLabel, href: `tel:${profile.phone}` },
  { icon: "linkedin", label: "LinkedIn", value: withoutScheme(profile.linkedin), href: profile.linkedin, external: true },
  { icon: "github", label: "GitHub", value: withoutScheme(profile.github), href: profile.github, external: true },
];

export function Contact() {
  return (
    <>
      <section id="contact" className={`band ${styles.contact}`} aria-labelledby="contact-title">
        <Skyline seed={23} className={styles.skyline} />
        <div className={`shell ${styles.content}`}>
          <div>
            <h2 id="contact-title">Have a role or a project in mind?</h2>
            <p className={styles.lead}>Write to me about full-stack, web or mobile work.</p>
            <div className={styles.actions}>
              <a className="button" href={mailto}>Email me</a>
              <CopyEmail email={profile.email} />
            </div>
          </div>
          <ul className={styles.card}>
            {channels.map(({ icon, label, value, href, external }) => (
              <li key={label}>
                <a className={styles.row} href={href} {...(external && { target: "_blank", rel: "noreferrer" })}>
                  <span className={styles.icon}><Icon name={icon} /></span>
                  <span className={styles.detail}><small>{label}</small>{value}</span>
                  {external && (
                    <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5" /></svg>
                  )}
                </a>
              </li>
            ))}
            <li className={styles.row}>
              <span className={styles.icon}><Icon name="pin" /></span>
              <span className={styles.detail}><small>Location</small>{profile.location}</span>
              <span className={`${styles.detail} ${styles.time}`}><small>UTC+5</small><KarachiTime /></span>
            </li>
          </ul>
        </div>
      </section>
      <footer className={styles.footer}>
        <div className="shell">
          <span>© 2026 {profile.name}</span>
          <a href="#top">Back to top</a>
        </div>
      </footer>
    </>
  );
}
