export const envMode = import.meta.env.MODE;

export const baseApiUrl = import.meta.env.VITE_API_URL;
export const apiKey = import.meta.env.VITE_ADMIN_API_KEY;
export const scriptServerApiUrl = import.meta.env.VITE_SCRIPT_SERVER_API_URL;
export const scriptServerApiKey = import.meta.env.VITE_SCRIPT_SERVER_API_KEY;
export const brickfiAppUrl =
  import.meta.env.VITE_BRICKFI_APP_URL || "https://brickfi.in";
// only used to build links into LangSmith - defaults to the "Brickfi Prod"
// project. Should match LANGSMITH_ORG_ID / LANGCHAIN_PROJECT on the services
// backend this admin points at, or links open a project without its runs.
export const langsmithOrgId =
  import.meta.env.VITE_LANGSMITH_ORG_ID ||
  "01a1a59d-5da7-77f2-a04b-d293a5b2f4e6";
export const langsmithProjectId =
  import.meta.env.VITE_LANGSMITH_PROJECT_ID ||
  "8853bce6-ab5c-4571-aeca-9afaade2aa6a";

export const queryKeys = {
  projects: "projects",
  lvnzyProjects: "lvnzyProjects",
  getProjectById: "getProjectById",
  getAllPlaces: "getAllPlaces",
  getAllDrivers: "getAllDrivers",
  getAllGlobalKnowledge: "getAllGlobalKnowledge",
  getAllChromaDocs: "getAllChromaDocs",
  getAllCorridors: "getAllCorridors",
  getAllMicroPockets: "getAllMicroPockets",
  getMicroPocketById: "getMicroPocketById",

  getAllDevelopers: "getAllDevelopers",
  getDeveloperById: "getDeveloperById",
  getDeveloperNames: "getDeveloperNames",

  getAllReraProjects: "getAllReraProjects",
  getReraProjectById: "getReraProjectById",
  getReraProjectByReraNumber: "getReraProjectByReraNumber",
  fetchNewReraProjects: "fetchNewReraProjects",
  getLvnzyProjectById: "getLvnzyProjectById",
  getAllUsers: "getAllUsers",
  getAllGlossary: "getAllGlossary",
  getAllEmailReachouts: "getAllEmailReachouts",
  getAllEmailTemplates: "getAllEmailTemplates",
  getEmailMetrics: "getEmailMetrics",
  getEmailMetricsMessages: "getEmailMetricsMessages",
  getAllFeedbacks: "getAllFeedbacks",
  getAllTraces: "getAllTraces",
  getUserConversations: "getUserConversations",
  getBrickchatLog: "getBrickchatLog",
  getBrickchatConversation: "getBrickchatConversation",
  getRecentBrickchatLogs: "getRecentBrickchatLogs",
  getBrickchatThreadUser: "getBrickchatThreadUser",
  getLlmCallsForRun: "getLlmCallsForRun",
  getBrickchatFeedback: "getBrickchatFeedback",
  getFactoryStatuses: "getFactoryStatuses",
  getFactoryAccounts: "getFactoryAccounts",
  getFactoryTasks: "getFactoryTasks",
  getBrickchatPrompts: "getBrickchatPrompts",
  getBrickfiOfferings: "getBrickfiOfferings",
  getBrickfiOfferingTickets: "getBrickfiOfferingTickets",
  getRevisionGroups: "getRevisionGroups",
  getRevisions: "getRevisions",
  getEvalCases: "getEvalCases",
  getEvalRuns: "getEvalRuns",
  getEvalRun: "getEvalRun",

  getScriptManifest: "getScriptManifest",
  getScriptJobs: "getScriptJobs",
  getScriptJob: "getScriptJob",
  getPriceCheckRuns: "getPriceCheckRuns",
  getCronSchedules: "getCronSchedules",
  getReraProjectNames: "getReraProjectNames",
  getProjectOptions: "getProjectOptions",

  portalStatus: "portalStatus",
  portalProxies: "portalProxies",
  portalProfiles: "portalProfiles",
  portalAbandonedProfiles: "portalAbandonedProfiles",
  portalScrapes: "portalScrapes",
  portalConfig: "portalConfig",
  portalWebshare: "portalWebshare",

  ivyListings: "ivyListings",
  ivyMappings: "ivyMappings",
  ambakMasterdata: "ambakMasterdata",
  ambakLeadStatus: "ambakLeadStatus",
};
export const LivIndexDrivers = [
  "road",
  "school",
  "hospital",
  "commercial",
  "leisure",
  "industrial-hitech",
  "industrial-general",
  "airport",
  "transit",
  "tier-1-city",
  "tier-2-city",
  "tourist-city",
  "satellite-city",
  "food",
  "locality",
];

export const LivIndexMegaDrivers = ["macro", "connectivity", "livability"];

export const LivIndexStatuses = [
  "announced",
  "pre-construction",
  "construction",
  "partial-launch",
  "launched",
  "post-launch",
];

export const LivIndexPlacesSuperFactors = ["macro", "transport", "livability"];
export const auth0Domain = import.meta.env.VITE_AUTH0_DOMAIN;
export const auth0ClientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
export const auth0CallbackUrl = import.meta.env.VITE_AUTH0_CALLBACK_URL;

export const MediaTags = [
  "exterior",
  "floorplan",
  "layout",
  "amenities",
  "construction",
  "house",
  "na"
];
export const ProjectCategories = [
  {
    value: "bo",
    label: "Bangalore Outskirts",
  },
  {
    value: "hh",
    label: "Holiday Homes",
  },
  {
    value: "lf",
    label: "Luxury Farmhouses",
  },
  {
    value: "he",
    label: "Harvest & Earn",
  },
  {
    value: "tp",
    label: "Themed Projects",
  },
  {
    value: "bl",
    label: "Bigger Lands",
  },
  {
    value: "pf",
    label: "Pocket Friendly",
  },
];

export const LocationFilters = [
  {
    value: "chikkaballapur",
    label: "Chikkaballapur",
  },
  {
    value: "doddaballapura",
    label: "Doddaballapura",
  },
  {
    value: "sakleshpur",
    label: "Sakleshpur",
  },
  {
    value: "kanakpura",
    label: "Kanakpura",
  },
  {
    value: "mysuru",
    label: "Mysuru",
  },
];

export const CommunicationPreference = [
  {
    value: "PHONE_CALL",
    label: "Phone Call",
  },
  {
    value: "VIDEO_CALL",
    label: "Video Call",
  },
  {
    value: "OFFICE_VISIT",
    label: "Office Visit",
  },
  {
    value: "SITE_VISIT",
    label: "Site Visit",
  },
  {
    value: "HOME_VISIT",
    label: "Home Visit",
  },
];

export const PROJECTS_CHROMA_COLLECTION = "livinzy-homes-projects";
export const AREA_CHROMA_COLLECTION = "livinzy-homes-area";

export const USER_STATUS_OPTIONS: { text: string; value: string }[] = [
  { text: "360 Lead", value: "new-lead" },
  { text: "Callback Request", value: "callback-request" },
  { text: "Active Lead", value: "active-lead" },
  { text: "Dropped Lead", value: "dropped-lead" },
];

export const USER_STATUS_LABELS: Record<string, string> = Object.fromEntries(
  USER_STATUS_OPTIONS.map((o) => [o.value, o.text]),
);
