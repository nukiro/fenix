/** GitHub, as the person reviewing: the `human-review` commit status and a PR comment. */
export interface ReviewGate {
  currentUser(): Promise<string>;
  setStatus(head: string, description: string): Promise<void>;
  comment(pr: number, body: string): Promise<void>;
}
