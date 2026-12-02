/** Fields every domain object with its own lifecycle has. */
export type Entity = {
  readonly id: string;
  readonly createdAt: Date;
};
