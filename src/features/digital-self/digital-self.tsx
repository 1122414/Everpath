"use client";

import { useState } from "react";

import { BeliefHistory } from "./belief-history";
import { LifeRelations } from "./life-relations";
import { ProfileHistory } from "./profile-history";
import { ProfileSection } from "./profile-section";
import { QuestionPanel } from "./question-panel";
import type {
  BeliefRecordOption,
  BeliefTopic,
  BeliefTopicSuggestion,
  LifeRelation,
  ProfileItem,
  ProfileSnapshot,
} from "./types";

export type DigitalSelfProps = {
  profile: {
    items: ProfileItem[];
    loadError: boolean;
    snapshots: ProfileSnapshot[];
    historyLoadError: boolean;
  };
  beliefs: {
    topics: BeliefTopic[];
    suggestions: BeliefTopicSuggestion[];
    beliefRecords: BeliefRecordOption[];
    loadError: boolean;
  };
  lifeRelations: {
    relations: LifeRelation[];
    loadError: boolean;
  };
};

const tabs = [
  { id: "profile", label: "档案" },
  { id: "history", label: "历史" },
  { id: "beliefs", label: "信念" },
  { id: "relations", label: "关系" },
  { id: "questions", label: "问答" },
] as const;

type DigitalSelfTab = (typeof tabs)[number]["id"];

export function DigitalSelf({ profile, beliefs, lifeRelations }: DigitalSelfProps) {
  const [activeTab, setActiveTab] = useState<DigitalSelfTab>("history");

  const panel = activeTab === "profile"
    ? <ProfileSection items={profile.items} loadError={profile.loadError} />
    : activeTab === "history"
      ? <ProfileHistory snapshots={profile.snapshots} loadError={profile.historyLoadError} />
      : activeTab === "beliefs"
        ? <BeliefHistory topics={beliefs.topics} suggestions={beliefs.suggestions} beliefRecords={beliefs.beliefRecords} loadError={beliefs.loadError} />
        : activeTab === "relations"
          ? <LifeRelations relations={lifeRelations.relations} loadError={lifeRelations.loadError} />
          : <QuestionPanel />;

  return (
    <section className="grid min-w-0 gap-5" aria-labelledby="digital-self-heading">
      <div>
        <p className="text-xs font-semibold tracking-wide text-[var(--brand-primary)]">DIGITAL SELF</p>
        <h2 id="digital-self-heading" className="mt-1 text-2xl font-semibold">理解现在，也保留过去</h2>
      </div>
      <div role="tablist" aria-label="Digital Self 分区" className="flex gap-1 overflow-x-auto border-b border-[var(--border)]">
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="digital-self-panel"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${selected ? "border-[var(--brand-primary)] text-[var(--brand-primary)]" : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div id="digital-self-panel" role="tabpanel" className="min-h-0 lg:max-h-[calc(100dvh-15rem)] lg:overflow-y-auto lg:pr-2">
        {panel}
      </div>
    </section>
  );
}
