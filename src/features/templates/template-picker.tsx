"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { PathForm } from "@/features/paths/path-form";
import { PATH_TYPE_LABELS } from "@/features/paths/types";

import type { OfficialPathTemplate } from "./types";

const CARD_ACCENTS = [
  "border-l-[var(--brand-primary)]",
  "border-l-[var(--gold-500)]",
  "border-l-[var(--coral-500)]",
];

export function TemplatePicker({ templates }: { templates: OfficialPathTemplate[] }) {
  const [selected, setSelected] = useState<OfficialPathTemplate | null>(null);

  if (selected) {
    return (
      <section className="grid gap-6" aria-labelledby="template-draft-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--brand-primary)]">
              {selected.source} · v{selected.version}
            </p>
            <h2 id="template-draft-heading" className="mt-1 text-2xl font-semibold">
              编辑官方模板草案
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              模板只提供起点。名称、类型、目标和每个阶段都可修改，确认后才会建立 Path。
            </p>
          </div>
          <Button type="button" variant="ghost" onClick={() => setSelected(null)}>
            返回模板列表
          </Button>
        </div>
        <PathForm
          key={`${selected.key}@${selected.version}`}
          initialValues={{
            title: selected.title,
            type: selected.type,
            goal: selected.goal,
            stages: selected.stages.map((stage) => ({
              title: stage.title,
              description: stage.description,
              completionCriteria: stage.completionCriteria,
            })),
          }}
          templateReference={{ key: selected.key, version: selected.version }}
        />
      </section>
    );
  }

  return (
    <section className="grid gap-5" aria-labelledby="official-templates-heading">
      <div>
        <p className="text-sm font-semibold text-[var(--brand-primary)]">也可以从成熟起点开始</p>
        <h2 id="official-templates-heading" className="mt-1 text-2xl font-semibold">
          三套官方 Path 模板
        </h2>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          每套模板面向不同领域，选中后仍由你决定最终路线。
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {templates.map((template, index) => (
          <article
            key={`${template.key}@${template.version}`}
            className={`flex flex-col rounded-[var(--radius-card)] border border-l-4 border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-control)] ${CARD_ACCENTS[index % CARD_ACCENTS.length]}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Tag status="success">{PATH_TYPE_LABELS[template.type]}</Tag>
              <span className="text-xs text-[var(--text-secondary)]">
                {template.source} · v{template.version}
              </span>
            </div>
            <h3 className="mt-4 text-xl font-semibold">{template.title}</h3>
            <p className="mt-3 flex-1 text-sm leading-6 text-[var(--text-secondary)]">
              {template.summary}
            </p>
            <div className="mt-4 flex flex-wrap gap-2" aria-label={`${template.title}资源分类`}>
              {template.resourceCategories.map((category) => (
                <span key={category} className="rounded-full bg-[var(--bg-surface-soft)] px-2.5 py-1 text-xs">
                  {category}
                </span>
              ))}
            </div>
            <Button
              type="button"
              className="mt-5"
              variant="secondary"
              aria-label={`使用${template.title}`}
              onClick={() => setSelected(template)}
            >
              使用这套模板
            </Button>
          </article>
        ))}
      </div>
    </section>
  );
}
