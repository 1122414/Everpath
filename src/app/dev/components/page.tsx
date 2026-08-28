"use client";

import {
  CheckCircle2,
  Compass,
  Milestone,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { Textarea } from "@/components/ui/textarea";
import { ToastProvider, useToast } from "@/components/ui/toast";

function ShowcaseContent() {
  const { toast } = useToast();

  return (
    <main className="min-h-screen bg-[var(--bg-page)] px-4 py-10 text-[var(--text-primary)] sm:px-8 sm:py-16">
      <div className="mx-auto grid w-full max-w-6xl gap-10">
        <header className="max-w-3xl">
          <p className="text-[13px] font-semibold tracking-[0.2em] text-[var(--brand-primary)]">
            EVERPATH FOUNDATIONS
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            组件基线
          </h1>
          <p className="mt-4 leading-7 text-[var(--text-secondary)]">
            Phase 0 内部陈列页，用于检查语义色、交互状态、键盘焦点与响应式布局。
          </p>
        </header>

        <section aria-labelledby="buttons-heading" className="showcase-card">
          <h2 id="buttons-heading" className="showcase-title">按钮与状态</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button>主要操作</Button>
            <Button variant="secondary">次要操作</Button>
            <Button variant="ghost">幽灵操作</Button>
            <Button disabled>不可用</Button>
            <Button loading>保存中</Button>
            <Button variant="danger">危险操作</Button>
          </div>
        </section>

        <section aria-labelledby="forms-heading" className="showcase-card">
          <h2 id="forms-heading" className="showcase-title">表单</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Input label="路径名称" placeholder="例如：成为可靠的前端工程师" />
            <Input
              label="当前目标"
              defaultValue="完成 Phase 1"
              error="请写得更具体一些。"
            />
            <Textarea
              className="md:col-span-2"
              label="为什么想走这条路？"
              description="这段说明会帮助你以后理解当时的选择。"
              placeholder="记录你的动机与期待"
            />
          </div>
        </section>

        <section aria-labelledby="tags-heading" className="showcase-card">
          <h2 id="tags-heading" className="showcase-title">记录语义</h2>
          <div className="flex flex-wrap gap-2">
            <Tag icon={Compass}>普通记录</Tag>
            <Tag icon={CheckCircle2} status="success">当前路径</Tag>
            <Tag icon={Milestone} status="milestone">人生节点</Tag>
            <Tag status="belief">新的认识</Tag>
            <Tag status="correction">修正项</Tag>
            <Tag icon={Sparkles} status="worldline">世界线</Tag>
          </div>
        </section>

        <section aria-labelledby="overlays-heading" className="showcase-card">
          <h2 id="overlays-heading" className="showcase-title">覆盖层与反馈</h2>
          <div className="flex flex-wrap gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary">打开 Dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>创建一条路径</DialogTitle>
                  <DialogDescription>先写下方向，阶段之后仍可调整。</DialogDescription>
                </DialogHeader>
                <Input label="路径名称" />
                <DialogFooter>
                  <Button>继续</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Drawer>
              <DrawerTrigger asChild>
                <Button variant="secondary">打开 Drawer</Button>
              </DrawerTrigger>
              <DrawerContent>
                <div className="grid gap-5 pr-10">
                  <div>
                    <DrawerTitle className="text-xl font-semibold">快速记录</DrawerTitle>
                    <DrawerDescription className="mt-2 text-sm text-[var(--text-secondary)]">
                      移动端从底部展开，桌面端从右侧展开。
                    </DrawerDescription>
                  </div>
                  <Textarea label="此刻发生了什么？" />
                  <Button>保存记录</Button>
                </div>
              </DrawerContent>
            </Drawer>

            <Button
              variant="secondary"
              onClick={() =>
                toast({
                  title: "记录已保存",
                  description: "你可以稍后将它关联到一条路径。",
                  tone: "success",
                })
              }
            >
              显示 Toast
            </Button>
          </div>
        </section>

        <section aria-labelledby="loading-heading" className="showcase-card">
          <h2 id="loading-heading" className="showcase-title">加载状态</h2>
          <div className="grid max-w-xl gap-3" aria-label="内容加载中">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function ComponentsPage() {
  return (
    <ToastProvider>
      <ShowcaseContent />
    </ToastProvider>
  );
}
