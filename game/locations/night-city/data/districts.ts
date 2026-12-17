export const DISTRICTS = ['retail', 'residential', 'industrial'] as const;
export type District = (typeof DISTRICTS)[number];
