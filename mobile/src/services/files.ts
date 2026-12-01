import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Alert, Platform } from "react-native";
export async function exportFile(
  name: string,
  text: string,
  mimeType = "application/json",
) {
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const file = new File(Paths.cache, name);
  file.write(text);
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("Sharing is unavailable on this device.");
  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle: "Export Super Vedha learning data",
  });
}
export async function readBackup() {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size ?? 0) > 20000000)
    throw new Error("Choose a backup smaller than 20 MB.");
  return Platform.OS === "web"
    ? await (await fetch(asset.uri)).text()
    : await new File(asset.uri).text();
}
export function confirmAction(
  title: string,
  message: string,
  action: () => void | Promise<void>,
) {
  if (Platform.OS === "web") {
    if (window.confirm(title + "\n\n" + message))
      void Promise.resolve(action()).catch((e) =>
        Alert.alert("Could not complete action", e.message),
      );
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    {
      text: "Continue",
      style: "destructive",
      onPress: () => {
        void Promise.resolve(action()).catch((e) =>
          Alert.alert("Could not complete action", e.message),
        );
      },
    },
  ]);
}
