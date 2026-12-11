export interface FormattedTimeParts {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM' | '';
}

export interface AnalogAngles {
  hourDeg: number;
  minuteDeg: number;
  secondDeg: number;
}

export function pad2(value: number): string {
  return String(Math.floor(Math.abs(value))).padStart(2, '0');
}

export function formatTimeParts(date: Date, use24Hour: boolean): FormattedTimeParts {
  const rawHours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  if (use24Hour) {
    return {
      hours: pad2(rawHours),
      minutes,
      seconds,
      period: '',
    };
  }

  const period: 'AM' | 'PM' = rawHours >= 12 ? 'PM' : 'AM';
  const displayHour = rawHours % 12 === 0 ? 12 : rawHours % 12;
  return {
    hours: String(displayHour),
    minutes,
    seconds,
    period,
  };
}

export function formatHourMinute(hour24: number, minute: number, use24Hour: boolean): {
  time: string;
  period: string;
} {
  const safeHour = ((hour24 % 24) + 24) % 24;
  const safeMinute = ((minute % 60) + 60) % 60;

  if (use24Hour) {
    return {
      time: `${pad2(safeHour)}:${pad2(safeMinute)}`,
      period: '',
    };
  }

  const period = safeHour >= 12 ? 'PM' : 'AM';
  const displayHour = safeHour % 12 === 0 ? 12 : safeHour % 12;
  return {
    time: `${displayHour}:${pad2(safeMinute)}`,
    period,
  };
}

export function formatFullDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function getAnalogHandAngles(date: Date): AnalogAngles {
  const ms = date.getMilliseconds();
  const seconds = date.getSeconds() + ms / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  return {
    hourDeg: hours * 30,
    minuteDeg: minutes * 6,
    secondDeg: seconds * 6,
  };
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function formatStopwatch(elapsedMs: number): {
  main: string;
  centiseconds: string;
} {
  const safe = Math.max(0, Math.floor(elapsedMs));
  const hours = Math.floor(safe / 3_600_000);
  const minutes = Math.floor((safe % 3_600_000) / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1000);
  const centiseconds = Math.floor((safe % 1000) / 10);

  const main =
    hours > 0
      ? `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
      : `${pad2(minutes)}:${pad2(seconds)}`;

  return {
    main,
    centiseconds: pad2(centiseconds),
  };
}

export function parseDurationToMs(hours: number, minutes: number, seconds: number): number {
  const h = Number.isFinite(hours) ? Math.max(0, Math.min(99, Math.floor(hours))) : 0;
  const m = Number.isFinite(minutes) ? Math.max(0, Math.min(59, Math.floor(minutes))) : 0;
  const s = Number.isFinite(seconds) ? Math.max(0, Math.min(59, Math.floor(seconds))) : 0;
  return (h * 3600 + m * 60 + s) * 1000;
}

export function getLocalTimeZoneLabel(date: Date): {
  iana: string;
  offsetLabel: string;
} {
  const iana = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absMins = Math.abs(offsetMinutes);
  const h = Math.floor(absMins / 60);
  const m = absMins % 60;
  const offsetLabel = m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${pad2(m)}`;
  return { iana, offsetLabel };
}
