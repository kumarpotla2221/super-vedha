import { router } from "expo-router";
import { useState } from "react";
import {
  Button,
  Header,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { getRepository } from "../../database";
import { clearConnection } from "../../services/connection";
import { confirmAction, exportFile, readBackup } from "../../services/files";
import { setReminder } from "../../services/reminders";
import { useApp } from "../../store/app";
export default function DataPrivacy() {
  const s = useApp();
  const [backup, setBackup] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  async function exportData() {
    setBusy(true);
    try {
      await exportFile(
        "super-vedha-backup-" + new Date().toISOString().slice(0, 10) + ".json",
        await (await getRepository()).export(),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title="Your learning. Your data."
        subtitle="Keep it, take it with you, or start afresh."
      />
      <Surface>
        <Txt kind="h2">What stays on your device</Txt>
        <Txt>
          Preferences, conversation transcripts, saved corrections, vocabulary
          reviews, lessons, and activity are saved locally in SQLite.
        </Txt>
        <Txt kind="h3">When you practice with AI</Txt>
        <Txt>
          Text is sent to Google through your backend when you submit an answer,
          translation, or feedback request. Recorded audio is sent when you
          choose transcription. Live voice streams microphone audio directly to
          Google while connected.
        </Txt>
        <Txt kind="small">
          The backend does not store conversation history or audio. Google’s
          retention and data-use rules depend on your selected API tier;
          free-tier submissions may be used to improve Google products. Backup
          files contain your learning data as readable JSON. Pairing secrets are
          excluded.
        </Txt>
      </Surface>
      <Stack>
        <Button
          title="Export learning data / backup"
          loading={busy}
          onPress={exportData}
        />
        <Button
          title="Choose a backup to restore"
          variant="secondary"
          onPress={async () => {
            setBackup(await readBackup());
          }}
        />
        {backup && (
          <Surface>
            <Txt kind="h3">Backup selected</Txt>
            <Txt kind="small">
              {Math.ceil(backup.length / 1024)} KB · Restoring replaces this
              device’s learning data after validation.
            </Txt>
            <Button
              title="Restore selected backup"
              variant="secondary"
              onPress={() =>
                confirmAction(
                  "Replace learning data?",
                  "Your current learning data will be replaced by the selected backup. Export a backup first if you want to keep it.",
                  async () => {
                    await (await getRepository()).restore(backup);
                    await s.refresh();
                    setBackup(null);
                    s.notify("Your learning data is restored.");
                    router.replace("/");
                  },
                )
              }
            />
          </Surface>
        )}
      </Stack>
      <Stack>
        <Txt kind="h2">Make a little room</Txt>
        <Button
          title="Delete conversation history"
          variant="danger"
          onPress={() =>
            confirmAction(
              "Delete all conversation history?",
              "This removes transcripts and session summaries. Vocabulary, saved mistakes, and recorded practice totals remain.",
              async () => {
                await (await getRepository()).clearHistory();
                await s.refresh();
                s.notify("Conversation history deleted.");
              },
            )
          }
        />
        <Button
          title="Clear all learning data"
          variant="danger"
          onPress={() =>
            confirmAction(
              "Start a fresh learning journey?",
              "All local learning data, preferences, reminders, and pairing details will be cleared. This cannot be undone without a backup.",
              async () => {
                await (await getRepository()).clearAll();
                await setReminder(false);
                await clearConnection();
                await s.refresh();
                router.replace("/onboarding");
              },
            )
          }
        />
      </Stack>
    </Screen>
  );
}
