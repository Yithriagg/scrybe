/** The part of the Help tab to show when it opens, asked by a link of another screen. */
class HelpTarget {
  id = $state<string | null>(null);

  open(id: string) {
    this.id = id;
    location.hash = 'help';
  }
}

export const helpTarget = new HelpTarget();
