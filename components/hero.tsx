import { Icon } from "@/components/icon";
import { CityView } from "@/components/ride/city-view";
import { SystemPanels } from "@/components/ride/system-panels";
import { Skyline } from "@/components/skyline";
import { profile } from "@/lib/portfolio";
import { drawStars } from "@/lib/skyline";
import styles from "./hero.module.css";

const stars = drawStars(90, 11);

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <svg className={styles.stars} viewBox="0 0 1440 440" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        {stars.map((star, i) => (
          <circle key={i} cx={star.x} cy={star.y} r={star.radius} opacity={star.opacity} fill="#fff" />
        ))}
      </svg>
      <Skyline seed={7} className={styles.skyline} />

      <div className={`shell ${styles.layout}`}>
        <div className={styles.intro}>
          <h1 id="hero-title">{profile.name}</h1>
          <p className={styles.role}>{profile.title}</p>
          <p className={styles.lead}>{profile.intro}</p>
          <div className={styles.actions}>
            <a className="button" href="#work">See the work</a>
            <a className={`button button-ghost ${styles.square}`} href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub">
              <Icon name="github" />
            </a>
            <a className={`button button-ghost ${styles.square}`} href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
              <Icon name="linkedin" />
            </a>
          </div>
        </div>
        <div className={styles.city}><CityView /></div>
        <div className={styles.system}><SystemPanels /></div>
      </div>
    </section>
  );
}
