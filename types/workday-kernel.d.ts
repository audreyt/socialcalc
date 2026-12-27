// Ambient declarations for the Bend-emitted WorkdayKernel global script
// (js/workday-kernel.generated.js). Lives under types/ so internal TypeScript
// sources see it without publishing it in package.json "files".
// Numeric fields are unchecked Bend Nats (negatives/fractions silently misbehave;
// only additions throw past 2^48-1): the host validates/shifts inputs into safe
// non-negative integers before calling into WorkdayKernel.

declare namespace WorkdayKernelTypes {
  export type List<T> = { $: "Nil" } | { $: "Con"; head: T; tail: List<T> };

  export type Maybe<T> = { $: "None" } | { $: "Some"; value: T };

  export type Dir = { $: "Forward" } | { $: "Backward" };

  export type NetDays = { $: "NetDays"; neg: boolean; count: number };
}

interface WorkdayKernelApi {
  readonly decode_weekend_code: (code: number) => WorkdayKernelTypes.Maybe<number>;
  readonly is_legal_mask: (mask: number) => boolean;
  readonly is_working_day: (
    serial: number,
    mask: number,
    holidays: WorkdayKernelTypes.List<number>,
  ) => boolean;
  readonly workday_step: (
    start_serial: number,
    count: number,
    dir: WorkdayKernelTypes.Dir,
    mask: number,
    holidays: WorkdayKernelTypes.List<number>,
  ) => WorkdayKernelTypes.Maybe<number>;
  readonly networkdays_count: (
    start_serial: number,
    end_serial: number,
    mask: number,
    holidays: WorkdayKernelTypes.List<number>,
  ) => WorkdayKernelTypes.Maybe<WorkdayKernelTypes.NetDays>;
}

declare const WorkdayKernel: WorkdayKernelApi;
