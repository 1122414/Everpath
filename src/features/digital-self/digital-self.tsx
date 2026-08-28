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

export function DigitalSelf({ profile, beliefs, lifeRelations }: DigitalSelfProps) {
  return (
    <div className="grid min-w-0 gap-10" aria-label="Digital Self">
      <ProfileSection items={profile.items} loadError={profile.loadError} />
      <ProfileHistory snapshots={profile.snapshots} loadError={profile.historyLoadError} />
      <BeliefHistory
        topics={beliefs.topics}
        suggestions={beliefs.suggestions}
        beliefRecords={beliefs.beliefRecords}
        loadError={beliefs.loadError}
      />
      <LifeRelations relations={lifeRelations.relations} loadError={lifeRelations.loadError} />
      <QuestionPanel />
    </div>
  );
}
