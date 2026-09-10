import type { Moment } from "moment";
import {
  getDailyNote,
  getDailyNoteSettings,
  getDateFromFile,
  getWeeklyNote,
  getWeeklyNoteSettings,
} from "obsidian-daily-notes-interface";
import { FileView, ItemView } from "obsidian";
import type { TFile, WorkspaceLeaf } from "obsidian";
import {
  configureGlobalMomentLocale,
  mountCalendar,
  unmountCalendar,
} from "obsidian-calendar-ui";
import { get } from "svelte/store";

import { TRIGGER_ON_OPEN, VIEW_TYPE_CALENDAR } from "src/constants";
import { tryToCreateDailyNote } from "src/io/dailyNotes";
import { tryToCreateWeeklyNote } from "src/io/weeklyNotes";

import type { ISettings } from "src/settings";
import { showFileMenu } from "./ui/fileMenu";
import { activeFile, dailyNotes, weeklyNotes, settings } from "./ui/stores";
import {
  customTagsSource,
  streakSource,
  tasksSource,
  wordCountSource,
} from "./ui/sources";

type CalendarRuntimeInstance = {
  syncExternalState: (state: {
    today?: Moment;
    localeData?: unknown;
    showWeekNums?: boolean;
    selectedId?: string | null;
    displayedMonth?: Moment;
  }) => void;
};

export default class CalendarView extends ItemView {
  private calendar: (CalendarRuntimeInstance & object) | null;
  private heartbeat: ReturnType<typeof setInterval> | null;
  private settings: ISettings;

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);

    this.openOrCreateDailyNote = this.openOrCreateDailyNote.bind(this);
    this.openOrCreateWeeklyNote = this.openOrCreateWeeklyNote.bind(this);

    this.onNoteSettingsUpdate = this.onNoteSettingsUpdate.bind(this);
    this.onFileCreated = this.onFileCreated.bind(this);
    this.onFileDeleted = this.onFileDeleted.bind(this);
    this.onFileModified = this.onFileModified.bind(this);
    this.onFileOpen = this.onFileOpen.bind(this);

    this.onHoverDay = this.onHoverDay.bind(this);
    this.onHoverWeek = this.onHoverWeek.bind(this);
    this.onClickDay = this.onClickDay.bind(this);
    this.onClickWeek = this.onClickWeek.bind(this);

    this.onContextMenuDay = this.onContextMenuDay.bind(this);
    this.onContextMenuWeek = this.onContextMenuWeek.bind(this);

    this.registerEvent(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (<any>this.app.workspace).on(
        "periodic-notes:settings-updated",
        this.onNoteSettingsUpdate
      )
    );
    // Obsidian event typings lag these runtime events in current API defs.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.registerEvent((this.app.vault as any).on("create", this.onFileCreated));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.registerEvent((this.app.vault as any).on("delete", this.onFileDeleted));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.registerEvent((this.app.vault as any).on("modify", this.onFileModified));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.registerEvent((this.app.workspace as any).on("file-open", this.onFileOpen));

    this.calendar = null;
    this.heartbeat = null;
    this.settings = null;
    settings.subscribe((val) => {
      this.settings = val;

      configureGlobalMomentLocale(val.localeOverride, val.weekStart);
      dailyNotes.reindex();
      weeklyNotes.reindex();

      // Refresh the calendar if settings change.
      if (this.calendar) {
        this.refreshCalendar();
      }
    });
  }

  getViewType(): string {
    return VIEW_TYPE_CALENDAR;
  }

  getDisplayText(): string {
    return "Calendar";
  }

  getIcon(): string {
    return "calendar-with-checkmark";
  }

  onClose(): Promise<void> {
    if (this.heartbeat) {
      clearInterval(this.heartbeat);
      this.heartbeat = null;
    }

    if (this.calendar) {
      void unmountCalendar(this.calendar as object);
      this.calendar = null;
    }
    return Promise.resolve();
  }

  async onOpen(): Promise<void> {
    // Integration point: external plugins can listen for `calendar:open`
    // to feed in additional sources.
    const sources = [
      customTagsSource,
      streakSource,
      wordCountSource,
      tasksSource,
    ];
    this.app.workspace.trigger(TRIGGER_ON_OPEN, sources);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contentEl = (this as any).contentEl as HTMLElement | undefined;
    if (!contentEl) {
      return;
    }

    configureGlobalMomentLocale(this.settings.localeOverride, this.settings.weekStart);
    dailyNotes.reindex();
    weeklyNotes.reindex();

    const getToday = () => window.moment();
    let today = getToday();
    this.updateActiveFile();
    const displayedMonth = this.getActiveFileDate() ?? today;

    try {
      this.calendar = mountCalendar(contentEl, {
        today,
        displayedMonth,
        localeData: today.localeData(),
        showWeekNums: this.settings.showWeeklyNote,
        selectedId: get(activeFile),
        onClickDay: this.onClickDay,
        onClickWeek: this.onClickWeek,
        onHoverDay: this.onHoverDay,
        onHoverWeek: this.onHoverWeek,
        onContextMenuDay: this.onContextMenuDay,
        onContextMenuWeek: this.onContextMenuWeek,
        sources,
      }) as unknown as CalendarRuntimeInstance & object;

      this.heartbeat = setInterval(() => {
        const previousToday = today;
        today = getToday();

        const shouldKeepCurrentMonthVisible = get(activeFile)
          ? false
          : true;

        if (this.calendar) {
          this.calendar.syncExternalState({
            today,
            localeData: today.localeData(),
            ...(shouldKeepCurrentMonthVisible ? { displayedMonth: today } : {}),
          });
        }

        const sameDay = previousToday?.isSame?.(today, "day") ?? false;
        if (!sameDay) {
          this.updateActiveFile();
        }
      }, 1000 * 60);
    } catch (err) {
      console.error("[Calendar] Failed to render calendar view", err);
      if (contentEl) {
        contentEl.empty();
        contentEl.createEl("h3", { text: "Calendar failed to render" });
        contentEl.createEl("p", {
          text: "Open Obsidian Developer Console for details.",
        });
      }
    }
  }

  onHoverDay(date: Moment, targetEl: EventTarget): boolean {
    const { format } = getDailyNoteSettings();
    const note = getDailyNote(date, get(dailyNotes));
    this.app.workspace.trigger(
      "link-hover",
      this,
      targetEl,
      date.format(format),
      note?.path
    );
    return true;
  }

  onHoverWeek(date: Moment, targetEl: EventTarget): boolean {
    const note = getWeeklyNote(date, get(weeklyNotes));
    const { format } = getWeeklyNoteSettings();
    this.app.workspace.trigger(
      "link-hover",
      this,
      targetEl,
      date.format(format),
      note?.path
    );
    return true;
  }

  private onContextMenuDay(date: Moment, event: MouseEvent): boolean {
    const note = getDailyNote(date, get(dailyNotes));
    if (!note) {
      // If no file exists for a given day, show nothing.
      return false;
    }
    showFileMenu(this.app, note, {
      x: event.pageX,
      y: event.pageY,
    });
    return true;
  }

  private onContextMenuWeek(date: Moment, event: MouseEvent): boolean {
    const note = getWeeklyNote(date, get(weeklyNotes));
    if (!note) {
      // If no file exists for a given day, show nothing.
      return false;
    }
    showFileMenu(this.app, note, {
      x: event.pageX,
      y: event.pageY,
    });
    return true;
  }

  private onClickDay(date: Moment, inNewSplit: boolean): boolean {
    void this.openOrCreateDailyNote(date, inNewSplit);
    return true;
  }

  private onClickWeek(date: Moment, inNewSplit: boolean): boolean {
    void this.openOrCreateWeeklyNote(date, inNewSplit);
    return true;
  }

  private onNoteSettingsUpdate(): void {
    dailyNotes.reindex();
    weeklyNotes.reindex();
    this.updateActiveFile();
  }

  private async onFileDeleted(file: TFile): Promise<void> {
    if (getDateFromFile(file, "day")) {
      dailyNotes.reindex();
      this.updateActiveFile();
    }
    if (getDateFromFile(file, "week")) {
      weeklyNotes.reindex();
      this.updateActiveFile();
    }
  }

  private async onFileModified(file: TFile): Promise<void> {
    const date = getDateFromFile(file, "day") || getDateFromFile(file, "week");
    if (date && this.calendar) {
      this.refreshCalendar();
    }
  }

  private onFileCreated(file: TFile): void {
    if (this.app.workspace.layoutReady && this.calendar) {
      if (getDateFromFile(file, "day")) {
        dailyNotes.reindex();
        this.refreshCalendar();
      }
      if (getDateFromFile(file, "week")) {
        weeklyNotes.reindex();
        this.refreshCalendar();
      }
    }
  }

  public onFileOpen(file: TFile): void {
    if (this.app.workspace.layoutReady) {
      this.updateActiveFile(file);
    }
  }

  private updateActiveFile(openedFile?: TFile): void {
    let file = openedFile ?? null;
    if (!file) {
      const { view } = this.app.workspace.activeLeaf;
      if (view instanceof FileView) {
        file = view.file;
      }
    }
    activeFile.setFile(file);

    if (this.calendar) {
      this.refreshCalendar(file);
    }
  }

  private refreshCalendar(file?: TFile | null): void {
    if (!this.calendar || !this.settings) {
      return;
    }

    const now = window.moment();
    const displayedMonth = this.getActiveFileDate(file);
    this.calendar.syncExternalState({
      today: now,
      localeData: now.localeData(),
      showWeekNums: this.settings.showWeeklyNote,
      selectedId: get(activeFile),
      ...(displayedMonth ? { displayedMonth } : {}),
    });
  }

  private getActiveFileDate(file?: TFile | null): Moment | null {
    if (file !== undefined) {
      return file
        ? getDateFromFile(file, "day") || getDateFromFile(file, "week")
        : null;
    }

    const { view } = this.app.workspace.activeLeaf;

    if (!(view instanceof FileView)) {
      return null;
    }

    return getDateFromFile(view.file, "day") || getDateFromFile(view.file, "week");
  }

  public revealActiveNote(): void {
    const { moment } = window;
    const { activeLeaf } = this.app.workspace;

    if (activeLeaf.view instanceof FileView) {
      // Check to see if the active note is a daily-note
      let date = getDateFromFile(activeLeaf.view.file, "day");
      if (date) {
        this.calendar.syncExternalState({ displayedMonth: date });
        return;
      }

      // Check to see if the active note is a weekly-note
      const { format } = getWeeklyNoteSettings();
      date = moment(activeLeaf.view.file.basename, format, true);
      if (date.isValid()) {
        this.calendar.syncExternalState({ displayedMonth: date });
        return;
      }
    }
  }

  async openOrCreateWeeklyNote(
    date: Moment,
    inNewSplit: boolean
  ): Promise<void> {
    const { workspace } = this.app;

    const startOfWeek = date.clone().startOf("week");

    const existingFile = getWeeklyNote(date, get(weeklyNotes));

    if (!existingFile) {
      // File doesn't exist
      tryToCreateWeeklyNote(startOfWeek, inNewSplit, this.settings, (file) => {
        activeFile.setFile(file);
      });
      return;
    }

    const leaf = inNewSplit
      ? workspace.splitActiveLeaf()
      : workspace.getUnpinnedLeaf();
    await leaf.openFile(existingFile);

    activeFile.setFile(existingFile);
    workspace.setActiveLeaf(leaf, true, true)
  }

  async openOrCreateDailyNote(
    date: Moment,
    inNewSplit: boolean
  ): Promise<void> {
    const { workspace } = this.app;
    const existingFile = getDailyNote(date, get(dailyNotes));
    if (!existingFile) {
      // File doesn't exist
      tryToCreateDailyNote(
        date,
        inNewSplit,
        this.settings,
        (dailyNote: TFile) => {
          activeFile.setFile(dailyNote);
        }
      );
      return;
    }

    const leaf = inNewSplit
      ? workspace.splitActiveLeaf()
      : workspace.getUnpinnedLeaf();
    await leaf.openFile(existingFile, { active: true });

    activeFile.setFile(existingFile);
  }
}
