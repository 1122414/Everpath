"use client";

import { RouteError } from "@/components/layout/route-states";

export default function LifeError({ reset }: { reset: () => void }) {
  return <RouteError message="人生时间轴暂时读取失败，请重新加载。" reset={reset} />;
}
