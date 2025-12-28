export type ClockService = {
  now: () => Date;
};

export type IdGeneratorService = {
  generate: () => string;
};
