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
});