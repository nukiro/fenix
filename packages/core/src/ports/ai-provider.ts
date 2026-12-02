export type AiRequest = {
  readonly instructions: string;
  readonly input: string;
};

/** Text in, text out: the framework doesn't depend on any AI provider. */
export interface AiProvider {
  complete(request: AiRequest): Promise<string>;
}
