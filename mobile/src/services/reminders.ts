import { Platform } from "react-native";
export async function setReminder(enabled: boolean) {
  if (Platform.OS === "web") {
    if (enabled)
      throw new Error("Daily reminders are available in the Android app.");
    return;
  }
  const Notifications = await import("expo-notifications");
  if (enabled) {
    if (Platform.OS === "android")
      await Notifications.setNotificationChannelAsync("practice", {
        name: "Daily English practice",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted)
      throw new Error(
        "Notifications are not enabled. Allow them in Android settings to receive a practice reminder.",
      );
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (enabled)
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "A little English, just for you.",
        body: "Vedha is ready when you are. Make time for a conversation and your vocabulary revision.",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 19,
        minute: 0,
        channelId: "practice",
      },
    });
}
