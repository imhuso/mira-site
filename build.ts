#!/usr/bin/env bun
/** Renders the English and Chinese pages from one template, plus the 404 page, into `dist`. */
import { appendFile, cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import themeData from "./data/themes.json";
import { THEMES } from "./themes.ts";

const SITE_URL = "https://getmira.cv";

/** Leave a link `null` until its target is public; the page then leaves it out. */
const LINKS: Readonly<Record<"github" | "docs" | "download", string | null>> = {
  github: "https://github.com/imhuso/mira",
  docs: "https://github.com/imhuso/mira#readme",
  download: "https://github.com/imhuso/mira/releases/latest",
};

type Pair = readonly [title: string, body: string];

interface Copy {
  readonly lang: "en" | "zh-CN";
  readonly path: string;
  readonly shots: string;
  readonly other: { readonly label: string; readonly href: string; readonly lang: string };
  readonly title: string;
  readonly description: string;
  readonly skip: string;
  readonly nav: { readonly flow: string; readonly features: string; readonly install: string };
  readonly headline: readonly [string, string];
  readonly lead: string;
  readonly download: string;
  readonly source: string;
  readonly see: string;
  readonly platform: string;
  readonly pending: string;
  readonly heroAlt: string;
  readonly sample: string;
  readonly flowTitle: string;
  readonly ask: Pair;
  readonly request: string;
  readonly team: Pair;
  readonly approve: Pair;
  readonly review: Pair;
  /** Wording inside the recreated app fragments; mirrors the desktop locales and sample data. */
  readonly ui: {
    readonly intent: string;
    readonly replay: string;
    readonly reply: string;
    readonly activity: string;
    readonly permission: string;
    readonly placeholder: string;
    readonly teamPanel: string;
    readonly running: string;
    readonly done: string;
    readonly agents: readonly (readonly [role: string, name: string, doing: string])[];
    readonly editFile: string;
    readonly deny: string;
    readonly instruct: string;
    readonly allowSession: string;
    readonly approve: string;
    readonly waiting: string;
    readonly approved: string;
    readonly reviewTab: string;
    readonly modified: string;
    readonly commitMessage: string;
    readonly commitAll: string;
    readonly threadTitle: string;
    readonly steps: readonly [ask: string, team: string, approve: string, review: string];
  };
  /** Short labels inside the feature, command and install drawings. */
  readonly art: {
    readonly decision: string;
    readonly blocker: string;
    readonly provider: string;
    readonly endpoint: string;
    readonly keychain: string;
    readonly runtime: readonly [string, string];
    readonly flowSame: string;
    readonly thread: readonly [string, string];
    readonly note: string;
    readonly plugins: readonly string[];
    readonly run: string;
    readonly applications: string;
    readonly apiKey: string;
  };
  readonly themesTitle: string;
  readonly themesBody: string;
  readonly themeAlt: string;
  readonly featuresTitle: string;
  readonly features: readonly Pair[];
  readonly cli: { readonly title: string; readonly body: string; readonly prompt: string; readonly commit: string };
  readonly installTitle: string;
  readonly install: readonly Pair[];
  /** Tech stack first, then what is available on each platform. */
  readonly specs: readonly Pair[];
  readonly docsLink: string;
  readonly license: string;
}

const PAGES: readonly Copy[] = [
  {
    lang: "en",
    path: "/",
    shots: "en",
    other: { label: "中文", href: "/zh/", lang: "zh-CN" },
    title: "Mira: your intent, realized by agents",
    description:
      "Mira is an open source, cross-platform desktop workspace for coding agents: they plan, write, review and test, and you approve what matters.",
    skip: "Skip to content",
    nav: { flow: "How it works", features: "Features", install: "Install" },
    headline: ["Your intent,", "realized by agents."],
    lead: "Mira is a desktop workspace where a team of coding agents writes, reviews and tests your code. You approve what matters.",
    download: "Download",
    source: "View on GitHub",
    see: "See how it works",
    platform: "Open source under MIT. Cross-platform by design: macOS on Apple silicon, plus early builds for Windows x64 and Linux x64.",
    pending: "The first public release is on its way.",
    heroAlt: "Mira with a finished thread in the middle and the resulting two-file diff open for review on the right",
    sample: "The Mira app with sample data.",
    flowTitle: "Follow one request from start to finish",
    ask: ["You say what you want", "Describe the outcome in your own words. Point to files with @ and call on skills with /."],
    request: "Concurrent reconcile() calls corrupt kernel state. Serialize them and add a concurrency test.",
    team: ["A team gets to work", "In team mode, a lead agent splits the job between coding, review and test agents. Each has its own role, and you can see what every one of them is doing."],
    approve: ["Nothing risky happens behind your back", "Pick how much freedom each thread gets. When an agent needs your approval, you see the exact edit or command first."],
    review: ["You review it, then it ships", "Read the whole change in one view, comment on lines, then stage, discard or commit without leaving the thread."],
    ui: {
      intent: "Serialize reconcile() and add a concurrency test.",
      replay: "Replay",
      reply: "I'll start with how reconcile() and dispose() are called across the kernel lifecycle.",
      activity: "Edited 1 file · Ran 1 command · Ran 1 search",
      permission: "Default",
      placeholder: "Ask anything, @ to mention, / for skills & commands",
      teamPanel: "Team",
      running: "Running",
      done: "Done",
      agents: [
        ["Coding", "Serialize the lifecycle", "Put reconcile() and dispose() on one queue"],
        ["Review", "Concurrency", "Reading packages/kernel/src/kernel.ts"],
        ["Tests", "Kernel suite", "bun run test packages/kernel"],
      ],
      editFile: "Edit file",
      deny: "Deny",
      instruct: "Add instructions",
      allowSession: "Allow session",
      approve: "Approve",
      waiting: "Waiting for you",
      approved: "Approved",
      reviewTab: "Review",
      modified: "Modified files",
      commitMessage: "Serialize the kernel lifecycle",
      commitAll: "Commit all",
      threadTitle: "Fix concurrent reconcile",
      steps: ["Ask", "Team", "Approve", "Review"],
    },
    art: {
      decision: "Decision made",
      blocker: "Blocked",
      provider: "Your provider",
      endpoint: "Compatible endpoint",
      keychain: "System key storage",
      runtime: ["Runtime A", "Runtime B"],
      flowSame: "Your workflow",
      thread: ["Earlier thread", "New thread"],
      note: "Project memory",
      plugins: ["Model sources", "Memory", "Issue tracking", "Notifications"],
      run: "Run",
      applications: "Applications",
      apiKey: "API key",
    },
    themesTitle: "Make it yours",
    themesBody: "Nine color themes, each in light and dark. Try a few.",
    themeAlt: "The Mira app in the {theme} theme",
    featuresTitle: "Built for the whole job",
    features: [
      ["Step away", "Unattended mode keeps a thread moving. The decisions it made and anything blocking it are waiting when you return."],
      ["Work in parallel", "Agents can use separate Git worktrees, so one task never overwrites another."],
      ["Bring any model", "Connect the providers you already use or any compatible endpoint. Keys go to your system's secure storage; Linux needs a keyring service."],
      ["Swap the engine", "The agent runtime is an adapter. Switch it and your workflow stays the same."],
      ["Remember context", "Project memory carries what matters from one thread to the next."],
      ["Turn parts on or off", "Model sources, memory, issue tracking and notifications are all plugins."],
    ],
    cli: {
      title: "Everything has a command",
      body: "The app and the mira command run the same operations. Script what you do by hand and watch the window keep up. The macOS app installs the command; the Windows and Linux packages do not yet.",
      prompt: "Add a concurrency test",
      commit: "Add concurrency test",
    },
    installTitle: "Get started",
    install: [
      ["Install Mira", "Download the package for your system. macOS: unzip and move to Applications. Windows: run the installer (SmartScreen may warn). Linux: install the .deb or run the AppImage."],
      ["Connect a model", "Mira doesn't include one. Add a provider in Settings with your own account or API key."],
      ["Open a project", "Choose a local folder and say what you want."],
    ],
    specs: [
      ["Tech stack", "Tauri 2 and Rust (desktop shell); TypeScript, React 19, Vite and Tailwind CSS 4 (interface); TypeScript on Bun, compiled into one executable (app core and the mira command); SQLite (local data)."],
      ["macOS on Apple silicon, 13 or later", "Supported, with in-app updates."],
      ["Windows x64 and Linux x64", "Early builds: packaged and checked automatically, not yet tried by hand on a real desktop. The Windows installer is not code-signed. Linux needs Ubuntu 22.04 or later, and secret-tool with a keyring service to save keys (the AppImage does not include it). Updates are manual downloads."],
      ["Intel Macs", "No package. Not verified."],
    ],
    docsLink: "Read the docs",
    license: "Open source under the MIT License.",
  },
  {
    lang: "zh-CN",
    path: "/zh/",
    shots: "zh",
    other: { label: "English", href: "/", lang: "en" },
    title: "Mira：你定意图，智能体来实现",
    description: "Mira 是一款开源、跨平台的编码智能体桌面工作台：智能体负责规划、编写、评审和测试，关键操作由你批准。",
    skip: "跳到正文",
    nav: { flow: "工作方式", features: "功能", install: "安装" },
    headline: ["你定意图，", "智能体来实现。"],
    lead: "Mira 是一个桌面工作台，由一组编码智能体替你编写、评审和测试代码，关键的地方由你点头。",
    download: "下载",
    source: "在 GitHub 上查看",
    see: "看看它怎么工作",
    platform: "以 MIT 许可证开源。Mira 按跨平台设计：支持 Apple 芯片的 macOS，另有 Windows x64 和 Linux x64 早期版本。",
    pending: "首个公开版本即将发布。",
    heroAlt: "Mira 界面：中间是已完成的会话，右侧是待审阅的两个文件改动",
    sample: "Mira 应用界面，内容为示例数据。",
    flowTitle: "跟着一个需求，从头走到尾",
    ask: ["你说想要什么", "用自己的话描述结果。用 @ 指定文件，用 / 调用技能。"],
    request: "kernel 的 reconcile() 并发调用会把状态搞乱，给它加串行化，并补一个并发测试。",
    team: ["一个团队开始干活", "在团队模式下，主控智能体把任务拆给编码、评审和测试角色。每个成员在做什么，你都看得到。"],
    approve: ["有风险的事，不会背着你做", "每个会话给多大自由度由你定。智能体需要批准时，你会先看到具体的改动或命令。"],
    review: ["你审阅完，再提交", "在一个视图里看完全部改动，按行批注，再暂存、放弃或提交，不用离开会话。"],
    ui: {
      intent: "给 reconcile() 加串行化，再补一个并发测试。",
      replay: "重播",
      reply: "我先检查 reconcile() 与 dispose() 在内核生命周期中的调用路径。",
      activity: "编辑 1 个文件 · 运行 1 条命令 · 检索 1 次",
      permission: "默认",
      placeholder: "描述要做的事，@ 提及上下文，/ 调用技能或命令",
      teamPanel: "团队协作",
      running: "运行中",
      done: "已完成",
      agents: [
        ["编码", "生命周期串行化", "让 reconcile() 和 dispose() 共用一个队列"],
        ["评审", "并发安全", "正在读取 packages/kernel/src/kernel.ts"],
        ["测试", "内核用例", "bun run test packages/kernel"],
      ],
      editFile: "编辑文件",
      deny: "拒绝",
      instruct: "补充指示",
      allowSession: "本会话允许",
      approve: "批准",
      waiting: "等你决定",
      approved: "已批准",
      reviewTab: "代码审阅",
      modified: "改动文件",
      commitMessage: "串行化内核生命周期",
      commitAll: "暂存并提交",
      threadTitle: "修复 reconcile 并发重入",
      steps: ["提需求", "组队", "批准", "审阅"],
    },
    art: {
      decision: "已做决定",
      blocker: "遇到阻塞",
      provider: "你的模型服务",
      endpoint: "兼容接口",
      keychain: "系统密钥存储",
      runtime: ["运行时 A", "运行时 B"],
      flowSame: "你的工作流程",
      thread: ["之前的会话", "新会话"],
      note: "项目记忆",
      plugins: ["模型来源", "记忆", "Issue 跟踪", "通知"],
      run: "运行",
      applications: "应用程序",
      apiKey: "API 密钥",
    },
    themesTitle: "换成你喜欢的样子",
    themesBody: "九套配色，每套都有浅色和深色。点几个试试。",
    themeAlt: "使用「{theme}」配色的 Mira 应用",
    featuresTitle: "从开工到收尾都照顾到",
    features: [
      ["放心离开", "无人值守模式会让会话继续推进。它做过的决定和遇到的阻塞，回来就能看到。"],
      ["并行推进", "智能体可以使用各自的 Git worktree，一个任务不会覆盖另一个。"],
      ["模型随你选", "接入你已在使用的模型服务，或任何兼容的接口。密钥保存在系统的安全存储中，Linux 需要密钥环服务。"],
      ["引擎可替换", "智能体运行时只是一个适配器，换掉它，你的工作流程不变。"],
      ["记得上下文", "项目记忆会把重要信息从一个会话带到下一个。"],
      ["按需开关", "模型来源、记忆、Issue 跟踪和通知都是插件。"],
    ],
    cli: {
      title: "每个操作都有对应的命令",
      body: "应用和 mira 命令执行的是同一套操作。把手动做的事写成脚本，窗口会同步更新。macOS 应用会安装该命令，Windows 和 Linux 安装包目前不会。",
      prompt: "补一个并发测试",
      commit: "补充并发测试",
    },
    installTitle: "开始使用",
    install: [
      ["安装 Mira", "下载适合你系统的安装包。macOS：解压后拖进「应用程序」；Windows：运行安装程序（SmartScreen 可能警告）；Linux：安装 .deb 或运行 AppImage。"],
      ["连接模型", "Mira 不自带模型。请在设置中用自己的账号或 API 密钥添加模型服务。"],
      ["打开项目", "选择一个本地文件夹，说出你想做什么。"],
    ],
    specs: [
      ["技术栈", "Tauri 2 和 Rust（桌面外壳）；TypeScript、React 19、Vite 和 Tailwind CSS 4（界面）；运行在 Bun 上的 TypeScript，编译为单个可执行文件（核心程序和 mira 命令）；SQLite（本地数据）。"],
      ["macOS（Apple 芯片，13 及以上）", "支持，可在应用内更新。"],
      ["Windows x64 和 Linux x64", "早期版本：安装包自动构建和检查，还没有在真实桌面上手动试用过。Windows 安装程序没有代码签名。Linux 需要 Ubuntu 22.04 或更高版本；保存密钥需要 secret-tool 和密钥环服务（AppImage 不自带）。更新需手动下载。"],
      ["Intel 芯片的 Mac", "没有安装包，未经验证。"],
    ],
    docsLink: "阅读文档",
    license: "以 MIT 许可证开源。",
  },
];

const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const link = (href: string | null, label: string, cls: string) =>
  href ? `<a class="${cls}" href="${esc(href)}">${esc(label)}</a>` : "";

/** The four-point star of the app icon, drawn in a 392-unit box. */
const STAR = "M196 0C219.5 172.5 219.5 172.5 392 196C219.5 219.5 219.5 219.5 196 392C172.5 219.5 172.5 219.5 0 196C172.5 172.5 172.5 172.5 196 0Z";
const star = (cls: string) => `<svg class="${cls}" viewBox="0 0 392 392" aria-hidden="true"><path d="${STAR}"/></svg>`;

/** Animation delays are classes, not style attributes. Unit: 100ms. */
const DELAYS = 30;
/** Upper bound on the characters of one typed line. */
const CHARS = 140;

const chars = (text: string) => [...text].map((c, i) => `<i class="ch c${i}">${esc(c)}</i>`).join("");

const replay = (p: Copy) => `<button type="button" class="replay">${esc(p.ui.replay)}</button>`;

function hero(p: Copy): string {
  const ready = LINKS.download !== null;
  return `<section class="hero">
<div class="wrap intro">
<h1><span><b>${esc(p.headline[0])}</b></span> <span><b>${esc(p.headline[1])}</b></span></h1>
<div class="pitch">
<p class="lead">${esc(p.lead)}</p>
<div class="actions">${link(LINKS.download, p.download, "btn primary")}${link(LINKS.github, p.source, "btn")}${ready ? "" : `<a class="btn primary" href="#flow">${esc(p.see)}</a>`}</div>
<p class="note">${ready ? "" : `${esc(p.pending)} `}${esc(p.platform)}</p>
</div>
</div>
<div class="demo" data-replay>
<div class="wrap track">
<p class="intent"><span class="sr">${esc(p.ui.intent)}</span><span aria-hidden="true">${chars(p.ui.intent)}</span><i class="send" aria-hidden="true">↑</i></p>
<div class="path" aria-hidden="true">
<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 100Q50 0 100 0"/></svg>
<div class="mx"><div class="my"><i></i></div></div>
</div>
<div class="goal" aria-hidden="true"><i class="ring"></i>${star("star")}</div>
</div>
<figure class="window">
<div class="screen">
<picture><source media="(max-width: 600px)" srcset="/shots/window-narrow-${p.shots}.webp" width="920" height="1120"><img src="/shots/window-${p.shots}.webp" width="2880" height="1800" alt="${esc(p.heroAlt)}" fetchpriority="high"></picture>
<i class="veil v1" aria-hidden="true"></i><i class="veil v2" aria-hidden="true"></i><i class="veil v3" aria-hidden="true"></i>
</div>
<figcaption>${esc(p.sample)} ${replay(p)}</figcaption>
</figure>
</div>
</section>`;
}

function askScene(p: Copy): string {
  return `<div class="ask-log">
<p class="bubble">${esc(p.request)}</p>
<p class="reply">${esc(p.ui.reply)}</p>
<p class="activity">${esc(p.ui.activity)}</p>
</div>
<div class="composer" aria-hidden="true">
<div class="field"><p class="hint">${esc(p.ui.placeholder)}</p><p class="draft">${chars(p.request)}</p></div>
<div class="tools"><span>＋</span><span>${esc(p.ui.permission)}</span><i class="send">↑</i></div>
</div>`;
}

function teamScene(p: Copy): string {
  return `${carry(1, p.ui.intent)}
<p class="panel-head">${esc(p.ui.teamPanel)}</p>
<svg class="fork" viewBox="0 0 300 44" preserveAspectRatio="none" aria-hidden="true"><path d="M150 0C150 30 36 14 36 44M150 0V44M150 0C150 30 264 14 264 44"/></svg>
<ul class="agents">${p.ui.agents
    .map(
      ([role, name, doing], i) => `<li class="agent g${i}"><span class="role">${esc(role)}</span><strong>${esc(name)}</strong><span class="state"><i class="busy" aria-hidden="true">${esc(p.ui.running)}</i><i class="ok">${esc(p.ui.done)}</i></span><code>${esc(doing)}</code><span class="meter" aria-hidden="true"><i></i></span></li>`,
    )
    .join("")}</ul>`;
}

function line(kind: "" | "add" | "del", n: number, code: string, delay = 0): string {
  const sign = kind === "add" ? "+" : kind === "del" ? "−" : " ";
  return `<span class="ln ${kind}${delay ? ` d${delay}` : ""}"><i>${n}</i><b>${sign}</b>${esc(code)}</span>`;
}

/** What the previous step handed over, so the four scenes read as one thread. */
const carry = (step: number, text: string) => `<p class="carry"><b>${step}</b><span>${esc(text)}</span></p>`;

const windowBar = (title: string) => `<p class="chrome" aria-hidden="true"><i></i><i></i><i></i><span>${esc(title)}</span></p>`;

function approveScene(p: Copy): string {
  return `${carry(2, `${p.ui.agents[0]![0]} · ${p.ui.agents[0]![1]}`)}
<p class="status"><span class="wait" aria-hidden="true">${esc(p.ui.waiting)}</span><span class="yes">✓ ${esc(p.ui.approved)}</span></p>
<div class="card">
<p class="card-head">${esc(p.ui.editFile)}</p>
<p class="file">packages/kernel/src/kernel.ts <em>+2</em> <s>−1</s></p>
<div class="code">${line("", 230, "reconcile(): Promise<void> {")}${line("del", 231, "  return this.runReconcile();")}${line("add", 231, "  return this.enqueueLifecycle(")}${line("add", 232, "    () => this.runReconcile());")}${line("", 233, "}")}</div>
<div class="choices" aria-hidden="true"><span class="deny">${esc(p.ui.deny)} <kbd>Esc</kbd></span><span class="more">${esc(p.ui.instruct)}</span><span class="allow">${esc(p.ui.allowSession)}</span><span class="go">${esc(p.ui.approve)} <kbd>↵</kbd></span></div>
<svg class="cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l16 11-7 1 4 7-4 2-4-7-5 4z"/></svg>
</div>`;
}

function reviewScene(p: Copy): string {
  return `${carry(3, `✓ ${p.ui.approved} · packages/kernel/src/kernel.ts`)}
<p class="panel-head tabs"><span>${esc(p.ui.reviewTab)} <small>2</small></span><span>${esc(p.ui.modified)} <em>+9</em> <s>−1</s></span></p>
<div class="card">
<p class="file">packages/kernel/src/kernel.ts <em>+7</em> <s>−1</s></p>
<div class="code">${line("", 230, "reconcile(): Promise<void> {", 2)}${line("del", 231, "  return this.runReconcile();", 5)}${line("add", 231, "  return this.enqueueLifecycle(", 8)}${line("add", 232, "    () => this.runReconcile());", 11)}${line("add", 233, "}", 13)}${line("add", 234, "dispose(): Promise<void> {", 15)}${line("add", 235, "  return this.enqueueLifecycle(", 17)}${line("add", 236, "    () => this.runDispose());", 19)}${line("add", 237, "}", 20)}</div>
</div>
<div class="card second d22">
<p class="file">packages/app/src/session-service.ts <em>+2</em></p>
<div class="code">${line("add", 161, "const store = this.getStore();", 24)}${line("add", 162, "if (!store) return;", 26)}</div>
</div>
<div class="commit" aria-hidden="true"><span class="message">${esc(p.ui.commitMessage)}</span><span class="go">${esc(p.ui.commitAll)}</span></div>`;
}

function flow(p: Copy): string {
  const steps: readonly (readonly [string, Pair, string])[] = [
    ["ask", p.ask, askScene(p)],
    ["team", p.team, teamScene(p)],
    ["approve", p.approve, approveScene(p)],
    ["review", p.review, reviewScene(p)],
  ];
  return `<section class="wrap flow" id="flow">
<h2>${esc(p.flowTitle)}</h2>
<div class="steps"><div class="progress" role="group" aria-label="${esc(p.flowTitle)}">${windowBar(p.ui.threadTitle)}<ol>${p.ui.steps
    .map((label, i) => `<li><button type="button" data-step="${i}"><b>${i + 1}</b>${esc(label)}</button></li>`)
    .join("")}</ol></div>${steps
    .map(
      ([id, [title, text], scene], i) => `<article class="step"><div class="say"><h3>${esc(title)}</h3><p>${esc(text)}</p></div><div class="scene ${id}" data-play data-replay role="group" aria-label="${esc(title)}">${windowBar(`${i + 1}/${steps.length} · ${p.ui.threadTitle}`)}${scene}${replay(p)}</div></article>`,
    )
    .join("")}</div>
</section>`;
}

function themes(p: Copy): string {
  const themeName = (id: keyof typeof themeData) => themeData[id].label[p.lang];
  return `<section class="themes">
${THEMES.map(({ id }) => `<i class="wash w-${id}" aria-hidden="true"></i>`).join("")}
<div class="wrap">
<h2>${esc(p.themesTitle)}</h2>
<p>${esc(p.themesBody)}</p>
<fieldset><legend class="sr">${esc(p.themesTitle)}</legend>${THEMES.map(({ id }, i) => `<label><input type="radio" name="theme" id="t-${id}"${i ? "" : " checked"}><i class="dot-${id}"></i>${esc(themeName(id))}</label>`).join("")}</fieldset>
<div class="stage">${THEMES.map(({ id }) => `<img class="s-${id}" src="/shots/theme-${id}-${p.shots}.webp" width="1920" height="1140" alt="${esc(p.themeAlt.replace("{theme}", themeName(id)))}" loading="lazy">`).join("")}</div>
</div>
</section>`;
}

/** One drawing per entry of `features`, in the same order. */
function drawings({ art }: Copy): readonly string[] {
  return [
    `<div class="d-away"><i class="rail"></i><i class="runner"></i><span class="pin one">${esc(art.decision)}</span><span class="pin two">${esc(art.blocker)}</span></div>`,
    `<svg class="d-trees" viewBox="0 0 360 130" aria-hidden="true"><path d="M8 65H352"/><path class="up" pathLength="1" d="M50 65C100 65 90 28 140 28H260C310 28 290 65 330 65"/><path class="down" pathLength="1" d="M50 65C100 65 90 102 140 102H260C310 102 290 65 330 65"/><circle cx="50" cy="65" r="6"/><circle class="up" cx="200" cy="28" r="7"/><circle class="down" cx="200" cy="102" r="7"/><circle cx="330" cy="65" r="6"/><text x="162" y="15">worktree</text><text x="162" y="126">worktree</text></svg>`,
    `<div class="d-models"><span>${esc(art.provider)}</span><span>${esc(art.endpoint)}</span><i></i><b>${star("mini")}</b><small>${esc(art.keychain)}</small></div>`,
    `<div class="d-engine"><span class="top">${esc(art.flowSame)}</span><div class="slot"><span class="a">${esc(art.runtime[0])}</span><span class="b">${esc(art.runtime[1])}</span></div></div>`,
    `<div class="d-memory"><span>${esc(art.thread[0])}</span><span>${esc(art.thread[1])}</span><b>${esc(art.note)}</b></div>`,
    `<div class="d-plugins">${art.plugins.map((name, i) => `<label><input type="checkbox"${i === 3 ? "" : " checked"}><span>${esc(name)}</span><i aria-hidden="true"></i></label>`).join("")}</div>`,
  ];
}

function features(p: Copy): string {
  const art = drawings(p);
  return `<section class="wrap" id="features">
<h2>${esc(p.featuresTitle)}</h2>
<ul class="features">${p.features.map(([t, d], i) => `<li data-play><div class="art">${art[i]}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("")}</ul>
</section>`;
}

function cli(p: Copy): string {
  const commands = [
    `<b>mira</b> session list`,
    `<b>mira</b> session prompt &lt;id&gt; <i>"${esc(p.cli.prompt)}"</i>`,
    `<b>mira</b> git status .`,
    `<b>mira</b> git commit . <i>"${esc(p.cli.commit)}"</i> --stageAll`,
  ];
  return `<section class="wrap cli">
<div><h2>${esc(p.cli.title)}</h2><p>${esc(p.cli.body)}</p></div>
<div class="console" data-play data-cli>
<ol class="term">${commands.map((command, i) => `<li><button type="button" data-run="${i}" aria-label="${esc(p.art.run)} ${i + 1}">▸</button><code>${command}</code></li>`).join("")}</ol>
<ul class="mirror">
<li class="thread"><span class="threads">mira</span><strong>${esc(p.ui.agents[0]![1])}</strong><i class="ok">${esc(p.ui.done)}</i></li>
<li class="said">${esc(p.cli.prompt)}</li>
<li class="diff"><p class="file">packages/kernel/src/kernel.ts <em>+7</em> <s>−1</s></p><div class="code">${line("del", 231, "  return this.runReconcile();")}${line("add", 231, "  return this.enqueueLifecycle(")}${line("add", 232, "    () => this.runReconcile());")}</div></li>
<li class="committed">✓ ${esc(p.cli.commit)}</li>
</ul>
</div>
</section>`;
}

function install(p: Copy): string {
  const ready = LINKS.download !== null;
  const art = [
    `<div class="i-app"><img src="/icon.svg" width="52" height="52" alt=""><span><i></i>${esc(p.art.applications)}</span></div>`,
    `<div class="i-key"><span>${esc(p.art.apiKey)}</span><b>••••••••••••</b></div>`,
    `<div class="i-open"><span>~/projects/mira</span><b>${esc(p.cli.prompt)}</b></div>`,
  ];
  return `<section class="wrap install" id="install">
<h2>${esc(p.installTitle)}</h2>${ready ? "" : `<p class="pending">${esc(p.pending)}</p>`}<div class="actions">${link(LINKS.download, p.download, "btn primary")}${link(LINKS.docs, p.docsLink, "btn")}</div>
<div class="road" data-play>
<ol>${p.install.map(([t, d], i) => `<li><div class="art" aria-hidden="true">${art[i]}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("")}</ol>
<div class="rail" aria-hidden="true"><div class="mx"><i></i></div>${star("end")}</div>
</div>
<ul class="specs">${p.specs.map(([t, d]) => `<li><p><b>${esc(t)}</b> · ${esc(d)}</p></li>`).join("")}</ul>
</section>`;
}

function render(p: Copy): string {
  return `<!doctype html>
<html lang="${p.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#111113">
<link rel="canonical" href="${SITE_URL}${p.path}">
<link rel="alternate" hreflang="en" href="${SITE_URL}/">
<link rel="alternate" hreflang="zh-CN" href="${SITE_URL}/zh/">
<link rel="alternate" hreflang="x-default" href="${SITE_URL}/">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE_URL}${p.path}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:image" content="${SITE_URL}/shots/og-${p.shots}.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/funnel-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script src="/site.js"></script>
</head>
<body>
<a class="skip" href="#main">${esc(p.skip)}</a>
<header class="wrap bar">
<a class="logo" href="${p.path}"><img src="/icon.svg" width="32" height="32" alt="">Mira</a>
<nav>
<a class="wide" href="#flow">${esc(p.nav.flow)}</a>
<a class="wide" href="#features">${esc(p.nav.features)}</a>
<a href="#install">${esc(p.nav.install)}</a>
${link(LINKS.github, "GitHub", "")}
<a href="${p.other.href}" lang="${p.other.lang}" hreflang="${p.other.lang}">${p.other.label}</a>
</nav>
</header>
<main id="main">
${hero(p)}
${flow(p)}
${themes(p)}
${features(p)}
${cli(p)}
${install(p)}
</main>
<footer class="wrap"><span class="logo"><img src="/icon.svg" width="24" height="24" alt="">Mira</span><span>${esc(p.license)}</span></footer>
</body>
</html>
`;
}

/** GitHub Pages serves this for every unknown path, so it speaks both languages. */
function renderNotFound(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found · Mira</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#111113">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="wrap bar"><a class="logo" href="/"><img src="/icon.svg" width="32" height="32" alt="">Mira</a></header>
<main class="wrap lost">
<h2>Page not found</h2>
<p class="lead" lang="zh-CN">页面不存在</p>
<div class="actions"><a class="btn primary" href="/">Home</a><a class="btn" href="/zh/" lang="zh-CN" hreflang="zh-CN">中文首页</a></div>
</main>
</body>
</html>
`;
}

/** Delay classes, plus recoloring the theme section with the selected app theme's own palette. */
function generatedCss(): string {
  const delays = Array.from({ length: DELAYS }, (_, i) => `.d${i}{--d:${i * 100}ms}`);
  const order = Array.from({ length: CHARS }, (_, i) => `.c${i}{--i:${i}}`);
  const palettes = THEMES.map(({ id }) => {
    const c = themeData[id].palette;
    const on = `.themes:has(#t-${id}:checked)`;
    return `.dot-${id}{background:${c.accent}}
.w-${id}{background:${c.sidebar}}
${on}{--t-fg:${c.fg};--t-muted:${c.muted};--t-raised:${c.surface};--t-accent:${c.accent}}
${on} .w-${id}{opacity:1}
${on} .s-${id}{opacity:1;visibility:visible;transform:none}`;
  });
  return `\n${[...delays, ...order, ...palettes].join("\n")}\n`;
}

const root = import.meta.dir;
const dist = join(root, "dist");
await rm(dist, { recursive: true, force: true });
await cp(join(root, "public"), dist, { recursive: true });
await appendFile(join(dist, "style.css"), generatedCss());
for (const page of PAGES) {
  const dir = join(dist, page.path);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), render(page));
}
await writeFile(join(dist, "404.html"), renderNotFound());
await writeFile(join(dist, "CNAME"), `${new URL(SITE_URL).host}\n`);
await writeFile(join(dist, ".nojekyll"), "");
console.log(`site: ${PAGES.length} pages and 404 -> ${dist}`);
