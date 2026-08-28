import type { ProfileSnapshot, ProfileSnapshotItem } from "./types";

export type ProfileComparisonEntry = {
  key: string;
  category: ProfileSnapshotItem["category"];
  normalizedTopic: string;
  past?: ProfileSnapshotItem;
  current?: ProfileSnapshotItem;
};

export type ProfileComparison = {
  pastCapturedAt: string;
  currentCapturedAt: string;
  added: ProfileComparisonEntry[];
  changed: ProfileComparisonEntry[];
  ended: ProfileComparisonEntry[];
  retained: ProfileComparisonEntry[];
};

function topicKey(item: ProfileSnapshotItem) {
  return `${item.category}\u0000${item.normalizedTopic}`;
}

function itemOrder(a: ProfileSnapshotItem, b: ProfileSnapshotItem) {
  return a.statement.localeCompare(b.statement, "zh-CN") || a.id.localeCompare(b.id);
}

function unchanged(a: ProfileSnapshotItem, b: ProfileSnapshotItem) {
  return a.statement === b.statement
    && a.classification === b.classification
    && a.adoptionStatus === b.adoptionStatus
    && a.evidenceStatus === b.evidenceStatus
    && a.effectiveTo === b.effectiveTo;
}

function entryOrder(a: ProfileComparisonEntry, b: ProfileComparisonEntry) {
  const aStatement = a.current?.statement ?? a.past?.statement ?? "";
  const bStatement = b.current?.statement ?? b.past?.statement ?? "";
  return a.key.localeCompare(b.key, "zh-CN") || aStatement.localeCompare(bStatement, "zh-CN");
}

export function compareProfileSnapshots(
  past: ProfileSnapshot,
  current: ProfileSnapshot,
): ProfileComparison {
  const keys = new Set([
    ...past.items.map(topicKey),
    ...current.items.map(topicKey),
  ]);
  const result: ProfileComparison = {
    pastCapturedAt: past.capturedAt,
    currentCapturedAt: current.capturedAt,
    added: [],
    changed: [],
    ended: [],
    retained: [],
  };

  [...keys].sort((a, b) => a.localeCompare(b, "zh-CN")).forEach((key) => {
    const pastItems = past.items.filter((item) => topicKey(item) === key).sort(itemOrder);
    const currentItems = current.items.filter((item) => topicKey(item) === key).sort(itemOrder);
    const matchedCurrent = new Set<number>();
    const unmatchedPast: ProfileSnapshotItem[] = [];

    pastItems.forEach((pastItem) => {
      const currentIndex = currentItems.findIndex(
        (currentItem, index) => !matchedCurrent.has(index) && unchanged(pastItem, currentItem),
      );
      if (currentIndex < 0) {
        unmatchedPast.push(pastItem);
        return;
      }
      matchedCurrent.add(currentIndex);
      result.retained.push({
        key,
        category: pastItem.category,
        normalizedTopic: pastItem.normalizedTopic,
        past: pastItem,
        current: currentItems[currentIndex],
      });
    });

    const unmatchedCurrent = currentItems.filter((_, index) => !matchedCurrent.has(index));
    const changedCount = Math.min(unmatchedPast.length, unmatchedCurrent.length);
    for (let index = 0; index < changedCount; index += 1) {
      result.changed.push({
        key,
        category: unmatchedCurrent[index].category,
        normalizedTopic: unmatchedCurrent[index].normalizedTopic,
        past: unmatchedPast[index],
        current: unmatchedCurrent[index],
      });
    }
    unmatchedPast.slice(changedCount).forEach((pastItem) => {
      result.ended.push({
        key,
        category: pastItem.category,
        normalizedTopic: pastItem.normalizedTopic,
        past: pastItem,
      });
    });
    unmatchedCurrent.slice(changedCount).forEach((currentItem) => {
      result.added.push({
        key,
        category: currentItem.category,
        normalizedTopic: currentItem.normalizedTopic,
        current: currentItem,
      });
    });
  });

  result.added.sort(entryOrder);
  result.changed.sort(entryOrder);
  result.ended.sort(entryOrder);
  result.retained.sort(entryOrder);
  return result;
}
