var e=`import { useId, useState } from "react";
import Button from "../../components/ui/Button";
import Dialog from "../../components/ui/Dialog";
import DialogActions from "../../components/ui/DialogActions";
import DialogPanel from "../../components/ui/DialogPanel";
import { Field } from "../../components/ui/Field";
import FormGrid from "../../components/ui/FormGrid";
import type { Task } from "./types";

function list(value: string) {
  return value
    .split("\\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function ChallengeEditor({
  task,
  onSave,
  onClose,
}: {
  task: Task;
  onSave: (task: Task) => void;
  onClose: () => void;
}) {
  const headingId = useId();
  const [draft, setDraft] = useState(task);
  const [equipment, setEquipment] = useState(task.equipment.join("\\n"));
  const [vibes, setVibes] = useState(task.vibe.join("\\n"));
  const [accessibility, setAccessibility] = useState(
    task.accessibility.join("\\n"),
  );
  const [tags, setTags] = useState(task.tags?.join("\\n") ?? "");
  function update<K extends keyof Task>(key: K, value: Task[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  return (
    <Dialog
      label="Edit challenge details"
      labelledBy={headingId}
      variant="host"
      onClose={onClose}
    >
      <DialogPanel
        as="form"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            ...draft,
            title: draft.title.trim(),
            description: draft.description.trim(),
            instructions: draft.instructions?.trim(),
            setup: draft.setup.trim(),
            prep: draft.prep.trim(),
            equipment: list(equipment),
            vibe: list(vibes),
            accessibility: list(accessibility),
            tags: list(tags),
          });
        }}
      >
        <h2 id={headingId}>Edit challenge details</h2>
        <p>Changes apply to this plan only. Save the plan to keep them.</p>
        <Field label="Challenge name">
          <input
            required
            pattern=".*\\S.*"
            value={draft.title}
            onChange={(event) => update("title", event.target.value)}
          />
        </Field>
        <Field label="Description">
          <textarea
            rows={3}
            value={draft.description}
            onChange={(event) => update("description", event.target.value)}
          />
        </Field>
        <Field label="Instructions">
          <textarea
            rows={3}
            value={draft.instructions ?? ""}
            onChange={(event) => update("instructions", event.target.value)}
          />
        </Field>
        <FormGrid>
          <Field label="Duration (minutes)">
            <input
              required
              type="number"
              min={1}
              max={240}
              value={draft.minutes}
              onChange={(event) =>
                update("minutes", Number(event.target.value))
              }
            />
          </Field>
          <Field
            label="Points"
            hint={
              draft.kind === "secret"
                ? "Applies to every secret mission in this plan."
                : undefined
            }
          >
            <input
              required
              type="number"
              min={0}
              max={10000}
              value={draft.points}
              onChange={(event) => update("points", Number(event.target.value))}
            />
          </Field>
          <Field
            label="Player prep time (minutes)"
            hint="Leave blank for no separate prep phase."
          >
            <input
              type="number"
              min={0}
              max={240}
              value={draft.prepMinutes ?? ""}
              onChange={(event) =>
                update("prepMinutes", Number(event.target.value) || undefined)
              }
            />
          </Field>
          <Field
            label="Player performance time (minutes)"
            hint="Leave blank for no separate performance phase."
          >
            <input
              type="number"
              min={0}
              max={240}
              value={draft.performanceMinutes ?? ""}
              onChange={(event) =>
                update(
                  "performanceMinutes",
                  Number(event.target.value) || undefined,
                )
              }
            />
          </Field>
        </FormGrid>
        <Field label="Equipment" hint="One item per line.">
          <textarea
            rows={3}
            value={equipment}
            onChange={(event) => setEquipment(event.target.value)}
          />
        </Field>
        <Field label="Host setup">
          <textarea
            rows={3}
            value={draft.setup}
            onChange={(event) => update("setup", event.target.value)}
          />
        </Field>
        <Field label="Player preparation">
          <textarea
            rows={3}
            value={draft.prep}
            onChange={(event) => update("prep", event.target.value)}
          />
        </Field>
        <Field label="Vibes" hint="One value per line.">
          <textarea
            rows={2}
            value={vibes}
            onChange={(event) => setVibes(event.target.value)}
          />
        </Field>
        <Field
          label="Accessibility"
          hint="One value per line, using the existing filter names such as seated-option."
        >
          <textarea
            rows={2}
            value={accessibility}
            onChange={(event) => setAccessibility(event.target.value)}
          />
        </Field>
        <Field label="Tags" hint="One tag per line.">
          <textarea
            rows={2}
            value={tags}
            onChange={(event) => setTags(event.target.value)}
          />
        </Field>
        <Field
          label="Evidence required"
          hint={
            draft.kind !== "main"
              ? "Side challenges and secret missions require evidence or a response."
              : undefined
          }
        >
          <input
            type="checkbox"
            checked={draft.evidenceRequired}
            disabled={draft.kind !== "main"}
            onChange={(event) =>
              update("evidenceRequired", event.target.checked)
            }
          />
        </Field>
        {draft.kind === "secret" && (
          <Field label="Mission response">
            <select
              value={draft.secretResponseMode ?? "media"}
              onChange={(event) =>
                update(
                  "secretResponseMode",
                  event.target.value === "text" ? "text" : "media",
                )
              }
            >
              <option value="media">Photo/video or completion</option>
              <option value="text">Written answer</option>
            </select>
          </Field>
        )}
        {draft.kind === "main" && (
          <Field
            label="Pre-game suggestion"
            hint="Mark this as suitable before arrival. Choose the actual pre-game task in Invites."
          >
            <input
              type="checkbox"
              checked={draft.preGame ?? false}
              onChange={(event) => update("preGame", event.target.checked)}
            />
          </Field>
        )}
        <DialogActions>
          <Button
            type="button"
            variant="dialog"
            fullWidth={false}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" variant="dialog-primary" fullWidth={false}>
            Apply challenge changes
          </Button>
        </DialogActions>
      </DialogPanel>
    </Dialog>
  );
}
`;export{e as default};