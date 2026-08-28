import {
  type ResourceCandidate,
  type ResourceCategory,
  type ResourceSearchProvider,
} from "./resource-provider";

const CURATED_RESOURCES: ResourceCandidate[] = [
  {
    title: "musictheory.net 免费乐理课程",
    url: "https://www.musictheory.net/lessons",
    provider: "musictheory.net",
    category: "music-theory",
    excerpt: "官方免费课程目录，包含节奏、拍号、音程与和弦。",
  },
  {
    title: "musictheory.net 练习工具",
    url: "https://www.musictheory.net/exercises",
    provider: "musictheory.net",
    category: "guitar-practice",
    excerpt: "官方练习目录，包含指板、听力与和弦识别。",
  },
  {
    title: "MDN Learn Web Development",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    provider: "Mozilla MDN",
    category: "web-foundations",
    excerpt: "Mozilla 维护的结构化 Web 开发学习路径。",
  },
  {
    title: "web.dev Learn HTML",
    url: "https://web.dev/learn/html/overview",
    provider: "Google web.dev",
    category: "web-foundations",
    excerpt: "Google web.dev 的 HTML 学习模块。",
  },
  {
    title: "W3C Web Accessibility Tutorials",
    url: "https://www.w3.org/WAI/tutorials/",
    provider: "W3C WAI",
    category: "web-accessibility",
    excerpt: "W3C WAI 面向常见 Web 项目的无障碍教程。",
  },
  {
    title: "CCI Practical Strategies to Stop Procrastinating",
    url: "https://cci.health.wa.gov.au/-/media/CCI/Mental-Health-Professionals/Procrastination/Procrastination---Information-Sheets/Procrastination-Information-Sheet---04---Practical-Strategies-to-Stop-Procrastinating.pdf",
    provider: "Western Australia CCI",
    category: "task-starting",
    excerpt: "西澳政府临床干预中心提供的拖延实践策略资料。",
  },
  {
    title: "CCI Procrastination Action Plan",
    url: "https://cci.health.wa.gov.au/~/media/CCI/Mental-Health-Professionals/Procrastination/Procrastination---Information-Sheets/Procrastination-Information-Sheet---07---Procrastination-Action-Plan.pdf",
    provider: "Western Australia CCI",
    category: "behavior-change",
    excerpt: "西澳政府临床干预中心提供的拖延行动计划。",
  },
];

export function inferResourceCategories(text: string): ResourceCategory[] {
  const normalized = text.toLocaleLowerCase("zh-CN");
  if (/吉他|节拍|和弦|演奏|music|guitar|rhythm/.test(normalized)) {
    return ["music-theory", "guitar-practice"];
  }
  if (/web|编程|代码|html|css|javascript|项目|无障碍/.test(normalized)) {
    return ["web-foundations", "web-accessibility"];
  }
  if (/拖延|开始|启动|阻力|习惯|procrastinat/.test(normalized)) {
    return ["behavior-change", "task-starting"];
  }
  return [];
}

export class CuratedResourceProvider implements ResourceSearchProvider {
  async search(
    input: {
      query: string;
      categories: ResourceCategory[];
    },
    signal?: AbortSignal,
  ): Promise<ResourceCandidate[]> {
    signal?.throwIfAborted();
    const inferred = inferResourceCategories(input.query);
    const requested = new Set(input.categories.length ? input.categories : inferred);
    return CURATED_RESOURCES.filter((resource) => requested.has(resource.category));
  }
}

export function createResourceSearchProvider(): ResourceSearchProvider {
  return new CuratedResourceProvider();
}
