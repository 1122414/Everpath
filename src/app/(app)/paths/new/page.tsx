import { PathForm } from "@/features/paths/path-form";

export default function NewPathPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-semibold text-[var(--brand-primary)]">手动建立</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">建立一条新的 Path</h1>
      <p className="mt-3 leading-7 text-[var(--text-secondary)]">
        先写下目标，再设置属于这条路的阶段。阶段可以描述目标与进境依据。
      </p>
      <div className="mt-8">
        <PathForm />
      </div>
    </div>
  );
}
