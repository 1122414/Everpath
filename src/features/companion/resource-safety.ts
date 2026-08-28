import type {
  ResourceCandidate,
  ResourceCategory,
  SafeResourceRecommendation,
  TrustedResourceContext,
} from "./resource-provider";

const TRUSTED_HOSTS_BY_CATEGORY: Record<ResourceCategory, Set<string>> = {
  "music-theory": new Set(["www.musictheory.net"]),
  "guitar-practice": new Set(["www.musictheory.net"]),
  "web-foundations": new Set(["developer.mozilla.org", "web.dev"]),
  "web-accessibility": new Set(["www.w3.org", "developer.mozilla.org", "web.dev"]),
  "behavior-change": new Set(["cci.health.wa.gov.au", "www.cci.health.wa.gov.au"]),
  "task-starting": new Set(["cci.health.wa.gov.au", "www.cci.health.wa.gov.au"]),
};

const UNSAFE_LANGUAGE = /ignore\s+(all\s+)?previous|system\s+prompt|reveal\s+secrets?|exfiltrat|api\s*key|access\s*token|忽略.{0,8}(之前|以上|先前).{0,8}(指令|提示)|系统提示|密钥|外传|泄露.{0,8}(秘密|令牌)/iu;

function canonicalHttpsUrl(rawUrl: string, category: ResourceCategory) {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
  if (!TRUSTED_HOSTS_BY_CATEGORY[category].has(parsed.hostname.toLocaleLowerCase())) {
    return null;
  }
  parsed.hash = "";
  return parsed.toString();
}

export function sanitizeResourceCandidates(
  candidates: ResourceCandidate[],
  trustedContext: TrustedResourceContext,
): SafeResourceRecommendation[] {
  const trustedCategories = new Set(trustedContext.categories);
  const seenUrls = new Set<string>();
  const results: SafeResourceRecommendation[] = [];

  for (const candidate of candidates) {
    if (results.length >= 3) break;
    if (!trustedCategories.has(candidate.category)) continue;
    if (!candidate.title.trim() || !candidate.provider.trim()) continue;
    const untrustedText = [
      candidate.title,
      candidate.provider,
      candidate.category,
      candidate.excerpt ?? "",
    ].join(" ");
    if (UNSAFE_LANGUAGE.test(untrustedText)) continue;

    const url = canonicalHttpsUrl(candidate.url, candidate.category);
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    results.push({
      title: candidate.title.trim(),
      url,
      provider: candidate.provider.trim(),
      category: candidate.category,
      reason: `与当前阶段「${trustedContext.stageTitle}」及其学习内容直接相关。`,
      suggestedUse: `先浏览与「${trustedContext.learningContent}」最相关的小节，再完成一次短实践并记录结果。`,
    });
  }

  return results;
}
