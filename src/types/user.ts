export interface UserProfile {
  name?: string;
  email?: string;
  city?: string;
  source?: string;
  linkedin?: string;
  preferredCallbackTime?: string;
  preferredCallbackTimestamp?: string;
  callbackCategory?: string;
  sourceIntent?: string;
}

export interface ChatSession {
  _id: string;
  sessionId: string;
  startingQuestion: string;
  createdAt: string;
}

export interface SavedLvnzyProject {
  _id: string;
  collectionName: string;
  collectionDescription?: string;
  projects: string[];
}

export interface CreateSavedLvnzyProject {
  collectionName: string;
  collectionDescription?: string;
  projects: string[];
}

export interface RequestedReport {
  projectName: string;
  reraId: string;
  requestDate: string;
  lvnzyProjectId?: string;
  reraNumber?: string;
}

export interface RequestedReportRow {
  projectName: string;
  lvnzyProjectId?: string;
  requestDate: string;
  userId: string;
  userName: string;
  userMobile: string;
  userCountryCode: string;
  reraNumber?: string;
}

export interface AggregatedReportRow {
  projectName: string;
  projectId: string;
  reraNumber?: string;
  lvnzyProjectId?: string;
  totalRequests: number;
  latestRequestDate: string;
  allRequestDates: string[];
  hasReraNumber: boolean;
  hasLvnzyProjectId: boolean;
}

export interface UtmEntry {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landingPage?: string;
  capturedAt: string;
}

export interface LeadTrailComment {
  _id?: string;
  comment: string;
  dateAdded: string;
  dateOriginal?: string;
  addedBy?: string;
}

export interface LeadTrail {
  comments: LeadTrailComment[];
  thirdPartyAmbak?: { leadId?: number }; // latest Ambak lead created from the admin
}

export interface User {
  _id: string;
  mobile: string;
  countryCode: string;
  profile: UserProfile;
  savedProjects: string[];
  savedLvnzyProjects: SavedLvnzyProject[];
  chatSessions: ChatSession[];
  requestedReports?: RequestedReport[];
  status?: 'new-lead' | 'callback-request' | 'active-client' | 'active-lead' | 'dropped-lead';
  leadTrail?: LeadTrail;
  metrics?: {
    utm?: UtmEntry[];
  };
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface CreateUserPayload {
  mobile: string;
  countryCode: string;
  profile?: UserProfile;
  savedLvnzyProjects?: CreateSavedLvnzyProject[];
}

export interface UpdateUserPayload {
  mobile: string;
  countryCode: string;
  profile: UserProfile;
  savedLvnzyProjects: SavedLvnzyProject[];
  status?: string;
  leadTrail?: LeadTrail;
}
