# 平面水彩手绘 UI

使用内置 imagegen 生成，参考彩铅手帐风格，但移除书本外框、中缝、书脊与页边。

![此刻页面](01-now.png)

一条关注路径展开，其余以目录呈现，保留搜索、状态筛选和全部路径入口。图中内容为设计示例；尚未实现产品界面，插画与文字仍为同一张栅格图。

视觉检查：无中央书页线、无书本外框；主要路径和多路径目录均呈现。

## 完整提示词

```text
Use case: ui-mockup. Create ONE polished full-screen desktop UI concept for Everpath 万径, landscape 16:9. Reference image is STYLE REFERENCE ONLY, NOT layout to copy. Preserve its lovely colored-pencil watercolor illustrations, black hand-drawn contour line, warm cream subtle paper grain, sage and faded blue washes, terracotta accents, charming handwritten Chinese headlines, tasteful taped note details. CRITICAL user request: NOT A BOOK. Entire viewport is ONE FLAT continuous seamless off-white canvas edge to edge. Absolutely NO center crease, NO spine, NO gutter shadow, NO vertical center divider, NO two pages, NO page edges, NO rounded book outline, NO physical book mockup, NO stacked sheets around viewport, NO perspective. NOT a generic white SaaS dashboard. Keep artistry without dense clutter.
Content composition: compact full-width top nav with 万径 Everpath on left; 此刻 路径 人生 世界线 as clean flat text tabs with watercolor underline for 此刻; date 2026.09.09 and simple avatar at right.
Below nav airy short introduction full width: “此刻，走在自己的路上” and small “慢一点，也没关系。” A delicate watercolor mountain landscape at upper right occupying at most 12 percent of screen.
Main area asymmetric 65/35 layout separated ONLY BY WHITESPACE, no vertical border. Left features ONE focused path labeled tiny “当前关注” with brushwash heading “吉他 · 自娱弹唱”, subtitle “用音乐安放日常，让喜欢的歌，陪我走更远的路。” Three generous hand-drawn illustrated stages arranged horizontally guitar -> music notebook -> mountain flag, text “初识琴弦” “自如弹唱” “随心而奏”. Soft ochre handdrawn selection circle around central music notebook only. Under stages ONE elegant small watercolor paper-note action panel with “此刻：自如弹唱”, “把喜欢的歌，弹给自己听。” and terracotta “继续这条路 →” button; no oversized panels, no overlapping text.
Right is compact path directory, header “我的路径” with small “查看全部 12 →”, search line “搜索路径”, flat status tabs “进行中  暂放  已完成”. Show THREE compact tidy rows, each small handdrawn topic icon, title and current stage only, NOT full stage maps: book icon “英语 · 自在表达” / “当前：自信开口”; laptop icon “编程 · 独立创作” / “当前：动手实践”; leaf-pencil icon “绘画 · 观察日常” / “当前：线条练习”. Tiny link “＋ 建立路径” below, shows design supports many paths through directory not long canvas.
Bottom full-width light pencil horizontal rule with small “最近变化” and two short entries “昨天 · 留下一次练习足迹” and “09.07 · 重新理解长期主义”. Sage watercolor “＋ 记录足迹” compact action at right. Tiny understated “另一条世界线 →” link. Keep everything within one screen, no scrollbar. Approx 30% restful whitespace. Authentic illustrated journal aesthetic WITHOUT literal journal/book construction. Chinese text crisp and legible. No fake browser frame, no labels explaining design, no XP, no percentages, no badges. This must feel visually as rich and warm as reference, but organized with only one illustrated pathway and small directory for remaining paths.
```
