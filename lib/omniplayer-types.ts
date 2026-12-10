export type OmniPlayerApplyInfo = {
  applied: boolean;
  duplicate: boolean;
  titleId: string;
  artist: string;
  title: string;
  macro: string;
  message: string;
};

export type OmniPlayerCapture = {
  receivedAt: number;
  method: string;
  contentType: string;
  headers: Record<string, string>;
  raw: string;
  json: unknown | null;
  parseError: string | null;
  apply: OmniPlayerApplyInfo | null;
};
