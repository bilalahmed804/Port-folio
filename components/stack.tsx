"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { job } from "@/lib/experience";
import { projects } from "@/lib/portfolio";
import { toolGroups, tools } from "@/lib/toolkit";
import styles from "./stack.module.css";

/** What lights up on the board for each project, and for the current job. */
const filters: { label: string; uses: Set<string> }[] = [
  ...projects.map((project) => ({ label: project.name, uses: new Set<string>([...project.tools, ...(project.skills ?? [])]) })),
  { label: job.company, uses: new Set<string>([...job.tools, ...job.skills]) },
];

export function Stack() {
  const [selected, setSelected] = useState<string | null>(null);
  const uses = filters.find((filter) => filter.label === selected)?.uses;
  const stateOf = (id: string) => (uses ? (uses.has(id) ? "on" : "off") : undefined);

  return (
    <section id="stack" className={`band ${styles.stack}`} aria-labelledby="stack-title">
      <div className="shell">
        <div className="section-head">
          <h2 id="stack-title">The stack I work in</h2>
          <p>Pick a project to light up the tools behind it.</p>
        </div>
        <div className={styles.filters} role="group" aria-label="Show the tools used in">
          <button type="button" aria-pressed={selected === null} onClick={() => setSelected(null)}>Everything</button>
          {filters.map(({ label }) => (
            <button key={label} type="button" aria-pressed={selected === label} onClick={() => setSelected(label)}>{label}</button>
          ))}
        </div>
        <div className={styles.board}>
          {toolGroups.map((group) => (
            <section key={group.title} className={styles.group} data-span={group.span}>
              <h3>{group.title}</h3>
              <ul className={styles.tiles}>
                {group.tools.map((id) => (
                  <li key={id} className={styles.tile} data-state={stateOf(id)}>
                    <span style={{ color: tools[id].color }}><Icon name={tools[id].icon} /></span>
                    {tools[id].name}
                  </li>
                ))}
              </ul>
              {group.skills.length > 0 && (
                <ul className={styles.skills}>
                  {group.skills.map((skill) => <li key={skill} data-state={stateOf(skill)}>{skill}</li>)}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
