import fs from "fs";
import path from "path";

const readComponent = (name: string) =>
  fs.readFileSync(path.join(__dirname, "..", "components", name), "utf8");

describe("calendar component source contracts", () => {
  it("keeps Day selected and today class bindings", () => {
    const source = readComponent("Day.svelte");

    expect(source).toContain("selectedId === getDateUID(date, 'day')");
    expect(source).toContain("date.isSame(today, 'day')");
    expect(source).toContain("!date.isSame(displayedMonth, 'month')");
  });

  it("keeps WeekNum active state and start-of-week click routing", () => {
    const source = readComponent("WeekNum.svelte");

    expect(source).toContain("getStartOfWeek(days)");
    expect(source).toContain("selectedId === getDateUID(days[0], 'week')");
    expect(source).toContain("onClick(startOfWeek, isMetaPressed(e))");
  });

  it("uses modern props/event syntax in the remaining helper components", () => {
    const arrow = readComponent("Arrow.svelte");
    const dot = readComponent("Dot.svelte");
    const metadataResolver = readComponent("MetadataResolver.svelte");

    expect(arrow).not.toContain("export let");
    expect(arrow).not.toContain("on:click");

    expect(dot).not.toContain("export let");
    expect(dot).not.toContain('class="{`');

    expect(metadataResolver).not.toContain("<svelte:options immutable />");
    expect(metadataResolver).not.toContain("export let");
    expect(metadataResolver).toContain("{@render children(resolvedMeta)}");
    expect(metadataResolver).toContain("{@render children(null)}");
  });
});