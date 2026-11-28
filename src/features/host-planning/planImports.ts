import type { Favourite, Task, TaskKind, SetupForm } from "./types";
import type { CommunityPlanTask } from "../../types/hostPlanning";
import type { CatalogTask } from "../host-explore/types";
import { tasks as exploreTasks } from "../host-explore/catalogue";
import { taskLibrary } from "./catalog";
import { challengeScheduleItems } from "./planModel";
interface ExploreIdea {
  id: string;
  title: string;
  description: string;
  minutes?: unknown;
  points?: unknown;
  prepMinutes?: unknown;
  performanceMinutes?: unknown;
  setup?: unknown;
  tags?: string[];
}
function isExploreIdea(value: unknown): value is ExploreIdea {
  if (
    typeof value !== "object" ||
    value === null ||
    !("id" in value) ||
    !("title" in value) ||
    !("description" in value)
  )
    return false;
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.description !== "string"
  )
    return false;
  return (
    !("tags" in value) ||
    value.tags === undefined ||
    (Array.isArray(value.tags) &&
      value.tags.every((tag) => typeof tag === "string"))
  );
}
function withTaskDetails(task: Task, value: object): Task {
  const result = { ...task };
  if (
    "vibe" in value &&
    Array.isArray(value.vibe) &&
    value.vibe.every((item) => typeof item === "string")
  )
    result.vibe = value.vibe;
  if (
    "accessibility" in value &&
    Array.isArray(value.accessibility) &&
    value.accessibility.every((item) => typeof item === "string")
  )
    result.accessibility = value.accessibility;
  if (
    "equipment" in value &&
    Array.isArray(value.equipment) &&
    value.equipment.every((item) => typeof item === "string")
  )
    result.equipment = value.equipment;
  if (
    "setup" in value &&
    typeof value.setup === "string" &&
    !["none", "basic", "some"].includes(value.setup)
  )
    result.setup = value.setup;
  if ("prep" in value && typeof value.prep === "string")
    result.prep = value.prep;
  if ("instructions" in value && typeof value.instructions === "string")
    result.instructions = value.instructions;
  if (
    "evidenceRequired" in value &&
    typeof value.evidenceRequired === "boolean"
  )
    result.evidenceRequired =
      task.kind === "main" ? value.evidenceRequired : true;
  if ("preGame" in value && typeof value.preGame === "boolean")
    result.preGame = value.preGame;
  if (
    "secretResponseMode" in value &&
    (value.secretResponseMode === "media" ||
      value.secretResponseMode === "text")
  )
    result.secretResponseMode = value.secretResponseMode;
  return result;
}
export function communityPlanTask(
  submission: CommunityPlanTask,
  kind: TaskKind,
): Task {
  const payload = submission.payload ?? {};
  return withTaskDetails(
    {
      id: `community-${submission.id}`,
      title: String(submission.title),
      description: String(submission.description ?? ""),
      kind,
      minutes: Math.max(1, Number(payload.minutes ?? 10)),
      prepMinutes: Number(payload.prepMinutes ?? 0) || undefined,
      performanceMinutes: Number(payload.performanceMinutes ?? 0) || undefined,
      points: Math.max(0, Number(payload.points ?? 20)),
      vibe: Array.isArray(payload.tags)
        ? payload.tags.map(String)
        : ["community"],
      accessibility: ["seated-option", "low-noise-option"],
      equipment: [],
      setup:
        payload.setup === "basic"
          ? "Prepare the basic equipment needed for this challenge."
          : payload.setup === "some"
            ? "Some preparation may be needed before this challenge."
            : "No special setup.",
      prep:
        payload.setup === "none"
          ? "No preparation required."
          : "Check the challenge setup before the event.",
      evidenceRequired: kind !== "main",
      tags: Array.isArray(payload.tags)
        ? payload.tags.map(String)
        : ["Community"],
    },
    payload,
  );
}
function taskFromExploreIdea(
  idea: ExploreIdea,
  kind: TaskKind,
  id: string,
): Task {
  return withTaskDetails(
    {
      id,
      title: idea.title,
      description: idea.description,
      kind,
      minutes: Math.max(1, Number(idea.minutes) || 10),
      prepMinutes: Number(idea.prepMinutes ?? 0) || undefined,
      performanceMinutes: Number(idea.performanceMinutes ?? 0) || undefined,
      points: Math.max(0, Number(idea.points) || 0),
      vibe: idea.tags ?? [],
      accessibility: ["seated-option", "low-noise-option"],
      equipment: [],
      setup:
        idea.setup === "basic"
          ? "Prepare basic equipment."
          : idea.setup === "some"
            ? "Some preparation may be needed."
            : "No special setup.",
      prep: "No preparation required.",
      evidenceRequired: kind !== "main",
      tags: idea.tags ?? [],
    },
    idea,
  );
}
export function explorePlanTask(json: string, kind: TaskKind): Task {
  const idea: unknown = JSON.parse(json);
  if (!isExploreIdea(idea)) throw new Error("Invalid Explore challenge.");
  return taskFromExploreIdea(idea, kind, `explore-${idea.id}`);
}

export function cataloguePlanTask(idea: CatalogTask): Task {
  return taskFromExploreIdea(idea, idea.kind, `catalog:${idea.id}`);
}

export function favouriteTaskId(id: string): string {
  if (id.startsWith("catalog:")) return id.slice("catalog:".length);
  if (id.startsWith("explore-")) return id.slice("explore-".length);
  const task = taskLibrary.find((item) => item.id === id);
  if (!task) return id;
  return (
    exploreTasks.find(
      (idea) =>
        idea.title === task.title &&
        idea.description === task.description &&
        idea.kind === task.kind &&
        idea.minutes === task.minutes &&
        idea.points === task.points &&
        idea.prepMinutes === task.prepMinutes &&
        idea.performanceMinutes === task.performanceMinutes,
    )?.id ?? id
  );
}

export function selectedChallengeKind(
  selection: Pick<
    SetupForm,
    "selectedMain" | "selectedSide" | "selectedSecret"
  >,
  tasks: {
    id?: unknown;
    kind?: unknown;
    title?: unknown;
    description?: unknown;
  }[],
  task: Task,
  excludeKind?: TaskKind,
): TaskKind | undefined {
  const identity = favouriteTaskId(task.id);
  const groups = [
    ["main", selection.selectedMain],
    ["side", selection.selectedSide],
    ["secret", selection.selectedSecret],
  ] as const;
  for (const [kind, ids] of groups) {
    if (kind === excludeKind) continue;
    if (
      ids.some((id) => {
        if (favouriteTaskId(id) === identity) return true;
        return (
          favouriteTaskId(id) === `${identity}-${kind}` &&
          tasks.some(
            (saved) =>
              saved.id === id &&
              saved.kind === kind &&
              saved.title === task.title &&
              saved.description === task.description,
          )
        );
      })
    )
      return kind;
  }
}

export function savedFavouriteTasks(favourites: Favourite[]) {
  const tasks: Task[] = [];
  const invalid: Record<TaskKind, number> = { main: 0, side: 0, secret: 0 };
  for (const favourite of favourites) {
    const data = favourite.item_data;
    if (
      favourite.item_type !== "task" ||
      typeof data !== "object" ||
      data === null ||
      !("kind" in data) ||
      (data.kind !== "main" && data.kind !== "side" && data.kind !== "secret")
    )
      continue;
    if (!isExploreIdea(data)) {
      invalid[data.kind] += 1;
      continue;
    }
    tasks.push(taskFromExploreIdea(data, data.kind, favourite.item_id));
  }
  return { tasks, invalid };
}
export function attachPlanTask(current: SetupForm, task: Task): SetupForm {
  const kind = task.kind;
  return {
    ...current,
    customTasks: [
      ...current.customTasks.filter((item) => item.id !== task.id),
      task,
    ],
    selectedMain:
      kind === "main"
        ? [...new Set([...current.selectedMain, task.id])]
        : current.selectedMain,
    selectedSide:
      kind === "side"
        ? [...new Set([...current.selectedSide, task.id])]
        : current.selectedSide,
    selectedSecret:
      kind === "secret"
        ? [...new Set([...current.selectedSecret, task.id])]
        : current.selectedSecret,
    sideChallenges: kind === "side" ? true : current.sideChallenges,
    secretMissions: kind === "secret" ? true : current.secretMissions,
  };
}

export function changePlanChallengeKind(
  current: SetupForm,
  task: Task,
  target: TaskKind,
  selectedTasks: Task[],
): { form: SetupForm; error?: string } {
  const matches = selectedTasks.filter(
    (selected) =>
      selectedChallengeKind(
        {
          selectedMain: selected.kind === "main" ? [selected.id] : [],
          selectedSide: selected.kind === "side" ? [selected.id] : [],
          selectedSecret: selected.kind === "secret" ? [selected.id] : [],
        },
        current.customTasks,
        task,
      ) !== undefined,
  );
  const selectedGroups = (["main", "side", "secret"] as const).filter(
    (kind) =>
      selectedChallengeKind(
        {
          selectedMain: kind === "main" ? current.selectedMain : [],
          selectedSide: kind === "side" ? current.selectedSide : [],
          selectedSecret: kind === "secret" ? current.selectedSecret : [],
        },
        current.customTasks,
        task,
      ) === kind,
  );
  if (matches.length > 1 || selectedGroups.length > 1)
    return {
      form: current,
      error:
        "This challenge is already selected more than once. Remove the duplicate before changing its type.",
    };
  const selected = matches[0];
  if (
    selectedGroups.length &&
    (!selected || selected.kind !== selectedGroups[0])
  )
    return {
      form: current,
      error:
        "This challenge's saved type is inconsistent. Remove it before changing its type.",
    };
  if (selected?.kind === target) return { form: current };
  const source = selected ?? task;
  const converted: Task = {
    ...source,
    kind: target,
    preGame: target === "main" ? source.preGame : false,
    evidenceRequired: target === "main" ? source.evidenceRequired : true,
  };
  const removeId = (ids: string[]) =>
    selected ? ids.filter((id) => id !== selected.id) : ids;
  const selectedMain = removeId(current.selectedMain);
  const selectedSide = removeId(current.selectedSide);
  const selectedSecret = removeId(current.selectedSecret);
  if (target === "main") selectedMain.push(converted.id);
  else if (target === "side") selectedSide.push(converted.id);
  else selectedSecret.push(converted.id);

  const wasPreGame = Boolean(selected && selected.id === current.preGameTaskId);
  let schedule = current.schedule.filter(
    (item) =>
      !(selected && item.type === "challenge" && item.taskId === selected.id) &&
      !(
        wasPreGame &&
        (item.type === "pregame" || item.type === "pregame-review")
      ),
  );
  if (target === "main") {
    schedule = [...schedule, ...challengeScheduleItems(converted, Date.now())];
  }
  if (selected?.kind === "secret" && selectedSecret.length === 0)
    schedule = schedule.filter((item) => item.type !== "secret-reveal");
  if (
    target === "secret" &&
    current.secretRevealMode === "scheduled" &&
    !schedule.some((item) => item.type === "secret-reveal")
  )
    schedule = [
      ...schedule,
      {
        id: "secret-reveal",
        type: "secret-reveal",
        title: "Reveal secret missions",
        duration: 0,
      },
    ];

  return {
    form: {
      ...current,
      selectedMain,
      selectedSide,
      selectedSecret,
      customTasks: [
        ...current.customTasks.filter((item) => item.id !== converted.id),
        converted,
      ],
      schedule,
      preGameEnabled: wasPreGame ? false : current.preGameEnabled,
      preGameTaskId: wasPreGame ? "" : current.preGameTaskId,
      sideChallenges:
        target === "side"
          ? true
          : selected?.kind === "side" && !selectedSide.length
            ? false
            : current.sideChallenges,
      secretMissions:
        target === "secret"
          ? true
          : selected?.kind === "secret" && !selectedSecret.length
            ? false
            : current.secretMissions,
      liveFinal: target === "side" ? true : current.liveFinal,
      slideshow: target === "side" ? true : current.slideshow,
    },
  };
}
