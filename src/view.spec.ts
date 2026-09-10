import moment from "moment";

const syncExternalState: jest.Mock<void, [Record<string, unknown>]> = jest.fn();
const mountCalendar: jest.Mock<
  { syncExternalState: typeof syncExternalState },
  [unknown, unknown]
> = jest.fn((target: unknown, props: unknown) => {
  void target;
  void props;
  return { syncExternalState };
});

jest.mock("obsidian-calendar-ui", () => ({
  configureGlobalMomentLocale: jest.fn(),
  mountCalendar: (target: unknown, props: unknown) => mountCalendar(target, props),
  unmountCalendar: jest.fn(),
}));

jest.mock("obsidian", () => {
  class FileView {
    file: unknown;

    constructor(file: unknown) {
      this.file = file;
    }
  }

  class ItemView {
    app: unknown;
    contentEl: HTMLElement;

    constructor(leaf: { app: unknown }) {
      this.app = leaf.app;
      this.contentEl = document.createElement("div");
    }

    registerEvent(): null {
      return null;
    }
  }

  class PluginSettingTab {}

  class Setting {
    constructor() {
      return this;
    }

    setName(): this {
      return this;
    }

    setDesc(): this {
      return this;
    }

    addText(): this {
      return this;
    }

    addToggle(): this {
      return this;
    }

    addDropdown(): this {
      return this;
    }
  }

  return { FileView, ItemView, PluginSettingTab, Setting };
});

jest.mock("obsidian-daily-notes-interface", () => ({
  getAllDailyNotes: jest.fn(() => ({})),
  getAllWeeklyNotes: jest.fn((): Record<string, unknown> => ({})),
  getDailyNote: jest.fn((): null => null),
  getDailyNoteSettings: jest.fn(() => ({ format: "YYYY-MM-DD" })),
  getDateFromFile: jest.fn((file: { basename: string }, granularity: string) => {
    const format = granularity === "week" ? "gggg-[W]ww" : "YYYY-MM-DD";
    const date = moment(file.basename, format, true);
    return date.isValid() ? date : null;
  }),
  getDateUID: jest.fn((date: moment.Moment, granularity: string) =>
    `${granularity}-${date.clone().startOf(granularity as moment.unitOfTime.StartOf).format()}`
  ),
  getWeeklyNote: jest.fn((): null => null),
  getWeeklyNoteSettings: jest.fn(() => ({ format: "gggg-[W]ww" })),
}));

jest.mock("svelte/store", () => ({
  get: (store: { subscribe: (run: (value: unknown) => void) => () => void }): unknown => {
    let value: unknown;
    const unsubscribe = store.subscribe((nextValue) => {
      value = nextValue;
    });
    unsubscribe();
    return value;
  },
  writable: (initialValue: unknown): {
    set: (nextValue: unknown) => void;
    subscribe: (subscriber: (value: unknown) => void) => () => void;
    update: (updater: (value: unknown) => unknown) => void;
  } => {
    let value = initialValue;
    const subscribers = new Set<(value: unknown) => void>();

    return {
      set: (nextValue: unknown): void => {
        value = nextValue;
        subscribers.forEach((subscriber) => subscriber(value));
      },
      subscribe: (subscriber: (value: unknown) => void): (() => void) => {
        subscribers.add(subscriber);
        subscriber(value);
        return (): void => {
          subscribers.delete(subscriber);
        };
      },
      update: (updater: (value: unknown) => unknown): void => {
        value = updater(value);
        subscribers.forEach((subscriber) => subscriber(value));
      },
    };
  },
}));

jest.mock("src/io/dailyNotes", () => ({
  tryToCreateDailyNote: jest.fn(),
}));

jest.mock("src/io/weeklyNotes", () => ({
  tryToCreateWeeklyNote: jest.fn(),
}));

let CalendarView: typeof import("./view").default;
let defaultSettings: typeof import("./settings").defaultSettings;
let activeFile: typeof import("./ui/stores").activeFile;
let settings: typeof import("./ui/stores").settings;

function createFile(basename: string) {
  return {
    basename,
    path: `${basename}.md`,
  };
}

function createView(activeView: unknown) {
  const app = {
    vault: {
      on: jest.fn(),
    },
    workspace: {
      activeLeaf: { view: activeView },
      layoutReady: true,
      on: jest.fn(),
      trigger: jest.fn(),
    },
  };
  const leaf = { app };

  return new CalendarView(leaf as never);
}

describe("CalendarView", () => {
  beforeAll(async () => {
    ({ default: CalendarView } = await import("./view"));
    ({ defaultSettings } = await import("./settings"));
    ({ activeFile, settings } = await import("./ui/stores"));
  });

  beforeEach(() => {
    window.moment = moment;
    window.app = { isMobile: false } as never;
    activeFile.setFile(null);
    settings.set(defaultSettings);
    jest.clearAllMocks();
  });

  it("mounts with the active daily note's month displayed", async () => {
    const { FileView } = jest.requireMock("obsidian");
    const view = createView(new FileView(createFile("2025-02-14")));

    await view.onOpen();

    expect(mountCalendar).toHaveBeenCalled();
    const props = mountCalendar.mock.calls[0]?.[1] as {
      displayedMonth: moment.Moment;
    };
    expect(props.displayedMonth.format("YYYY-MM-DD")).toBe("2025-02-14");
  });

  it("moves the displayed month when a daily note is opened elsewhere", async () => {
    const { FileView } = jest.requireMock("obsidian");
    const openedFile = createFile("2025-02-14");
    const view = createView(new FileView(openedFile));

    await view.onOpen();
    syncExternalState.mockClear();

    view.onFileOpen(openedFile as never);

    expect(syncExternalState).toHaveBeenCalled();
    const state = syncExternalState.mock.calls[0]?.[0] as {
      displayedMonth: moment.Moment;
    };
    expect(state.displayedMonth.format("YYYY-MM-DD")).toBe("2025-02-14");
  });

  it("uses the opened file event when the active leaf is not a file view", async () => {
    const openedFile = createFile("2025-02-14");
    const view = createView({});

    await view.onOpen();
    syncExternalState.mockClear();

    view.onFileOpen(openedFile as never);

    expect(syncExternalState).toHaveBeenCalled();
    const state = syncExternalState.mock.calls[0]?.[0] as {
      displayedMonth: moment.Moment;
    };
    expect(state.displayedMonth.format("YYYY-MM-DD")).toBe("2025-02-14");
  });
});