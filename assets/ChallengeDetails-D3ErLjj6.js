var e=`import Button from "../../components/ui/Button";
import Disclosure from "../../components/ui/Disclosure";
import type { Task } from "./types";

export default function ChallengeDetails({
  task,
  points = task.points,
  onEdit,
}: {
  task: Task;
  points?: number;
  onEdit: (task: Task) => void;
}) {
  return (
    <div className="challenge-details">
      <Disclosure variant="idea" summary={\`Details for \${task.title}\`}>
        <dl className="challenge-details__list">
          <dt>Description</dt>
          <dd>{task.description || "No description added."}</dd>
          <dt>Instructions</dt>
          <dd>{task.instructions || "No additional instructions added."}</dd>
          <dt>Challenge type</dt>
          <dd>
            {task.kind === "secret"
              ? "Secret mission"
              : \`\${task.kind} challenge\`}
          </dd>
          <dt>Duration</dt>
          <dd>{task.minutes} minutes</dd>
          {task.prepMinutes !== undefined && (
            <>
              <dt>Player prep time</dt>
              <dd>{task.prepMinutes} minutes</dd>
            </>
          )}
          {task.performanceMinutes !== undefined && (
            <>
              <dt>Player performance time</dt>
              <dd>{task.performanceMinutes} minutes</dd>
            </>
          )}
          <dt>Points</dt>
          <dd>
            {points}
            {task.kind === "secret" ? " (shared by all secret missions)" : ""}
          </dd>
          <dt>Equipment</dt>
          <dd>{task.equipment.join(", ") || "No equipment listed."}</dd>
          <dt>Host setup</dt>
          <dd>{task.setup || "No setup instructions added."}</dd>
          <dt>Player preparation</dt>
          <dd>{task.prep || "No preparation notes added."}</dd>
          <dt>Vibes</dt>
          <dd>{task.vibe.join(", ") || "None listed."}</dd>
          <dt>Accessibility</dt>
          <dd>{task.accessibility.join(", ") || "None listed."}</dd>
          <dt>Tags</dt>
          <dd>{task.tags?.join(", ") || "None listed."}</dd>
          <dt>Evidence</dt>
          <dd>{task.evidenceRequired ? "Required" : "Not required"}</dd>
          {task.kind === "secret" && (
            <>
              <dt>Mission response</dt>
              <dd>
                {task.secretResponseMode === "text"
                  ? "Written answer"
                  : "Photo/video or completion"}
              </dd>
            </>
          )}
          <dt>Pre-game suggestion</dt>
          <dd>{task.preGame ? "Yes" : "No"}</dd>
        </dl>
      </Disclosure>
      <Button
        type="button"
        variant="setup-secondary"
        fullWidth={false}
        aria-label={\`Edit details for \${task.title}\`}
        onClick={() => onEdit(task)}
      >
        Edit challenge details
      </Button>
    </div>
  );
}
`;export{e as default};