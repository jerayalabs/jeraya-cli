import { createApp } from "@jeraya/sdk";
import type { JerayaApp } from "@jeraya/sdk";
import { loadProjectMeta } from "./project";
import configStore from "./config-store";

export function initJerayaApp(): JerayaApp {
  const projectMeta = loadProjectMeta();
  if (!projectMeta) {
    throw new Error("No project found. Run `jeraya init` first.");
  }

  const apiKey = configStore.get("apiKey") as string | undefined;
  const baseId = configStore.get("baseId") as string | undefined;

  if (!apiKey || !baseId) {
    throw new Error("Missing authentication. Run `jeraya login` first.");
  }

  return createApp({
    appId: projectMeta.appId,
    apiKey,
    baseId,
  });
}

export default initJerayaApp;

