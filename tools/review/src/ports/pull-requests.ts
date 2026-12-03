export type PullRequestInfo = {
  readonly number: number;
  readonly title: string;
  readonly url: string;
  readonly baseRefName: string;
  readonly headRefOid: string;
};

export interface PullRequests {
  view(pr: number): Promise<PullRequestInfo>;
}
