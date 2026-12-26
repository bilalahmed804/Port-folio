import { Icon } from "@/components/icon";
import { credentials, job, timeline } from "@/lib/experience";
import styles from "./experience.module.css";

const years = Array.from({ length: timeline.to - timeline.from }, (_, i) => timeline.from + i);
const percent = (value: number) => `${((value / (timeline.to - timeline.from)) * 100).toFixed(1)}%`;

export function Experience() {
  return (
    <section id="experience" className={`band ${styles.experience}`} aria-labelledby="experience-title">
      <div className="shell">
        <div className="section-head">
          <h2 id="experience-title">Experience</h2>
          <p>Trained on the MERN stack, now working on production mobile apps.</p>
        </div>

        <div className={styles.timeline}>
          <div className={styles.years} aria-hidden="true">
            {years.map((year) => <span key={year}>{year}</span>)}
          </div>
          {timeline.bars.map((bar) => (
            <p
              key={bar.name}
              data-current={bar.current}
              style={{ marginLeft: percent(bar.start - timeline.from), width: percent(bar.end - bar.start) }}
            >
              <b>{bar.name}</b>{bar.period}
            </p>
          ))}
        </div>

        <div className={styles.job}>
          <div>
            <h3>{job.title}</h3>
            <p className={styles.company}>{job.company}</p>
            <p className={styles.summary}>{job.summary}</p>
          </div>
          <ul className={styles.highlights}>
            {job.highlights.map((item) => (
              <li key={item.title}>
                <div className={styles.icons}>
                  {item.icons.map((icon) => <span key={icon}><Icon name={icon} /></span>)}
                </div>
                <h4>{item.title}</h4>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <ul className={styles.credentials}>
          {credentials.map((item) => (
            <li key={item.name}><span>{item.kind}</span><b>{item.name}</b><span>{item.place}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
