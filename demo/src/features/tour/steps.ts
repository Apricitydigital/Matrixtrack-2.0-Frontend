// Guided tour: a short opening and six steps that follow one fixed case through Matrix Track 2.0.
// Each step is one sentence, so the whole tour reads in about two minutes.

export interface TourStep {
  key: 'intro' | 'clean' | 'proof' | 'si' | 'ulb' | 'fix' | 'end';
  /** Route to open, given the tour inspection id. Null = stay on the current page. */
  route: ((caseId: string) => string) | null;
  /** Element id to highlight. */
  target: string | null;
  /** Optional element id: highlight only from the target's top down to this element's bottom. */
  end?: string;
}

export const TOUR_STEPS: TourStep[] = [
  { key: 'intro', route: null, target: null },
  { key: 'clean', route: () => '/commissioner', target: 'cleanliness', end: 'cleanliness-hero' },
  { key: 'proof', route: (id) => `/commissioner/inspection/${id}`, target: 'photos' },
  { key: 'si', route: (id) => `/commissioner/inspection/${id}`, target: 'si' },
  { key: 'ulb', route: () => '/ulb', target: 'rejected' },
  { key: 'fix', route: (id) => `/commissioner/inspection/${id}`, target: 'timeline' },
  { key: 'end', route: null, target: null },
];
