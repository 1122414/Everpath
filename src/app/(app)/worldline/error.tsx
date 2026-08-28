"use client";

import { RouteError } from "@/components/layout/route-states";

export default function WorldlineError({ reset }: { reset: () => void }) {
  return <RouteError message="Worldline 暂时读取失败，请重新加载。" reset={reset} />;
}
