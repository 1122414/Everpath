"use client";

import { RouteError } from "@/components/layout/route-states";

export default function PathDetailError({ reset }: { reset: () => void }) {
  return <RouteError message="这条 Path 暂时读取失败，请重新加载。" reset={reset} />;
}
