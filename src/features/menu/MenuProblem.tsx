import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { toast } from "@/components/ui/toast";
import { refreshMenu, useLiveMenu } from "./menuStore";

/** The menu itself is built into the page, so people can still choose while this is fixed. */
export function MenuProblem({ children }: { children: string }) {
  const { failed } = useLiveMenu();
  const [trying, setTrying] = useState(false);
  if (!failed) return null;
  const retry = async () => {
    setTrying(true);
    const worked = await refreshMenu();
    setTrying(false);
    if (worked) toast("The menu is up to date.");
    else toast("Still no answer. Check your internet connection and try again.", "error");
  };
  return (
    <Notice tone="error">
      {children}{" "}
      <Button variant="text" onClick={retry} loading={trying}>
        Try again
      </Button>
    </Notice>
  );
}
