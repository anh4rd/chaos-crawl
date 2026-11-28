import { expect, test, type Page } from "@playwright/test";
import { activateByKeyboard } from "./support/keyboard";
import { installSessionBackend } from "./support/sessionBackend";
import { seedRewardControls } from "./support/rewardControls";

async function openPointReview(page: Page) {
  await page.locator(".control-console__more summary").click();
  await page
    .getByRole("button", { name: "Review or open challenge voting" })
    .click();
}

for (const [method, teamsEnabled] of [
  ["voting", false],
  ["host_awards", true],
  ["audience_cheers", false],
] as const) {
  test(`${method} review uses current challenge settings in the start payload`, async ({
    page,
  }) => {
    const backend = await installSessionBackend(page, { host: true });
    backend.challenges[0].points = 45;
    backend.session.teams_enabled = teamsEnabled;
    backend.rows.host_games = [
      { id: "test-plan", plan_data: { decideRewardInGame: true } },
    ];
    if (teamsEnabled)
      backend.rows.cc_game_session_teams = [
        { id: "team-1", session_id: "test-session", name: "Team Chaos" },
      ];
    backend.responses.cc_host_start_session_reward_round = {
      reward_method: method,
    };
    await page.goto("#/host/live/test-session");
    await page.getByRole("button", { name: "Host", exact: true }).click();
    await openPointReview(page);
    const panel = page.locator(".reward-review");
    const challenge = panel.getByRole("combobox", { name: "Challenge" });
    const rewardMethod = panel.getByRole("combobox", {
      name: "Reward method",
    });
    const target = panel.getByRole("combobox", {
      name: "Reward players or teams?",
    });
    const points = panel.getByRole("spinbutton", { name: "Points per winner" });
    await expect(challenge).toHaveValue("test-challenge");
    await expect(target).toHaveValue(teamsEnabled ? "team" : "player");
    await expect(points).toHaveValue("45");
    await rewardMethod.selectOption(method);
    await activateByKeyboard(
      page,
      panel.getByRole("button", { name: "Start reward flow", exact: true }),
    );
    await expect
      .poll(
        () =>
          backend.requests.filter(
            (r) => r.name === "cc_host_start_session_reward_round",
          ).length,
      )
      .toBe(1);
    expect(
      backend.requests.find(
        (r) => r.name === "cc_host_start_session_reward_round",
      )?.body,
    ).toEqual({
      p_session_id: "test-session",
      p_challenge_id: "test-challenge",
      p_reward_method: method,
      p_target_kind: teamsEnabled ? "team" : "player",
      p_points: 45,
    });
    backend.verify();
  });
}

test("review retains enabled-method selection when the plan does not choose in game", async ({
  page,
}) => {
  const backend = await installSessionBackend(page, { host: true });
  backend.rows.host_games = [
    { id: "test-plan", plan_data: { decideRewardInGame: false } },
  ];
  backend.session.reward_methods = ["voting", "host_awards"];
  await page.goto("#/host/live/test-session");
  await page.getByRole("button", { name: "Host", exact: true }).click();
  await openPointReview(page);
  const panel = page.locator(".reward-review");
  await expect(
    panel.getByRole("combobox", { name: "Reward method" }).locator("option"),
  ).toHaveCount(2);
  await expect(
    panel.getByRole("group", { name: "Choose a reward method" }),
  ).toHaveCount(0);
  backend.verify();
});

test("review allows overriding target and points while preserving defaults on reopening", async ({
  page,
}) => {
  const backend = await installSessionBackend(page, { host: true });
  backend.session.teams_enabled = true;
  backend.rows.cc_game_session_teams = [
    { id: "team-1", session_id: "test-session", name: "Team Chaos" },
  ];
  backend.responses.cc_host_start_session_reward_round = {
    reward_method: "voting",
  };
  await page.goto("#/host/live/test-session");
  await page.getByRole("button", { name: "Host", exact: true }).click();
  await openPointReview(page);
  const panel = page.locator(".reward-review");
  const target = panel.getByRole("combobox", {
    name: "Reward players or teams?",
  });
  const points = panel.getByRole("spinbutton", { name: "Points per winner" });
  await expect(target).toHaveValue("team");
  await expect(points).toHaveValue("20");
  await target.selectOption("player");
  await points.fill("37");
  await expect(points).toHaveValue("37");
  await panel.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Host", exact: true }).click();
  await openPointReview(page);
  const reopened = page.locator(".reward-review");
  const reopenedTarget = reopened.getByRole("combobox", {
    name: "Reward players or teams?",
  });
  const reopenedPoints = reopened.getByRole("spinbutton", {
    name: "Points per winner",
  });
  await expect(reopenedTarget).toHaveValue("team");
  await expect(reopenedPoints).toHaveValue("20");
  await reopenedTarget.selectOption("player");
  await reopenedPoints.fill("0");
  await activateByKeyboard(
    page,
    reopened.getByRole("button", { name: "Start reward flow" }),
  );
  await expect
    .poll(
      () =>
        backend.requests.filter(
          (r) => r.name === "cc_host_start_session_reward_round",
        ).length,
    )
    .toBe(1);
  expect(
    backend.requests.find(
      (r) => r.name === "cc_host_start_session_reward_round",
    )?.body,
  ).toEqual({
    p_session_id: "test-session",
    p_challenge_id: "test-challenge",
    p_reward_method: "voting",
    p_target_kind: "player",
    p_points: 0,
  });
  backend.verify();
});

test("reward setup disables unavailable methods and team targets without teams", async ({
  page,
}) => {
  const backend = await installSessionBackend(page, { host: true });
  backend.rows.host_games = [
    { id: "test-plan", plan_data: { decideRewardInGame: true } },
  ];
  backend.session.teams_enabled = true;
  backend.session.reward_methods = ["voting"];
  await page.goto("#/host/live/test-session");
  await page.getByRole("button", { name: "Host", exact: true }).click();
  await openPointReview(page);
  const panel = page.locator(".reward-review");
  const method = panel.getByRole("combobox", { name: "Reward method" });
  const target = panel.getByRole("combobox", {
    name: "Reward players or teams?",
  });
  await expect(target.locator('option[value="team"]')).toHaveJSProperty(
    "disabled",
    true,
  );
  await expect(method.locator("option")).toHaveCount(1);
  await expect(method).toHaveValue("voting");
  await expect(target).toHaveValue("team");
  backend.verify();
});

test("reward setup remains readable at a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const backend = await installSessionBackend(page, { host: true });
  backend.rows.host_games = [
    { id: "test-plan", plan_data: { decideRewardInGame: true } },
  ];
  await page.goto("#/host/live/test-session");
  await page.getByRole("button", { name: "Host", exact: true }).click();
  await openPointReview(page);
  const panel = page.locator(".reward-review");
  await expect(
    panel.getByRole("combobox", { name: "Challenge" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("combobox", { name: "Reward method" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("combobox", { name: "Reward players or teams?" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("spinbutton", { name: "Points per winner" }),
  ).toBeVisible();
  backend.verify();
});

test("local reward example changes methods by keyboard without backend access", async ({
  page,
}) => {
  const backend = await installSessionBackend(page, { savedPlayer: false });
  await page.goto("#/styleguide");
  const methods = page.getByRole("group", { name: "Choose a reward method" });
  const host = methods.getByRole("button", { name: "Host choose" });
  await activateByKeyboard(page, host);
  await expect(host).toHaveAttribute("aria-pressed", "true");
  await expect(methods.getByRole("button", { name: "Vote" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  const sample = page.getByRole("region", { name: "Local reward primitives" });
  await activateByKeyboard(
    page,
    sample.getByRole("button", { name: "Edit reward settings" }),
  );
  await sample
    .getByRole("combobox", { name: "Rewarding" })
    .selectOption("team");
  await sample
    .getByRole("spinbutton", { name: "Points per winner", exact: true })
    .fill("35");
  await activateByKeyboard(
    page,
    sample.getByRole("button", { name: "Start reward flow" }),
  );
  await expect(
    sample.getByText("Sample reward: team, 35 points."),
  ).toBeVisible();
  expect(backend.requests).toEqual([]);
  backend.verify();
});

for (const method of ["host_awards", "audience_cheers"] as const) {
  for (const target of ["player", "team"] as const) {
    test(`${method} ${target} award preserves selection, cancellation and points payload`, async ({
      page,
    }) => {
      const backend = await installSessionBackend(page, { host: true });
      seedRewardControls(backend, method, target);
      backend.responses.cc_host_complete_session_reward_round = {
        winner_count: target === "team" ? 1 : 2,
        points_awarded: 37,
      };
      await page.goto("#/host/live/test-session");
      await page.getByRole("button", { name: "Host", exact: true }).click();
      await page
        .getByRole("button", { name: "Continue reward flow", exact: true })
        .click();
      const panel = page.locator(".reward-review");
      const confirm = panel.getByRole("button", {
        name: "Confirm winners & award points",
        exact: true,
      });
      await expect(confirm).toBeDisabled();
      const first = panel.getByRole("button", {
        name: `Select winner ${target === "team" ? "Team Chaos" : "Pat"}`,
        exact: true,
      });
      await activateByKeyboard(page, first);
      await expect(first).toHaveAttribute("aria-pressed", "true");
      if (target === "player")
        await activateByKeyboard(
          page,
          panel.getByRole("button", { name: "Select winner Sam", exact: true }),
        );
      await panel
        .getByRole("spinbutton", {
          name: "Points to award each winner",
          exact: true,
        })
        .fill("37");
      const confirmations: string[] = [];
      page.once("dialog", (dialog) => {
        confirmations.push(dialog.message());
        void dialog.dismiss();
      });
      await activateByKeyboard(page, confirm);
      expect(
        backend.requests.filter(
          (r) => r.name === "cc_host_complete_session_reward_round",
        ),
      ).toHaveLength(0);
      page.once("dialog", (dialog) => {
        confirmations.push(dialog.message());
        void dialog.accept();
      });
      await page.keyboard.press("Enter");
      await expect
        .poll(
          () =>
            backend.requests.filter(
              (r) => r.name === "cc_host_complete_session_reward_round",
            ).length,
        )
        .toBe(1);
      const confirmation = `Award 37 points to ${target === "team" ? "1 selected winner" : "2 selected winners"}?`;
      expect(confirmations).toEqual([confirmation, confirmation]);
      expect(
        backend.requests.find(
          (r) => r.name === "cc_host_complete_session_reward_round",
        )?.body,
      ).toEqual({
        p_reward_round_id: "reward-1",
        p_winner_player_ids: target === "player" ? ["test-player", "sam"] : [],
        p_winner_team_ids: target === "team" ? ["team-1"] : [],
        p_points: 37,
      });
      backend.verify();
    });
  }
}

test("published reward can return everyone to the game with the existing release command", async ({
  page,
}) => {
  const backend = await installSessionBackend(page, { host: true });
  seedRewardControls(backend, "host_awards", "player", "completed");
  backend.responses.cc_host_release_session_reward_round = null;
  await page.goto("#/host/live/test-session");
  await page.getByRole("button", { name: "Host", exact: true }).click();
  await page
    .getByRole("button", { name: "Continue reward flow", exact: true })
    .click();
  const panel = page.locator(".reward-review");
  await activateByKeyboard(
    page,
    panel.getByRole("button", { name: "Return everyone to game", exact: true }),
  );
  await expect
    .poll(
      () =>
        backend.requests.filter(
          (r) => r.name === "cc_host_release_session_reward_round",
        ).length,
    )
    .toBe(1);
  expect(
    backend.requests.find(
      (r) => r.name === "cc_host_release_session_reward_round",
    )?.body,
  ).toEqual({ p_reward_round_id: "reward-1" });
  await expect(page.getByRole("status")).toContainText(
    "Everyone has been returned to the game.",
  );
  backend.verify();
});
