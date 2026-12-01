import { useEffect, useState } from "react";
import {
  Button,
  Field,
  Header,
  Pill,
  Screen,
  Surface,
  Txt,
} from "../../components/ui";
import { request } from "../../services/api";
import {
  canPairThisPC,
  connection,
  pairThisPC,
  saveConnection,
} from "../../services/connection";
import { useApp } from "../../store/app";
export default function ConnectionSettings() {
  const [url, setUrl] = useState(""),
    [token, setToken] = useState(""),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState("");
  useEffect(() => {
    void connection().then((v) => {
      setUrl(v.url);
      setToken(v.token);
    });
  }, []);
  async function save() {
    setBusy(true);
    setResult("");
    try {
      await saveConnection({ url, token });
      const health = await request("pair", {});
      setResult(
        health.ready
          ? "Device paired. Your backend is ready for an AI conversation."
          : "Device paired. Add GEMINI_API_KEY to backend/.env and restart the backend.",
      );
      useApp.getState().notify("Connection settings saved.");
    } finally {
      setBusy(false);
    }
  }
  async function connectPC() {
    setBusy(true);
    setResult("");
    try {
      const paired = await pairThisPC();
      setUrl(paired.url);
      setToken(paired.token);
      const health = await request("pair", {});
      setResult(
        health.ready
          ? "Device paired. Your backend is ready for an AI conversation."
          : "Device paired. Add GEMINI_API_KEY to backend/.env and restart the backend.",
      );
    } catch (e) {
      setResult(
        e instanceof Error
          ? e.message
          : "Could not connect this PC. Start the backend and retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title="Connect your personal teacher."
        subtitle="Pair your device with the Super Vedha backend."
      />
      <Pill>PRIVATE DEVICE PAIRING</Pill>
      {canPairThisPC() && (
        <Button
          title="Connect this PC automatically"
          loading={busy}
          onPress={connectPC}
        />
      )}
      <Field
        label="Backend address"
        value={url}
        onChangeText={setUrl}
        placeholder="http://192.168.1.10:8787"
      />
      <Field
        label="Pairing token"
        value={token}
        onChangeText={setToken}
        placeholder="BACKEND_ACCESS_TOKEN from your backend"
        secure
      />
      <Button
        title="Save & check connection"
        loading={busy}
        variant={canPairThisPC() ? "secondary" : "primary"}
        onPress={save}
      />
      {result && (
        <Surface>
          <Txt>{result}</Txt>
        </Surface>
      )}
      <Surface>
        <Txt kind="h3">Using your Windows PC</Txt>
        <Txt kind="small">
          Start the backend, then connect your phone and PC to the same Wi-Fi.
          Use your PC’s IPv4 address from ipconfig. The pairing token comes from
          BACKEND_ACCESS_TOKEN in backend/.env.
        </Txt>
        <Txt kind="small">
          Use HTTPS when connecting to a remote backend. The APK contains no
          permanent Gemini key. Pairing details are kept in Android SecureStore;
          browser preview pairing lasts for the browser session.
        </Txt>
      </Surface>
      <Txt kind="small">
        No login is required. You can keep using lessons, vocabulary, saved
        corrections, and history without this connection.
      </Txt>
    </Screen>
  );
}
