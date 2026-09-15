import { BookOpen, Guitar, Laptop, Palette } from "lucide-react";

export function PathIcon({ title, size = 30, className }: { title: string; size?: number; className?: string }) {
  const Icon = /吉他|guitar/i.test(title) ? Guitar : /编程|代码|coding|programming/i.test(title) ? Laptop : /绘画|画画|painting|drawing/i.test(title) ? Palette : BookOpen;
  return <Icon aria-hidden="true" size={size} strokeWidth={1.5} className={className} />;
}
