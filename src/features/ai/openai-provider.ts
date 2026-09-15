import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { ZodError } from "zod";

import {
  AiProviderOutputError,
  AiProviderSensitiveContextError,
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
  nextActionsResultSchema,
  nextActionsResultSchemaFor,
  routePlanDraftSchema,
  routePlanInputSchema,
  type NextActionsInput,
  type RoutePlanInput,
} from "@/features/companion/schemas";
import {
  type ProfileCandidateInput,
  type ProfileCandidatesResult,
} from "@/features/digital-self/schemas";
import type {
  LifeRelationCandidates,
  LifeRelationContext,
} from "@/features/digital-self/relation-schema";
import type { DigitalSelfAnswer, DigitalSelfQuestionInput } from "@/features/digital-self/question-schema";

interface OpenAiProviderOptions {
  apiKey: string;
  model?: string;
  baseURL?: string;
}

export class OpenAiProvider implements AiProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor({ apiKey, model = "gpt-5.6", baseURL }: OpenAiProviderOptions) {
    this.client = new OpenAI({ apiKey, baseURL });
    this.model = model;
  }

  async generatePathDraft(input: PathDraftInput, signal?: AbortSignal) {
    const validInput = pathDraftInputSchema.parse(input);

    try {
      const response = await this.client.responses.parse(
        {
          model: this.model,
          instructions:
            "你是万径 Everpath 的路径草案助手。生成可编辑、可验证且不使用百分比进度的成长路径。",
          input: JSON.stringify(validInput),
          text: {
            format: zodTextFormat(pathDraftSchema, "everpath_path_draft"),
          },
        },
        { signal },
      );

      return parseAiOutput(pathDraftSchema, response.output_parsed);
    } catch (error) {
      if (error instanceof OpenAI.APIConnectionTimeoutError || signal?.aborted) {
        throw new AiProviderTimeoutError();
      }
      if (error instanceof ZodError || error instanceof SyntaxError) {
        throw new AiProviderOutputError({ cause: error });
      }
      throw error;
    }
  }

  async generateWorldlineLite(input: WorldlineLiteInput, signal?: AbortSignal) {
    const validInput = worldlineLiteInputSchema.parse(input);

    try {
      const response = await this.client.responses.parse(
        {
          model: this.model,
          instructions:
            "你是万径 Everpath 的世界线推演助手。现实依据与虚构推演必须清楚分开，只引用输入中的真实资料。",
          input: JSON.stringify(validInput),
          text: {
            format: zodTextFormat(
              worldlineLiteResultSchema,
              "everpath_worldline_lite",
            ),
          },
        },
        { signal },
      );

      return parseAiOutput(worldlineLiteResultSchema, response.output_parsed);
    } catch (error) {
      if (error instanceof OpenAI.APIConnectionTimeoutError || signal?.aborted) {
        throw new AiProviderTimeoutError();
      }
      if (error instanceof ZodError || error instanceof SyntaxError) {
        throw new AiProviderOutputError({ cause: error });
      }
      throw error;
    }
  }

  async generateRoutePlan(input: RoutePlanInput, signal?: AbortSignal) {
    const validInput = routePlanInputSchema.parse(input);

    try {
      const response = await this.client.responses.parse(
        {
          model: this.model,
          instructions:
            "你是万径 Everpath 的路线规划助手。只基于输入中的当前 Path、当前阶段、规划上下文和有限近期足迹，输出领域相关、可编辑、可验证的路线。每阶段提供具体学习内容、一到三个实践行动和证据建议。时间投入只影响行动密度，不生成精确完成日期。不要自动进境，不要诊断用户，也不要修改正式 Path。",
          input: JSON.stringify(validInput),
          text: {
            format: zodTextFormat(routePlanDraftSchema, "everpath_route_plan"),
          },
        },
        { signal },
      );

      return parseAiOutput(routePlanDraftSchema, response.output_parsed);
    } catch (error) {
      if (error instanceof OpenAI.APIConnectionTimeoutError || signal?.aborted) {
        throw new AiProviderTimeoutError();
      }
      if (error instanceof ZodError || error instanceof SyntaxError) {
        throw new AiProviderOutputError({ cause: error });
      }
      throw error;
    }
  }

  async generateNextActions(input: NextActionsInput, signal?: AbortSignal) {
    const validInput = nextActionsInputSchema.parse(input);

    try {
      const response = await this.client.responses.parse(
        {
          model: this.model,
          instructions:
            "你是万径 Everpath 的下一步行动助手。只基于当前 Path、当前阶段、可用分钟数和最多五条近期足迹，输出一到三条能在时间内完成的具体行动。每条说明做什么、为什么、建议分钟数和适合记录的真实证据。明确引用输入中实际使用的足迹索引；没有足迹时如实说明。不要输出完成状态、进度百分比、自动进境、诊断或精确完成日期。",
          input: JSON.stringify(validInput),
          text: {
            format: zodTextFormat(nextActionsResultSchema, "everpath_next_actions"),
          },
        },
        { signal },
      );

      return parseAiOutput(
        nextActionsResultSchemaFor({
          availableMinutes: validInput.availableMinutes,
          traceCount: validInput.recentTraces.length,
        }),
        response.output_parsed,
      );
    } catch (error) {
      if (error instanceof OpenAI.APIConnectionTimeoutError || signal?.aborted) {
        throw new AiProviderTimeoutError();
      }
      if (error instanceof ZodError || error instanceof SyntaxError) {
        throw new AiProviderOutputError({ cause: error });
      }
      throw error;
    }
  }

  async generateProfileCandidates(
    input: ProfileCandidateInput,
    signal?: AbortSignal,
  ): Promise<ProfileCandidatesResult> {
    void input;
    void signal;
    throw new AiProviderSensitiveContextError();
  }

  async generateLifeRelationCandidates(
    input: LifeRelationContext,
    signal?: AbortSignal,
  ): Promise<LifeRelationCandidates> {
    void input;
    void signal;
    throw new AiProviderSensitiveContextError();
  }

  async answerDigitalSelfQuestion(input: DigitalSelfQuestionInput, signal?: AbortSignal): Promise<DigitalSelfAnswer> {
    void input; void signal; throw new AiProviderSensitiveContextError();
  }
}
