import { router } from "expo-router";
import { Button, Header, Mark, Screen, Txt } from "../components/ui";
export default function NotFound() {
  return (
    <Screen>
      <Mark size={64} />
      <Header title="Let’s find your way back." back={false} />
      <Txt>
        This page is not part of your learning journey. Your saved progress is
        still here.
      </Txt>
      <Button title="Back to Home" onPress={() => router.replace("/")} />
    </Screen>
  );
}
