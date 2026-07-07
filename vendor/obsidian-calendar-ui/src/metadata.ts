import type { Moment } from "moment";

import type { ICalendarSource, IDayMetadata } from "./types";

async function metadataReducer(
  promisedMetadata: Promise<IDayMetadata>[]
): Promise<IDayMetadata> {
  const initialMeta: Required<IDayMetadata> = {
    dots: [],
    classes: [],
    dataAttributes: {},
  };
  const metas = await Promise.all(promisedMetadata);
  return metas.reduce<Required<IDayMetadata>>(
    (acc, meta) => ({
      classes: [...acc.classes, ...(meta.classes ?? [])],
      dataAttributes: {
        ...acc.dataAttributes,
        ...(meta.dataAttributes ?? {}),
      },
      dots: [...acc.dots, ...(meta.dots ?? [])],
    }),
    initialMeta
  );
}

export function getDailyMetadata(
  sources: ICalendarSource[],
  date: Moment,
  ..._args: unknown[]
): Promise<IDayMetadata> {
  return metadataReducer(
    sources
      .filter((source) => source.getDailyMetadata)
      .map((source) => source.getDailyMetadata!(date))
  );
}

export function getWeeklyMetadata(
  sources: ICalendarSource[],
  date: Moment,
  ..._args: unknown[]
): Promise<IDayMetadata> {
  return metadataReducer(
    sources
      .filter((source) => source.getWeeklyMetadata)
      .map((source) => source.getWeeklyMetadata!(date))
  );
}
