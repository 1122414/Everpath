import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { ZodError } from "zod";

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

interface OpenAiProviderOptions {
  apiKey: string;
  model?: string;
}

export class OpenAiProvider implements AiProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor({ apiKey, model = "gpt-5.6" }: OpenAiProviderOptions) {
    this.client = new OpenAI({ apiKey });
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
}
