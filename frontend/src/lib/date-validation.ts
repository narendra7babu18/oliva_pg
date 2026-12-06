export function getIndiaDateInputValue() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function getServerIndiaDateInputValue() {
  return "";
}

export function subscribeToIndiaDateChanges(onChange: () => void) {
  let timeout: ReturnType<typeof setTimeout>;
  function scheduleNextChange() {
    const nextMidnight = Date.parse(`${getIndiaDateInputValue()}T18:30:00.000Z`);
    const delay = Math.max(nextMidnight - Date.now() + 100, 1000);
    timeout = setTimeout(() => {
      onChange();
      scheduleNextChange();
    }, delay);
  }
  scheduleNextChange();
  return () => clearTimeout(timeout);
}

export function isValidDateNotAfterToday(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime())
    && date.toISOString().slice(0, 10) === value
    && value <= getIndiaDateInputValue();
}
