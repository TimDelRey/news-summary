export class DayMessage {
  private text = '';
  private day = '';

  set(text: string, day: string): void {
    this.text = text;
    this.day = day;
  }

  clear(): void {
    this.text = '';
  }

  get(day: string): string {
    if (day !== this.day) this.text = '';
    return this.text;
  }
}
