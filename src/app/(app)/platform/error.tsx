"use client";

import { RouteError } from "@/components/layout/route-states";

export default function PlatformError({reset}:{reset:()=>void}){return <RouteError message="平台工作台暂时读取失败，请重新加载。" reset={reset}/>;}
