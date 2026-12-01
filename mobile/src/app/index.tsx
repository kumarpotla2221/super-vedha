import { Redirect } from "expo-router";
import { useApp } from "../store/app";
export default function Index() {
  const done = useApp((s) => s.preferences.onboarded);
  return <Redirect href={done ? "/(tabs)" : "/onboarding"} />;
}
