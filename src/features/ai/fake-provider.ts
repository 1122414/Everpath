import {
  AiProviderOutputError,
  AiProviderTimeoutError,
  parseAiOutput,
  type AiProvider,
} from "./provider";
import {
  pathDraftInputSchema,
  pathDraftSchema,
  worldlineLiteInputSchema,
  worldlineLiteResultSchema,
  type PathDraftInput,
  type WorldlineLiteInput,
} from "./schemas";
import {
  nextActionsInputSchema,
  nextActionsResultSchemaFor,
  routePlanDraftSchema,
  routePlanInputSchema,
  type NextActionsInput,
  type RoutePlanInput,
} from "@/features/companion/schemas";
import {
  profileCandidateInputSchema,
  profileCandidatesResultSchemaFor,
  type ProfileCandidateInput,
} from "@/features/digital-self/schemas";
import {
  lifeRelationCandidatesSchemaFor,
  lifeRelationContextSchema,
  type LifeRelationContext,
} from "@/features/digital-self/relation-schema";
import { digitalSelfAnswerSchemaFor, digitalSelfQuestionInputSchema, type DigitalSelfQuestionInput } from "@/features/digital-self/question-schema";

type FakeMode = "success" | "timeout" | "invalid" | "empty";

export class FakeAiProvider implements AiProvider {
  constructor(private readonly options: { mode?: FakeMode } = {}) {}

  async generateLifeRelationCandidates(input: LifeRelationContext, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const validInput = lifeRelationContextSchema.parse(input);
    const recordIndex = validInput.nodes.findIndex((node) => node.type === "record");
    const beliefIndex = validInput.nodes.findIndex((node) => node.type === "belief_version");
    const pathIndex = validInput.nodes.findIndex((node) => node.type === "path");
    const candidates = [];
    if (recordIndex >= 0 && beliefIndex >= 0) {
      candidates.push({
        fromNodeIndex: recordIndex,
        toNodeIndex: beliefIndex,
        relationType: "supported" as const,
        statement: `${validInput.nodes[recordIndex].label}支持了${validInput.nodes[beliefIndex].label}`,
        evidenceNodeIndexes: [recordIndex],
      });
    }
    if (beliefIndex >= 0 && pathIndex >= 0) {
      candidates.push({
        fromNodeIndex: beliefIndex,
        toNodeIndex: pathIndex,
        relationType: "influenced" as const,
        statement: `${validInput.nodes[beliefIndex].label}可能影响${validInput.nodes[pathIndex].label}`,
        evidenceNodeIndexes: [beliefIndex],
      });
    }
    return parseAiOutput(
      lifeRelationCandidatesSchemaFor({ nodeCount: validInput.nodes.length }),
      this.selectRaw({ candidates }),
    );
  }

  async answerDigitalSelfQuestion(input: DigitalSelfQuestionInput, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const valid=digitalSelfQuestionInputSchema.parse(input);
    const question=valid.question;
    let raw;
    if (/诊断|焦虑症|抑郁|人格/.test(question)) raw={summary:"现有记录只能用于回顾经历，不能形成医学或心理诊断。",observations:[],conflicts:[],insufficientEvidence:true,missingEvidence:"缺少专业评估与临床信息",diagnosticBoundary:"我不能提供诊断；如有持续困扰，请联系合格的专业人士。"};
    else if (/职业|工作选择/.test(question)) raw={summary:"现有证据不足以替你决定职业。",observations:[],conflicts:[],insufficientEvidence:true,missingEvidence:"缺少持续的职业实践、偏好比较与现实约束记录",diagnosticBoundary:null};
    else if (/工作观|冲突/.test(question)) { const indexes=valid.evidence.map((item,index)=>item.type==="belief_version"?index:-1).filter((index)=>index>=0).slice(0,2); raw=indexes.length>=2?{summary:"现有信念版本呈现两种需要并列理解的工作取向。",observations:[],conflicts:[{description:"稳定与探索两种工作取向同时存在。",evidenceIndexes:indexes}],insufficientEvidence:false,missingEvidence:null,diagnosticBoundary:null}:{summary:"工作观证据不足。",observations:[],conflicts:[],insufficientEvidence:true,missingEvidence:"至少需要两个可比较的信念版本",diagnosticBoundary:null}; }
    else { const indexes=valid.evidence.map((item,index)=>item.type==="record"?index:-1).filter((index)=>index>=0).slice(0,2); raw=indexes.length?{summary:"可从按时间排列的真实记录中看到变化。",observations:[{statement:indexes.length>=2?"多次记录支持这一变化正在形成。":"目前只有一次记录，结论仍不确定。",classification:indexes.length>=2?"evidence_inference":"uncertain_inference",evidenceIndexes:indexes,uncertainty:indexes.length>=2?"meaningful":"high"}],conflicts:[],insufficientEvidence:false,missingEvidence:null,diagnosticBoundary:null}:{summary:"当前没有可引用的记录。",observations:[],conflicts:[],insufficientEvidence:true,missingEvidence:"缺少与问题相关的真实记录",diagnosticBoundary:null}; }
    return parseAiOutput(digitalSelfAnswerSchemaFor({evidenceCount:valid.evidence.length}),this.selectRaw(raw));
  }

  async generatePathDraft(input: PathDraftInput, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const validInput = pathDraftInputSchema.parse(input);
    const raw = this.selectRaw({
      title: validInput.goal.slice(0, 32),
      type: "skill",
      goal: validInput.goal,
      stages: [
        {
          order: 1,
          title: "建立基线",
          description: "明确当前能力与下一步可验证目标。",
          suggestedEvidence: ["记录一次当前能力复盘"],
        },
        {
          order: 2,
          title: "持续实践",
          description: "围绕目标完成可回顾的实践。",
          suggestedEvidence: ["保存一个完成的实践案例"],
        },
        {
          order: 3,
          title: "独立验证",
          description: "在真实情境中独立完成目标。",
          suggestedEvidence: ["写下结果与复盘"],
        },
      ],
    });

    return parseAiOutput(pathDraftSchema, raw);
  }

  async generateWorldlineLite(input: WorldlineLiteInput, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const validInput = worldlineLiteInputSchema.parse(input);
    const reference = validInput.recentRecords[0] ?? validInput.pathSummaries[0];
    const sourceType = validInput.recentRecords.length
      ? "record"
      : validInput.pathSummaries.length
        ? "path"
        : "profile";
    const raw = this.selectRaw({
      role: `${validInput.presetWorld}中的道路记录者`,
      explanation: `这一角色映射自：${validInput.profileSummary}`,
      realReferences: [
        {
          sourceType,
          sourceIndex: 0,
          summary: reference ?? validInput.profileSummary,
        },
      ],
      simulation: "你沿着熟悉的实践方式前进，并在一次选择中看见新的可能。",
    });

    return parseAiOutput(worldlineLiteResultSchema, raw);
  }

  async generateRoutePlan(input: RoutePlanInput, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const validInput = routePlanInputSchema.parse(input);
    const domainText = `${validInput.path.title} ${validInput.path.goal}`.toLocaleLowerCase("zh-CN");
    const density = validInput.context.weeklyMinutes >= 300 ? 2 : 1;
    const actions = (items: string[]) => items.slice(0, density);

    const domain = domainText.includes("吉他")
      ? {
          capabilities: ["节奏稳定", "和弦转换", "完整演奏"],
          stages: [
            {
              order: 1,
              title: "稳定节拍",
              learningContent: "用节拍器建立可重复的基础节奏。",
              practiceActions: actions(["完成一轮慢速节拍练习", "录制并回听节奏练习"]),
              evidenceGuidance: "保存一段节奏连续的录音并写下中断位置。",
            },
            {
              order: 2,
              title: "和弦转换",
              learningContent: "在常用和弦之间保持动作连贯。",
              practiceActions: actions(["完成两组慢速和弦转换", "把转换放进四小节伴奏"]),
              evidenceGuidance: "保存一次转换清楚的短录音。",
            },
            {
              order: 3,
              title: "完整演奏",
              learningContent: "串联歌曲段落并保持稳定节奏。",
              practiceActions: actions(["完整演奏一首目标歌曲", "针对最不稳定段落单独练习"]),
              evidenceGuidance: "保留一次完整演奏录音与简短复盘。",
            },
          ],
        }
      : domainText.includes("编程") || domainText.includes("web")
        ? {
            capabilities: ["问题拆解", "项目交付", "独立调试"],
            stages: [
              {
                order: 1,
                title: "问题拆解",
                learningContent: "把需求转换为可验证的小功能。",
                practiceActions: actions(["拆解一个小功能", "为拆解结果写验收条件"]),
                evidenceGuidance: "保留功能清单和可运行的最小提交。",
              },
              {
                order: 2,
                title: "项目切片",
                learningContent: "交付一个端到端的小型 Web 切片。",
                practiceActions: actions(["完成一个数据到界面的切片", "补充一条行为测试"]),
                evidenceGuidance: "保存可运行链接或带测试的代码提交。",
              },
              {
                order: 3,
                title: "独立调试",
                learningContent: "根据症状定位并验证问题根因。",
                practiceActions: actions(["复现并修复一个真实问题", "记录排查路径"]),
                evidenceGuidance: "保留失败测试、修复提交和验证结果。",
              },
            ],
          }
        : domainText.includes("拖延")
          ? {
              capabilities: ["识别触发", "缩小启动门槛", "保留真实反馈"],
              stages: [
                {
                  order: 1,
                  title: "观察启动阻力",
                  learningContent: "记录具体情境，不把一次停滞定义为人格。",
                  practiceActions: actions(["记录一次没有开始的具体情境", "写下当时最小可行动作"]),
                  evidenceGuidance: "保留包含时间、情境和实际反应的足迹。",
                },
                {
                  order: 2,
                  title: "缩小启动门槛",
                  learningContent: "把目标缩小为可以立即开始的动作。",
                  practiceActions: actions(["完成一次十分钟启动", "比较启动前后的阻力"]),
                  evidenceGuidance: "记录是否开始、实际投入时间和下一次调整。",
                },
                {
                  order: 3,
                  title: "稳定启动反馈",
                  learningContent: "用多次真实记录寻找有效条件。",
                  practiceActions: actions(["重复一次有效启动方式", "复盘一次无效方式"]),
                  evidenceGuidance: "保留至少两次可比较的启动足迹。",
                },
              ],
            }
          : {
              capabilities: ["建立反馈", "持续实践", "独立验证"],
              stages: [
                {
                  order: 1,
                  title: "建立反馈",
                  learningContent: "从当前阶段完成一次可回顾实践。",
                  practiceActions: actions(["完成一次短实践", "记录实践后的变化"]),
                  evidenceGuidance: "保存一次具体行动及结果。",
                },
                {
                  order: 2,
                  title: "持续实践",
                  learningContent: "围绕目标重复有效做法。",
                  practiceActions: actions(["重复一次有效方法", "调整一个困难点"]),
                  evidenceGuidance: "保留可比较的两次实践证据。",
                },
                {
                  order: 3,
                  title: "独立验证",
                  learningContent: "在真实情境中独立完成目标。",
                  practiceActions: actions(["完成一次独立应用", "写下结果复盘"]),
                  evidenceGuidance: "保存真实结果和复盘。",
                },
              ],
            };

    const raw = this.selectRaw({
      goal: validInput.path.goal,
      capabilities: domain.capabilities,
      stages: domain.stages,
      contextSummary: `基于“${validInput.path.currentStage.title}”、每周 ${validInput.context.weeklyMinutes} 分钟和 ${validInput.recentTraces.length} 条近期足迹。`,
      uncertainties: validInput.recentTraces.length
        ? ["建议仍需用下一次真实行动验证。"]
        : ["近期足迹不足，先用小行动建立反馈。"],
    });

    return parseAiOutput(routePlanDraftSchema, raw);
  }

  async generateNextActions(input: NextActionsInput, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const validInput = nextActionsInputSchema.parse(input);
    const density = validInput.availableMinutes >= 90
      ? 3
      : validInput.availableMinutes >= 45
        ? 2
        : 1;
    const minutesPerAction = Math.max(
      5,
      Math.min(20, Math.floor(validInput.availableMinutes / density)),
    );
    const stageTitle = validInput.path.currentStage.title;
    const candidates = [
      {
        title: `完成一次「${stageTitle}」聚焦练习`,
        why: "先用一个边界清楚的动作，为当前阶段建立真实反馈。",
        minutes: minutesPerAction,
        evidencePrompt: `记录这次「${stageTitle}」练习做了什么、在哪里中断或变顺。`,
      },
      {
        title: "回看结果并标记一个调整点",
        why: "把刚得到的反馈转成下一次能直接使用的调整。",
        minutes: minutesPerAction,
        evidencePrompt: "写下一个要保留的做法，以及下一次只调整的一个位置。",
      },
      {
        title: "在稍有变化的场景中再做一轮",
        why: "用一次小变化检查当前能力是否可以迁移。",
        minutes: minutesPerAction,
        evidencePrompt: "记录变化后的结果，并对比上一轮最明显的差异。",
      },
    ];
    const hasTrace = validInput.recentTraces.length > 0;
    const raw = this.selectRaw({
      contextNote: hasTrace
        ? `结合当前阶段「${stageTitle}」和最近一次真实足迹。`
        : `结合当前阶段「${stageTitle}」；尚无近期足迹，因此先建立一条可观察反馈。`,
      usedTraceIndexes: hasTrace ? [0] : [],
      actions: candidates.slice(0, density),
    });

    return parseAiOutput(
      nextActionsResultSchemaFor({
        availableMinutes: validInput.availableMinutes,
        traceCount: validInput.recentTraces.length,
      }),
      raw,
    );
  }

  async generateProfileCandidates(
    input: ProfileCandidateInput,
    signal?: AbortSignal,
  ) {
    this.assertRequestCanRun(signal);
    const validInput = profileCandidateInputSchema.parse(input);
    const isSupported = validInput.evidence.length >= 2;
    const usedEvidenceIndexes = isSupported ? [0, 1] : [0];
    const raw = this.selectRaw({
      candidates: [
        {
          category: "skill",
          statement: isSupported
            ? "多次记录支持这项实践正在形成更清晰的结构"
            : "这项实践可能正在形成更清晰的结构",
          normalizedTopic: "实践结构改善",
          classification: isSupported
            ? "evidence_inference"
            : "uncertain_inference",
          usedEvidenceIndexes,
          limitation: isSupported
            ? "仍需后续真实实践继续验证是否稳定"
            : "目前只有一条直接证据，不能判断为稳定能力",
        },
      ],
    });

    return parseAiOutput(
      profileCandidatesResultSchemaFor({
        evidenceCount: validInput.evidence.length,
      }),
      raw,
    );
  }

  private assertRequestCanRun(signal?: AbortSignal) {
    if (signal?.aborted || this.options.mode === "timeout") {
      throw new AiProviderTimeoutError();
    }
  }

  private selectRaw(validValue: unknown) {
    if (this.options.mode === "invalid") {
      return { invalid: true };
    }
    if (this.options.mode === "empty") {
      return null;
    }
    if (this.options.mode && this.options.mode !== "success") {
      throw new AiProviderOutputError();
    }
    return validValue;
  }
}
