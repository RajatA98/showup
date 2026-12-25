import { describe, expect, it } from "vitest";
import { CONNECTED_APPS, connectionStatusLabel, type ConnectedApp } from "./connected-apps";

const REQUIRED: (keyof ConnectedApp)[] = ["id", "name", "description", "icon", "status"];

describe("CONNECTED_APPS", () => {
  it("lists the three planned connections, in order", () => {
    expect(CONNECTED_APPS.map((app) => app.id)).toEqual(["apple-health", "health-connect", "garmin"]);
    expect(CONNECTED_APPS.map((app) => app.name)).toEqual([
      "Apple Health",
      "Google Health Connect",
      "Garmin",
    ]);
  });

  it("gives every row the fields a connect flow will need", () => {
    const ids = CONNECTED_APPS.map((app) => app.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const app of CONNECTED_APPS) {
      for (const key of REQUIRED) {
        expect(app[key], `${app.id}.${key}`).toBeTruthy();
      }
      expect(connectionStatusLabel(app.status)).toBeTruthy();
    }
  });

  it("offers Apple Health now and says Garmin goes through it on iPhone", () => {
    const status = Object.fromEntries(CONNECTED_APPS.map((app) => [app.id, app.status]));
    expect(status).toEqual({ "apple-health": "available", "health-connect": "coming-soon", garmin: "through-apple-health" });
  });

  it("describes how Apple Watch reaches ShowUp", () => {
    const apple = CONNECTED_APPS.find((app) => app.id === "apple-health");
    expect(apple?.description).toMatch(/Apple Watch/i);
    expect(apple?.description).toMatch(/iOS Shortcuts/i);
  });
});
