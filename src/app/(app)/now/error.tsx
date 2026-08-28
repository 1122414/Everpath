"use client";

import { RouteError } from "@/components/layout/route-states";

export default function NowError({ reset }: { reset: () => void }) {
  return <RouteError message="此刻的档案暂时读取失败，请重新加载。" reset={reset} />;
}
