import Image, { type StaticImageData } from "next/image";
import type { CSSProperties, ReactNode } from "react";
import casaDesktop from "@/assets/images/casa.jpg";
import casaPhone from "@/assets/images/casa-phone.jpg";
import smitDesktop from "@/assets/images/smit.jpg";
import smitPhone from "@/assets/images/smit-phone.jpg";
import { Icon } from "@/components/icon";
import { AdminPanel, RiderApp } from "@/components/ride/ride-screens";
import { projects, type Project, type ProjectId } from "@/lib/portfolio";
import { tools } from "@/lib/toolkit";
import styles from "./work.module.css";

function Phone({ children }: { children: ReactNode }) {
  return <div className={styles.phone}>{children}</div>;
}

/** A live site on a laptop and a phone. */
function SiteScreens({ name, desktop, phone }: { name: string; desktop: StaticImageData; phone: StaticImageData }) {
  return (
    <>
      <div className={styles.laptop}>
        <Image src={desktop} alt={`${name} on a laptop`} sizes="(max-width: 940px) 90vw, 620px" quality={90} />
      </div>
      <Phone><Image src={phone} alt={`${name} on a phone`} sizes="200px" quality={90} /></Phone>
    </>
  );
}

const scenes: Record<ProjectId, { theme: string; backdrop: ReactNode; screens: ReactNode; caption: string }> = {
  "ride-sharing": {
    theme: styles.ride,
    backdrop: (
      <path
        d="M-20 520H180V330H420V120H760V-20M-20 90H240V640M560 640V430H1300M900 -20V260H1300M420 330H900"
        fill="none" stroke="#fff" strokeOpacity=".17" strokeWidth="26" strokeLinejoin="round"
      />
    ),
    screens: <><AdminPanel className={styles.admin} /><Phone><RiderApp /></Phone></>,
    caption: "Redrawn screens, simulated data",
  },
  casa: {
    theme: styles.casa,
    backdrop: (
      <>
        <path d="M0 560L520 300L1300 470V640H0Z" fill="#000" opacity=".22" />
        <path d="M700 -20L1300 330V-20Z" fill="#d6ba82" opacity=".1" />
      </>
    ),
    screens: <SiteScreens name="The home page of casadascampas.pt" desktop={casaDesktop} phone={casaPhone} />,
    caption: "Live, December 2026",
  },
  smit: {
    theme: styles.smit,
    backdrop: <path d="M-40 640L520 -40H760L200 640ZM560 640L1120 -40H1240L680 640Z" fill="#fff" opacity=".07" />,
    screens: <SiteScreens name="The login page of the student portal" desktop={smitDesktop} phone={smitPhone} />,
    caption: "Live, December 2026",
  },
};

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const scene = scenes[project.id];
  return (
    <>
      {/* The card is sticky, so links point to this fixed spot instead. */}
      <div id={project.id} />
      <article className={`${styles.card} ${scene.theme}`} style={{ "--index": index } as CSSProperties}>
        <svg className={styles.backdrop} viewBox="0 0 1280 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {scene.backdrop}
        </svg>
        <div className={styles.text}>
          <p className={styles.kind}>{project.kind}</p>
          <h3>{project.name}</h3>
          <p className={styles.summary}>{project.summary}</p>
          <dl className={styles.layers}>
            {project.layers.map((layer) => (
              <div key={layer.name}><dt>{layer.name}</dt><dd>{layer.work}</dd></div>
            ))}
          </dl>
          <ul className={styles.tools} aria-label="Built with">
            {project.tools.map((id) => <li key={id}><Icon name={tools[id].icon} />{tools[id].name}</li>)}
          </ul>
          {project.link && (
            <a className={`button ${styles.visit}`} href={project.link.href} target="_blank" rel="noreferrer">
              {project.link.label}
            </a>
          )}
        </div>
        <div className={styles.scene}>
          {scene.screens}
          <p className={styles.caption}>{scene.caption}</p>
        </div>
      </article>
    </>
  );
}

export function Work() {
  return (
    <section id="work" className="band" aria-labelledby="work-title">
      <div className="shell">
        <div className="section-head">
          <h2 id="work-title">Selected work</h2>
          <p>Three products, from a full-stack demo to live client sites. Each one lists the layers I worked on.</p>
        </div>
        {projects.map((project, i) => <ProjectCard key={project.id} project={project} index={i} />)}
      </div>
    </section>
  );
}
